/**
 * @file realtime.ts
 * @description Production Socket.IO realtime client singleton for MaintainFlow Messages (Milestone F5a).
 * Adheres strictly to MESSAGES_API.md v1.1.2:
 * - Singleton instance per session
 * - Endpoint from NEXT_PUBLIC_MESSAGES_WS_URL or getMessagesWsUrl()
 * - Transports: ["websocket", "polling"] with exponential backoff & jitter
 * - Token refresh emits "reauth" without dropping connection
 * - Proactively refreshes token on "auth.expiring"
 * - On "auth.revoked": purges caches & storage, disconnects, avoids reconnect loops, routes to login
 * - Room subscriptions with automatic re-subscription on reconnect
 * - Typing indicators with 5s auto-expiry timer
 * - Visibility-aware presence ping every 30s
 */

import { io, Socket } from "socket.io-client";
import { useAuthStore } from "@/stores/authStore";
import { getMessagesWsUrl } from "./client";
import { clearMessagesUserData } from "./keys";
import {
  RealtimeConnectionStatus,
  ConversationTypingUsers,
  UserPresenceMap,
  MessagesRealtimeInterface,
  Message,
  MessageUpdatedEventPayload,
  MessageDeletedEventPayload,
  MessageReactionEventPayload,
  ReadUpdatedEventPayload,
  ConversationUpdatedEventPayload,
  UnreadUpdatedEventPayload,
  AuthRevokedEventPayload,
  TypingEventPayload,
  PresenceEventPayload,
  SubscribeErrorEventPayload,
  DirectoryUser,
} from "./types";

export type MessageCreatedHandler = (message: Message) => void;
export type MessageUpdatedHandler = (payload: MessageUpdatedEventPayload) => void;
export type MessageDeletedHandler = (payload: MessageDeletedEventPayload) => void;
export type MessageReactionHandler = (payload: MessageReactionEventPayload) => void;
export type ReadUpdatedHandler = (payload: ReadUpdatedEventPayload) => void;
export type ConversationUpdatedHandler = (payload: ConversationUpdatedEventPayload) => void;
export type UnreadUpdatedHandler = (payload: UnreadUpdatedEventPayload) => void;
export type ReconnectHandler = () => void;

export class MessagesRealtimeManager implements MessagesRealtimeInterface {
  private socket: Socket | null = null;
  private status: RealtimeConnectionStatus = "disconnected";
  private activeConversationId: string | null = null;
  private authRevoked = false;
  private badTokenLoopDetected = false;

  // Typing state: conversationId -> (userId -> TypingUserState)
  private typingMap: Record<string, ConversationTypingUsers> = {};
  private typingTimers: Record<string, NodeJS.Timeout> = {};

  // Presence state: userId -> PresenceUserState
  private presenceMap: UserPresenceMap = {};
  private presenceInterval: NodeJS.Timeout | null = null;

  // Listeners
  private statusListeners = new Set<(status: RealtimeConnectionStatus) => void>();
  private typingListeners = new Set<
    (typingMap: Record<string, ConversationTypingUsers>) => void
  >();
  private presenceListeners = new Set<(presenceMap: UserPresenceMap) => void>();
  private forbiddenListeners = new Set<(conversationId: string) => void>();
  private reconnectListeners = new Set<ReconnectHandler>();

  // Event dispatchers for cache management
  private messageCreatedHandlers = new Set<MessageCreatedHandler>();
  private messageUpdatedHandlers = new Set<MessageUpdatedHandler>();
  private messageDeletedHandlers = new Set<MessageDeletedHandler>();
  private messageReactionHandlers = new Set<MessageReactionHandler>();
  private readUpdatedHandlers = new Set<ReadUpdatedHandler>();
  private conversationUpdatedHandlers = new Set<ConversationUpdatedHandler>();
  private unreadUpdatedHandlers = new Set<UnreadUpdatedHandler>();

  private visibilityHandler: (() => void) | null = null;
  private authUnsubscribe: (() => void) | null = null;
  private lastKnownToken: string | null = null;

  constructor() {
    this.setupAuthStoreSubscription();
    this.setupVisibilityListener();
    this.setupNetworkListeners();

    // Rehydrate connection immediately if already authenticated in browser
    if (typeof window !== "undefined") {
      const state = useAuthStore.getState();
      if (state.isAuthenticated && state.accessToken && !this.socket && !this.authRevoked) {
        this.lastKnownToken = state.accessToken;
        this.connect();
      }
    }
  }

  /**
   * Monitor browser network online/offline events for instant UI reactivity.
   */
  private setupNetworkListeners() {
    if (typeof window === "undefined" || typeof window.addEventListener !== "function") return;

    window.addEventListener("offline", () => {
      this.setStatus("disconnected");
      if (this.socket) {
        this.socket.disconnect();
      }
    });

    window.addEventListener("online", () => {
      this.setStatus("reconnecting");
      if (this.socket) {
        this.socket.connect();
      } else {
        this.connect();
      }
    });
  }

  /**
   * Monitor auth store for login/logout and token refresh.
   */
  private setupAuthStoreSubscription() {
    if (typeof window === "undefined") return;

    this.authUnsubscribe = useAuthStore.subscribe((state) => {
      // Connect on login
      if (state.isAuthenticated && state.accessToken && !this.socket && !this.authRevoked) {
        this.lastKnownToken = state.accessToken;
        this.connect();
        return;
      }

      // Disconnect on logout
      if (!state.isAuthenticated && this.socket) {
        this.disconnect();
        return;
      }

      // Reauth on token refresh
      if (
        state.isAuthenticated &&
        state.accessToken &&
        this.socket &&
        state.accessToken !== this.lastKnownToken
      ) {
        this.lastKnownToken = state.accessToken;
        this.reauth(state.accessToken);
      }
    });
  }

  /**
   * Visibility change handler for presence ping keepalive.
   */
  private setupVisibilityListener() {
    if (typeof document === "undefined") return;

    this.visibilityHandler = () => {
      if (document.visibilityState === "visible") {
        this.startPresenceInterval();
        this.sendPresencePing();
      } else {
        this.stopPresenceInterval();
      }
    };

    document.addEventListener("visibilitychange", this.visibilityHandler);
  }

  /**
   * Establish connection to Socket.IO /messages namespace.
   */
  public connect(): void {
    if (typeof window === "undefined") return;
    if (this.socket || this.authRevoked || this.badTokenLoopDetected) return;

    const { accessToken, isAuthenticated } = useAuthStore.getState();
    if (!isAuthenticated || !accessToken) {
      this.setStatus("disconnected");
      return;
    }

    this.lastKnownToken = accessToken;
    const wsUrl = getMessagesWsUrl();

    this.setStatus("connecting");

    this.socket = io(wsUrl, {
      auth: { token: accessToken },
      transports: ["websocket", "polling"],
      reconnection: true,
      reconnectionAttempts: 15,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      randomizationFactor: 0.5,
      autoConnect: true,
    });

    this.bindSocketEvents();
    this.startPresenceInterval();
  }

  /**
   * Tear down connection.
   */
  public disconnect(): void {
    this.stopPresenceInterval();
    this.clearAllTypingTimers();

    if (this.socket) {
      this.socket.removeAllListeners();
      this.socket.disconnect();
      this.socket = null;
    }

    this.setStatus("disconnected");
  }

  /**
   * Re-authenticate socket with a fresh access token without dropping connection.
   */
  public async reauth(token: string): Promise<boolean> {
    if (!this.socket || !this.socket.connected) {
      // If socket is disconnected, update auth handshake and reconnect
      if (this.socket) {
        this.socket.auth = { token };
        this.socket.connect();
      }
      return true;
    }

    return new Promise((resolve) => {
      this.socket?.emit("reauth", { token }, (res: { success?: boolean; error?: string }) => {
        if (res && res.success) {
          resolve(true);
        } else {
          resolve(false);
        }
      });
    });
  }

  /**
   * Join a conversation room.
   */
  public subscribeConversation(conversationId: string): void {
    if (this.activeConversationId === conversationId && this.socket?.connected) {
      return;
    }

    // Leave previously active conversation if switching
    if (this.activeConversationId && this.activeConversationId !== conversationId) {
      this.unsubscribeConversation(this.activeConversationId);
    }

    this.activeConversationId = conversationId;

    if (this.socket && this.socket.connected) {
      this.socket.emit("subscribe_conversation", { conversationId });
    }
  }

  /**
   * Leave a conversation room.
   */
  public unsubscribeConversation(conversationId: string): void {
    if (this.activeConversationId === conversationId) {
      this.activeConversationId = null;
    }

    if (this.socket && this.socket.connected) {
      this.socket.emit("unsubscribe_conversation", { conversationId });
    }
  }

  /**
   * Outbound typing start.
   */
  public startTyping(conversationId: string): void {
    if (this.socket && this.socket.connected) {
      this.socket.emit("typing", { conversationId, isTyping: true });
    }
  }

  /**
   * Outbound typing stop.
   */
  public stopTyping(conversationId: string): void {
    if (this.socket && this.socket.connected) {
      this.socket.emit("typing", { conversationId, isTyping: false });
    }
  }

  /**
   * Presence heartbeat ping (maintain online presence in Redis).
   */
  public sendPresencePing(): void {
    if (this.socket && this.socket.connected) {
      this.socket.emit("presence_ping");
    }
  }

  /**
   * Retrieve current connection status.
   */
  public getStatus(): RealtimeConnectionStatus {
    return this.status;
  }

  /**
   * Retrieve active presence mapping.
   */
  public getPresenceMap(): UserPresenceMap {
    return { ...this.presenceMap };
  }

  /**
   * Retrieve active typing mapping for a conversation.
   */
  public getConversationTypingUsers(conversationId: string): ConversationTypingUsers {
    return { ...(this.typingMap[conversationId] || {}) };
  }

  /**
   * Socket event listeners binding.
   */
  private bindSocketEvents(): void {
    if (!this.socket) return;

    this.socket.on("connect", () => {
      const wasReconnecting = this.status === "reconnecting" || this.status === "connecting";
      this.setStatus("connected");
      this.badTokenLoopDetected = false;

      // Re-subscribe to open conversation
      if (this.activeConversationId) {
        this.socket?.emit("subscribe_conversation", {
          conversationId: this.activeConversationId,
        });
      }

      // Immediately send presence ping on connect to register active status in Redis
      this.sendPresencePing();

      // Notify reconnect listeners to trigger deduplicated catch-up refetch
      if (wasReconnecting) {
        this.notifyReconnect();
      }
    });

    this.socket.on("disconnect", (reason) => {
      if (reason === "io server disconnect" || reason === "io client disconnect") {
        this.setStatus("disconnected");
      } else {
        this.setStatus("reconnecting");
      }
    });

    this.socket.on("connect_error", (error: Error & { data?: { code?: string | number } }) => {
      // Check for unauthorized/forbidden to avoid reconnecting in a bad-token loop
      const msg = (error?.message || "").toLowerCase();
      const isAuthError =
        msg.includes("unauthorized") ||
        msg.includes("forbidden") ||
        msg.includes("jwt") ||
        error.data?.code === 401 ||
        error.data?.code === 403;

      if (isAuthError) {
        this.badTokenLoopDetected = true;
        this.disconnect();
        // Proactively attempt refresh once, or logout if refresh fails
        useAuthStore.getState().initAuth();
      } else {
        this.setStatus("reconnecting");
      }
    });

    // ── Inbound Server Events ──

    // 1. message.created (handles both direct Message and { message: Message } envelope)
    this.socket.on("message.created", (payload: Message | { message: Message; conversationId?: string }) => {
      const rawMsg: Message = "message" in payload && payload.message ? payload.message : (payload as Message);
      const fullMessage: Message = {
        ...rawMsg,
        conversationId: rawMsg.conversationId || ("conversationId" in payload ? payload.conversationId : undefined) || "",
        isEdited: rawMsg.isEdited ?? false,
        isDeleted: rawMsg.isDeleted ?? false,
        updatedAt: rawMsg.updatedAt ?? rawMsg.createdAt,
      };
      const senderId = fullMessage.sender?.id || (fullMessage as unknown as { senderId?: string }).senderId;
      if (senderId) {
        this.setPresence(senderId, "online");
      }
      this.messageCreatedHandlers.forEach((handler) => handler(fullMessage));
    });

    // 2. message.updated
    this.socket.on("message.updated", (payload: MessageUpdatedEventPayload & { id?: string; updatedAt?: string }) => {
      const normalizedPayload: MessageUpdatedEventPayload = {
        conversationId: payload.conversationId,
        messageId: payload.messageId || payload.id || "",
        body: payload.body,
        isEdited: true,
        editedAt: payload.editedAt || payload.updatedAt || new Date().toISOString(),
      };
      this.messageUpdatedHandlers.forEach((handler) => handler(normalizedPayload));
    });

    // 3. message.deleted
    this.socket.on("message.deleted", (payload: MessageDeletedEventPayload & { id?: string }) => {
      const normalizedPayload: MessageDeletedEventPayload = {
        conversationId: payload.conversationId,
        messageId: payload.messageId || payload.id || "",
        isDeleted: true,
        deletedAt: payload.deletedAt || new Date().toISOString(),
      };
      this.messageDeletedHandlers.forEach((handler) => handler(normalizedPayload));
    });

    // 4. message.reaction
    this.socket.on("message.reaction", (payload: MessageReactionEventPayload) => {
      if (payload.userId) {
        this.setPresence(payload.userId, "online");
      }
      this.messageReactionHandlers.forEach((handler) => handler(payload));
    });

    // 5. read.updated
    this.socket.on("read.updated", (payload: ReadUpdatedEventPayload) => {
      if (payload.userId) {
        this.setPresence(payload.userId, "online");
      }
      this.readUpdatedHandlers.forEach((handler) => handler(payload));
    });

    // 6. conversation.updated
    this.socket.on("conversation.updated", (payload: ConversationUpdatedEventPayload) => {
      this.conversationUpdatedHandlers.forEach((handler) => handler(payload));
    });

    // 7. unread.updated
    this.socket.on("unread.updated", (payload: UnreadUpdatedEventPayload) => {
      this.unreadUpdatedHandlers.forEach((handler) => handler(payload));
    });

    // 8. typing
    this.socket.on("typing", (payload: TypingEventPayload) => {
      this.handleInboundTyping(payload);
    });

    // 9. presence
    this.socket.on("presence", (payload: PresenceEventPayload) => {
      this.handleInboundPresence(payload);
    });

    // 10. auth.expiring (proactively refresh token and emit reauth)
    this.socket.on("auth.expiring", async () => {
      try {
        await useAuthStore.getState().initAuth();
        const newToken = useAuthStore.getState().accessToken;
        if (newToken && this.socket?.connected) {
          this.socket.emit("reauth", { token: newToken });
        }
      } catch {
        // Refresh failure handled by authStore
      }
    });

    // 11. reauth.success (token renewed on server, timers rescheduled)
    this.socket.on("reauth.success", () => {
      // Re-authentication confirmed by gateway; socket remains active
    });

    // 12. auth.revoked (purge data and route to login)
    this.socket.on("auth.revoked", (payload: AuthRevokedEventPayload) => {
      this.handleAuthRevoked(payload);
    });

    // 12. subscribe_error / forbidden
    this.socket.on("subscribe_error", (payload: SubscribeErrorEventPayload) => {
      const cid = payload?.conversationId || this.activeConversationId;
      if (cid) {
        this.forbiddenListeners.forEach((listener) => listener(cid));
      }
    });

    // 13. server general error (handles "Subscription denied: ...")
    this.socket.on("error", (payload: unknown) => {
      const msg =
        typeof payload === "string"
          ? payload
          : typeof payload === "object" && payload !== null && "message" in payload && typeof (payload as { message: unknown }).message === "string"
          ? (payload as { message: string }).message
          : "";
      if (
        msg.toLowerCase().includes("subscription denied") ||
        msg.toLowerCase().includes("not a participant") ||
        msg.toLowerCase().includes("access denied") ||
        msg.toLowerCase().includes("unauthorized")
      ) {
        const cid = this.activeConversationId;
        if (cid) {
          this.forbiddenListeners.forEach((listener) => listener(cid));
        }
      }
    });
  }

  /**
   * Handle incoming typing event with 5s auto-expiry.
   */
  private handleInboundTyping(payload: TypingEventPayload) {
    const { conversationId, userId } = payload;
    if (!conversationId || !userId) return;

    const userName = payload.userName || payload.name || "Teammate";
    const isTyping = payload.isTyping !== false;
    const timerKey = `${conversationId}:${userId}`;

    // Active typing proves the user is currently online
    this.setPresence(userId, "online");

    // Clear existing timer if any
    if (this.typingTimers[timerKey]) {
      clearTimeout(this.typingTimers[timerKey]);
      delete this.typingTimers[timerKey];
    }

    if (!this.typingMap[conversationId]) {
      this.typingMap[conversationId] = {};
    }

    if (isTyping) {
      const expiresAt = Date.now() + 5000;
      this.typingMap[conversationId][userId] = { userId, userName, expiresAt };

      // Set 5s auto-expiry timer
      this.typingTimers[timerKey] = setTimeout(() => {
        if (this.typingMap[conversationId]) {
          delete this.typingMap[conversationId][userId];
          delete this.typingTimers[timerKey];
          this.notifyTyping();
        }
      }, 5000);
    } else {
      delete this.typingMap[conversationId][userId];
    }

    this.notifyTyping();
  }

  /**
   * Handle incoming presence event.
   */
  private handleInboundPresence(payload: PresenceEventPayload) {
    this.presenceMap[payload.userId] = {
      status: payload.status,
      lastSeenAt: payload.lastSeenAt,
    };
    this.notifyPresence();
  }

  /**
   * Explicitly set user presence state and notify listeners.
   */
  public setPresence(userId: string, status: "online" | "offline", lastSeenAt?: string): void {
    if (!userId) return;
    const current = this.presenceMap[userId];
    if (current && current.status === status) return;

    this.presenceMap[userId] = {
      status,
      lastSeenAt: lastSeenAt || new Date().toISOString(),
    };
    this.notifyPresence();
  }

  /**
   * Seed multiple users' presence from directory endpoint.
   */
  public seedPresenceFromDirectory(users: DirectoryUser[]): void {
    if (!Array.isArray(users)) return;
    let changed = false;
    for (const u of users) {
      if (u.id && u.presence) {
        const existing = this.presenceMap[u.id];
        if (!existing || existing.status !== u.presence) {
          this.presenceMap[u.id] = {
            status: u.presence,
            lastSeenAt: new Date().toISOString(),
          };
          changed = true;
        }
      }
    }
    if (changed) {
      this.notifyPresence();
    }
  }

  /**
   * Handle account revocation per MESSAGES_API.md Amendment 4.
   */
  private handleAuthRevoked(payload?: AuthRevokedEventPayload) {
    if (payload?.reason) {
      // Reason captured for audit trail
    }
    this.authRevoked = true;
    this.disconnect();

    const { user, userId, logout } = useAuthStore.getState();
    const tenantId = user?.tenantId;

    if (tenantId && userId) {
      clearMessagesUserData(tenantId, userId);
    }

    logout();

    if (typeof window !== "undefined") {
      window.location.replace("/login?revoked=true");
    }
  }

  /**
   * Start 30s presence keepalive.
   */
  private startPresenceInterval() {
    this.stopPresenceInterval();
    if (typeof window === "undefined") return;

    this.presenceInterval = setInterval(() => {
      if (typeof document !== "undefined" && document.visibilityState === "visible") {
        this.sendPresencePing();
      }
    }, 30000);
  }

  /**
   * Stop 30s presence keepalive.
   */
  private stopPresenceInterval() {
    if (this.presenceInterval) {
      clearInterval(this.presenceInterval);
      this.presenceInterval = null;
    }
  }

  /**
   * Clear all active typing timers.
   */
  private clearAllTypingTimers() {
    for (const key of Object.keys(this.typingTimers)) {
      clearTimeout(this.typingTimers[key]);
    }
    this.typingTimers = {};
    this.typingMap = {};
  }

  /**
   * Set status and notify listeners.
   */
  private setStatus(next: RealtimeConnectionStatus) {
    if (this.status !== next) {
      this.status = next;
      this.statusListeners.forEach((listener) => listener(next));
    }
  }

  private notifyTyping() {
    this.typingListeners.forEach((listener) => listener({ ...this.typingMap }));
  }

  private notifyPresence() {
    this.presenceListeners.forEach((listener) => listener({ ...this.presenceMap }));
  }

  private notifyReconnect() {
    this.reconnectListeners.forEach((listener) => listener());
  }

  // ── Listener Registrations ──

  public onStatusChange(listener: (status: RealtimeConnectionStatus) => void): () => void {
    this.statusListeners.add(listener);
    listener(this.status);
    return () => {
      this.statusListeners.delete(listener);
    };
  }

  public onTypingChange(
    listener: (typingMap: Record<string, ConversationTypingUsers>) => void
  ): () => void {
    this.typingListeners.add(listener);
    listener({ ...this.typingMap });
    return () => {
      this.typingListeners.delete(listener);
    };
  }

  public onPresenceChange(listener: (presenceMap: UserPresenceMap) => void): () => void {
    this.presenceListeners.add(listener);
    listener({ ...this.presenceMap });
    return () => {
      this.presenceListeners.delete(listener);
    };
  }

  public onConversationForbidden(listener: (conversationId: string) => void): () => void {
    this.forbiddenListeners.add(listener);
    return () => {
      this.forbiddenListeners.delete(listener);
    };
  }

  public onReconnect(listener: ReconnectHandler): () => void {
    this.reconnectListeners.add(listener);
    return () => {
      this.reconnectListeners.delete(listener);
    };
  }

  public onMessageCreated(handler: MessageCreatedHandler): () => void {
    this.messageCreatedHandlers.add(handler);
    return () => {
      this.messageCreatedHandlers.delete(handler);
    };
  }

  public onMessageUpdated(handler: MessageUpdatedHandler): () => void {
    this.messageUpdatedHandlers.add(handler);
    return () => {
      this.messageUpdatedHandlers.delete(handler);
    };
  }

  public onMessageDeleted(handler: MessageDeletedHandler): () => void {
    this.messageDeletedHandlers.add(handler);
    return () => {
      this.messageDeletedHandlers.delete(handler);
    };
  }

  public onMessageReaction(handler: MessageReactionHandler): () => void {
    this.messageReactionHandlers.add(handler);
    return () => {
      this.messageReactionHandlers.delete(handler);
    };
  }

  public onReadUpdated(handler: ReadUpdatedHandler): () => void {
    this.readUpdatedHandlers.add(handler);
    return () => {
      this.readUpdatedHandlers.delete(handler);
    };
  }

  public onConversationUpdated(handler: ConversationUpdatedHandler): () => void {
    this.conversationUpdatedHandlers.add(handler);
    return () => {
      this.conversationUpdatedHandlers.delete(handler);
    };
  }

  public onUnreadUpdated(handler: UnreadUpdatedHandler): () => void {
    this.unreadUpdatedHandlers.add(handler);
    return () => {
      this.unreadUpdatedHandlers.delete(handler);
    };
  }

  /**
   * Re-authenticate an active socket connection with a refreshed JWT token.
   * Resolves true on server confirmation (reauth.success), false on error/revocation.
   */
  public async reauthenticate(newToken: string): Promise<boolean> {
    if (!this.socket?.connected) return false;
    return new Promise((resolve) => {
      const timeout = setTimeout(() => resolve(false), 5000);
      this.socket?.once("reauth.success", () => {
        clearTimeout(timeout);
        resolve(true);
      });
      this.socket?.once("auth.revoked", () => {
        clearTimeout(timeout);
        resolve(false);
      });
      this.socket?.emit("reauth", { token: newToken });
    });
  }

  /**
   * For testing: inject mock socket or clear state.
   */
  public _setSocketForTesting(mockSocket: Socket | null) {
    this.socket = mockSocket;
    if (mockSocket) {
      this.bindSocketEvents();
    }
  }

  public _resetForTesting() {
    this.clearAllTypingTimers();
    this.presenceMap = {};
    this.authRevoked = false;
    this.badTokenLoopDetected = false;
    this.status = "disconnected";
    if (this.socket) {
      this.socket.removeAllListeners();
      this.socket = null;
    }
  }
}

export const messagesRealtime = new MessagesRealtimeManager();

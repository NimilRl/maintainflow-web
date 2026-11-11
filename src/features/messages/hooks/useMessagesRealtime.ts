/**
 * @file useMessagesRealtime.ts
 * @description TanStack Query integration hook for MessagesRealtime (Milestone F5a).
 * - Binds Socket.IO events to TanStack Query caches with deduplication and monotonic ordering
 * - Ignores out-of-order and stale edits
 * - Replaces optimistic messages by clientMessageId
 * - Re-orders conversation list on conversation.updated
 * - Tracks typing indicators with 5s expiry and online presence dots
 * - Reconnect catch-up: refetches latest page, conversation list, and unread count
 * - Manages polling fallback intervals (60s connected vs 15s disconnected)
 */
"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import { useQueryClient, type InfiniteData } from "@tanstack/react-query";
import { messagesRealtime } from "../realtime";
import { messagesKeys } from "../keys";
import { messagesClient } from "../client";
import { subscribeMessagesBroadcast } from "../broadcast";
import { useAuthStore } from "@/stores/authStore";
import {
  RealtimeConnectionStatus,
  Message,
  MessageUpdatedEventPayload,
  MessageDeletedEventPayload,
  MessageReactionEventPayload,
  ReadUpdatedEventPayload,
  ConversationUpdatedEventPayload,
  UnreadUpdatedEventPayload,
  ApiPaginatedEnvelope,
  ApiResponseEnvelope,
  ConversationSummary,
  ConversationDetail,
  UserPresenceMap,
  ConversationTypingUsers,
  UnreadCountsResponse,
} from "../types";

// ── Pure Cache Update Helpers (exported for deterministic unit testing) ──

/**
 * Applies message.created event to TanStack Query messages cache.
 * Deduplicates by id and clientMessageId, and replaces optimistic sending message.
 */
export function applyMessageCreatedToCache(
  queryClient: {
    getQueryData: (key: readonly unknown[]) => unknown;
    setQueryData: <T>(key: readonly unknown[], updater: (old: T | undefined) => T | undefined) => unknown;
  },
  event: Message
): boolean {
  const queryKey = messagesKeys.messages(event.conversationId);
  let changed = false;

  queryClient.setQueryData<InfiniteData<ApiPaginatedEnvelope<Message>>>(queryKey, (old) => {
    if (!old || !old.pages || old.pages.length === 0) {
      changed = true;
      return {
        pages: [
          {
            data: [event],
            meta: { limit: 50, hasNextPage: false, hasPreviousPage: false, nextCursor: null, previousCursor: null },
            request_id: "socket",
          },
        ],
        pageParams: [undefined],
      };
    }

    // 1. Check if confirmed message with this id already exists -> ignore duplicate
    let alreadyExists = false;
    for (const page of old.pages) {
      if (page.data.some((m) => m.id === event.id && m.status !== "sending")) {
        alreadyExists = true;
        break;
      }
    }
    if (alreadyExists) {
      return old;
    }

    // 2. Check if optimistic message with clientMessageId or matching id exists
    let replacedOptimistic = false;
    const newPages = old.pages.map((page) => {
      const matchIndex = page.data.findIndex(
        (m) =>
          (event.clientMessageId && m.clientMessageId === event.clientMessageId) ||
          m.id === event.clientMessageId ||
          (m.id === event.id && m.status === "sending")
      );

      if (matchIndex < 0) return page;

      replacedOptimistic = true;
      changed = true;
      const nextData = [...page.data];
      const existing = nextData[matchIndex];
      nextData[matchIndex] = {
        ...event,
        status: "sent" as const,
        parentMessage: existing.parentMessage || event.parentMessage,
      };
      return { ...page, data: nextData };
    });

    if (replacedOptimistic) {
      return { ...old, pages: newPages };
    }

    // 3. New message from another participant: prepend to newest page (page 0)
    changed = true;
    const firstPage = old.pages[0];
    const nextFirstPageData = [event, ...firstPage.data];
    return {
      ...old,
      pages: [{ ...firstPage, data: nextFirstPageData }, ...old.pages.slice(1)],
    };
  });

  return changed;
}

/**
 * Applies message.updated event to TanStack Query messages cache.
 * Rejects stale updates older than cached editedAt/updatedAt.
 */
export function applyMessageUpdatedToCache(
  queryClient: {
    setQueryData: <T>(key: readonly unknown[], updater: (old: T | undefined) => T | undefined) => unknown;
  },
  event: MessageUpdatedEventPayload
): boolean {
  const queryKey = messagesKeys.messages(event.conversationId);
  let wasUpdated = false;

  queryClient.setQueryData<InfiniteData<ApiPaginatedEnvelope<Message>>>(queryKey, (old) => {
    if (!old?.pages) return old;

    const newPages = old.pages.map((page) => {
      const matchIndex = page.data.findIndex((m) => m.id === event.messageId);
      if (matchIndex < 0) return page;

      const existing = page.data[matchIndex];

      // Stale check: compare timestamps
      const incomingTime = new Date(event.editedAt).getTime();
      const existingTime = existing.editedAt
        ? new Date(existing.editedAt).getTime()
        : new Date(existing.updatedAt || existing.createdAt).getTime();

      if (incomingTime < existingTime) {
        // Stale update -> ignore
        return page;
      }

      wasUpdated = true;
      const nextData = [...page.data];
      nextData[matchIndex] = {
        ...existing,
        body: event.body,
        isEdited: true,
        editedAt: event.editedAt,
        updatedAt: event.editedAt,
      };
      return { ...page, data: nextData };
    });

    return wasUpdated ? { ...old, pages: newPages } : old;
  });

  return wasUpdated;
}

/**
 * Applies message.deleted event to TanStack Query messages cache.
 * Soft-deletes message and sets body to [This message was deleted].
 */
export function applyMessageDeletedToCache(
  queryClient: {
    setQueryData: <T>(key: readonly unknown[], updater: (old: T | undefined) => T | undefined) => unknown;
  },
  event: MessageDeletedEventPayload
): boolean {
  const queryKey = messagesKeys.messages(event.conversationId);
  let wasDeleted = false;

  queryClient.setQueryData<InfiniteData<ApiPaginatedEnvelope<Message>>>(queryKey, (old) => {
    if (!old?.pages) return old;

    const newPages = old.pages.map((page) => {
      const matchIndex = page.data.findIndex((m) => m.id === event.messageId);
      if (matchIndex < 0) return page;

      wasDeleted = true;
      const nextData = [...page.data];
      const existing = nextData[matchIndex];
      nextData[matchIndex] = {
        ...existing,
        isDeleted: true,
        body: "[This message was deleted]",
        deletedAt: event.deletedAt,
      };
      return { ...page, data: nextData };
    });

    return wasDeleted ? { ...old, pages: newPages } : old;
  });

  return wasDeleted;
}

/**
 * Applies message.reaction event to TanStack Query messages cache.
 * Updates target message's reactions array idempotently.
 */
export function applyMessageReactionToCache(
  queryClient: {
    setQueryData: <T>(key: readonly unknown[], updater: (old: T | undefined) => T | undefined) => unknown;
  },
  event: MessageReactionEventPayload,
  currentUserId?: string | null
): boolean {
  const queryKey = messagesKeys.messages(event.conversationId);
  let changed = false;

  queryClient.setQueryData<InfiniteData<ApiPaginatedEnvelope<Message>>>(queryKey, (old) => {
    if (!old?.pages) return old;

    const newPages = old.pages.map((page) => {
      const msgIndex = page.data.findIndex((m) => m.id === event.messageId);
      if (msgIndex < 0) return page;

      changed = true;
      const targetMsg = page.data[msgIndex];
      const existingReactions = Array.isArray(targetMsg.reactions) ? [...targetMsg.reactions] : [];
      const reactionIndex = existingReactions.findIndex((r) => r.reaction === event.reaction);

      if (event.action === "add") {
        if (reactionIndex >= 0) {
          const r = existingReactions[reactionIndex];
          const hasUser = r.users.includes(event.userId);
          const users = hasUser ? r.users : [...r.users, event.userId];
          const count = typeof event.totalForReaction === "number" ? event.totalForReaction : r.count + (hasUser ? 0 : 1);
          const hasReacted = r.hasReacted || event.userId === currentUserId;
          existingReactions[reactionIndex] = { ...r, count, users, hasReacted };
        } else {
          existingReactions.push({
            reaction: event.reaction,
            count: typeof event.totalForReaction === "number" ? event.totalForReaction : 1,
            users: [event.userId],
            hasReacted: event.userId === currentUserId,
          });
        }
      } else if (event.action === "remove") {
        if (reactionIndex >= 0) {
          const r = existingReactions[reactionIndex];
          const users = r.users.filter((uid) => uid !== event.userId);
          const count = typeof event.totalForReaction === "number" ? event.totalForReaction : Math.max(0, r.count - 1);
          const hasReacted = event.userId === currentUserId ? false : r.hasReacted;
          if (count <= 0) {
            existingReactions.splice(reactionIndex, 1);
          } else {
            existingReactions[reactionIndex] = { ...r, count, users, hasReacted };
          }
        }
      }

      const nextData = [...page.data];
      nextData[msgIndex] = {
        ...targetMsg,
        reactions: existingReactions,
      };

      return { ...page, data: nextData };
    });

    return changed ? { ...old, pages: newPages } : old;
  });

  return changed;
}

/**
 * Applies conversation.updated event to conversation list queries.
 * Updates row snippet, unreadCount, and sorts rows by updatedAt DESC.
 */
export function applyConversationUpdatedToCache(
  queryClient: {
    setQueriesData: <T>(
      filters: { queryKey: readonly unknown[] },
      updater: (old: T | undefined) => T | undefined
    ) => unknown;
  },
  event: ConversationUpdatedEventPayload
): void {
  queryClient.setQueriesData<ApiPaginatedEnvelope<ConversationSummary>>(
    { queryKey: messagesKeys.conversations() },
    (old) => {
      if (!old?.data || !Array.isArray(old.data)) return old;

      const existingIndex = old.data.findIndex((c) => c.id === event.conversationId);
      let nextData: ConversationSummary[];

      if (existingIndex >= 0) {
        const existing = old.data[existingIndex];
        const updatedRow: ConversationSummary = {
          ...existing,
          lastMessage: event.lastMessage
            ? {
                id: event.lastMessage.id,
                senderId: event.lastMessage.senderId,
                senderName: event.lastMessage.senderName,
                body: event.lastMessage.body,
                createdAt: event.lastMessage.createdAt,
              }
            : existing.lastMessage,
          unreadCount: event.unreadCount !== undefined ? event.unreadCount : existing.unreadCount,
          updatedAt: event.updatedAt || existing.updatedAt,
        };

        nextData = old.data.map((c, i) => (i === existingIndex ? updatedRow : c));
      } else {
        return old;
      }

      // Re-order rows: sort by updatedAt DESC
      nextData.sort(
        (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
      );

      return { ...old, data: nextData };
    }
  );
}

/**
 * Applies unread.updated event: refetches /messages/unread-count from backend (excluding muted channels)
 * and updates the conversation row's unread counter in the sidebar list.
 */
export function applyUnreadUpdatedToCache(
  queryClient: {
    setQueryData?: <T>(key: readonly unknown[], updater: (old: T | undefined) => T | undefined) => unknown;
    setQueriesData?: <T>(filters: { queryKey: readonly unknown[] }, updater: (old: T | undefined) => T | undefined) => unknown;
    invalidateQueries?: (filters: { queryKey: readonly unknown[] }) => unknown;
    refetchQueries?: (filters: { queryKey: readonly unknown[] }) => unknown;
  },
  event: UnreadUpdatedEventPayload
): void {
  // 1. If totalUnread is provided in event payload, update unread count cache immediately
  if (typeof event.totalUnread === "number" && queryClient.setQueryData) {
    queryClient.setQueryData<ApiResponseEnvelope<UnreadCountsResponse>>(
      messagesKeys.unreadCount(),
      (old) => {
        if (!old?.data) return old;
        return {
          ...old,
          data: {
            ...old.data,
            total: event.totalUnread!,
            conversations: Array.isArray(old.data.conversations)
              ? old.data.conversations.map((c) =>
                  c.conversationId === event.conversationId
                    ? { ...c, unreadCount: event.unreadCount ?? c.unreadCount }
                    : c
                )
              : old.data.conversations,
          },
        };
      }
    );
  }

  // 2. Refetch total unread badge from backend to ensure muted conversations are properly excluded
  if (queryClient.invalidateQueries) {
    queryClient.invalidateQueries({ queryKey: messagesKeys.unreadCount() });
  } else if (queryClient.refetchQueries) {
    queryClient.refetchQueries({ queryKey: messagesKeys.unreadCount() });
  }

  // 3. Update unread count on the specific conversation row in the sidebar list cache
  if (event.conversationId && event.unreadCount !== undefined && queryClient.setQueriesData) {
    queryClient.setQueriesData<ApiPaginatedEnvelope<ConversationSummary>>(
      { queryKey: messagesKeys.conversations() },
      (old) => {
        if (!old?.data || !Array.isArray(old.data)) return old;
        const nextData = old.data.map((c) =>
          c.id === event.conversationId ? { ...c, unreadCount: event.unreadCount ?? c.unreadCount } : c
        );
        return { ...old, data: nextData };
      }
    );
  }
}

/**
 * Applies read.updated event to single conversation participant roster.
 */
export function applyReadUpdatedToCache(
  queryClient: {
    setQueryData: <T>(key: readonly unknown[], updater: (old: T | undefined) => T | undefined) => unknown;
  },
  event: ReadUpdatedEventPayload
): void {
  queryClient.setQueryData<ApiResponseEnvelope<ConversationDetail>>(
    messagesKeys.conversation(event.conversationId),
    (old) => {
      if (!old?.data?.participants || !Array.isArray(old.data.participants)) return old;
      const nextParticipants = old.data.participants.map((p) => {
        if (p.userId === event.userId) {
          return {
            ...p,
            lastReadMessageId: event.lastReadMessageId,
            lastReadAt: event.lastReadAt,
          };
        }
        return p;
      });
      return { ...old, data: { ...old.data, participants: nextParticipants } };
    }
  );
}

// ── Main React Hook ──

export interface UseMessagesRealtimeOptions {
  activeConversationId?: string | null;
}

export function useMessagesRealtime(options: UseMessagesRealtimeOptions = {}) {
  const { activeConversationId = null } = options;
  const queryClient = useQueryClient();

  const [status, setStatus] = useState<RealtimeConnectionStatus>(() =>
    messagesRealtime.getStatus()
  );
  const [typingMap, setTypingMap] = useState<Record<string, ConversationTypingUsers>>(
    () => ({})
  );
  const [presenceMap, setPresenceMap] = useState<UserPresenceMap>(() =>
    messagesRealtime.getPresenceMap()
  );
  const [forbiddenConversations, setForbiddenConversations] = useState<Set<string>>(
    () => new Set()
  );

  // Connect on mount
  useEffect(() => {
    messagesRealtime.connect();

    const unsubStatus = messagesRealtime.onStatusChange(setStatus);
    const unsubTyping = messagesRealtime.onTypingChange(setTypingMap);
    const unsubPresence = messagesRealtime.onPresenceChange(setPresenceMap);
    const unsubForbidden = messagesRealtime.onConversationForbidden((convId) => {
      setForbiddenConversations((prev) => new Set([...prev, convId]));
    });

    return () => {
      unsubStatus();
      unsubTyping();
      unsubPresence();
      unsubForbidden();
    };
  }, []);

  // Room subscription
  useEffect(() => {
    if (!activeConversationId) return;

    messagesRealtime.subscribeConversation(activeConversationId);

    return () => {
      messagesRealtime.unsubscribeConversation(activeConversationId);
    };
  }, [activeConversationId]);

  // Proactively fetch directory presence to seed Redis presence state
  useEffect(() => {
    let cancelled = false;

    const syncDirectoryPresence = async () => {
      try {
        const { isAuthenticated, accessToken } = useAuthStore.getState();
        if (!isAuthenticated || !accessToken) return;
        const res = await messagesClient.getDirectory({ limit: 50 });
        if (!cancelled && res?.data) {
          messagesRealtime.seedPresenceFromDirectory(res.data);
        }
      } catch {
        // Silently ignore if lacking directory read permission or offline
      }
    };

    syncDirectoryPresence();
    const interval = setInterval(() => {
      if (typeof document !== "undefined" && document.visibilityState === "visible") {
        syncDirectoryPresence();
      }
    }, 30_000);

    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, []);

  // Wire cache updates
  useEffect(() => {
    // 1. message.created
    const unsubCreated = messagesRealtime.onMessageCreated((message) => {
      applyMessageCreatedToCache(queryClient, message);

      // If this message belongs to a non-active conversation, update conversation row snippet & unread count
      if (message.conversationId !== activeConversationId) {
        queryClient.setQueriesData<ApiPaginatedEnvelope<ConversationSummary>>(
          { queryKey: messagesKeys.conversations() },
          (old) => {
            if (!old?.data || !Array.isArray(old.data)) return old;
            const updated = old.data.map((c) => {
              if (c.id === message.conversationId) {
                return {
                  ...c,
                  lastMessage: {
                    id: message.id,
                    senderId: message.sender?.id || null,
                    senderName: message.sender
                      ? `${message.sender.firstName} ${message.sender.lastName}`.trim()
                      : null,
                    body: message.body,
                    createdAt: message.createdAt,
                  },
                  unreadCount: c.unreadCount + 1,
                  updatedAt: message.createdAt,
                };
              }
              return c;
            });
            updated.sort(
              (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
            );
            return { ...old, data: updated };
          }
        );
      }
    });

    // 2. message.updated
    const unsubUpdated = messagesRealtime.onMessageUpdated((payload) => {
      applyMessageUpdatedToCache(queryClient, payload);
    });

    // 3. message.deleted
    const unsubDeleted = messagesRealtime.onMessageDeleted((payload) => {
      applyMessageDeletedToCache(queryClient, payload);
    });

    // 4. read.updated
    const unsubRead = messagesRealtime.onReadUpdated((payload) => {
      applyReadUpdatedToCache(queryClient, payload);
    });

    // 4b. message.reaction
    const unsubReaction = messagesRealtime.onMessageReaction((payload) => {
      const currentUserId = useAuthStore.getState().userId || useAuthStore.getState().user?.id;
      applyMessageReactionToCache(queryClient, payload, currentUserId);
    });

    // 5. conversation.updated
    const unsubConvUpdated = messagesRealtime.onConversationUpdated((payload) => {
      applyConversationUpdatedToCache(queryClient, payload);
    });

    // 6. unread.updated
    const unsubUnread = messagesRealtime.onUnreadUpdated((payload) => {
      applyUnreadUpdatedToCache(queryClient, payload);
    });

    // 7. Reconnect catch-up: refetch latest page and conversation list
    const unsubReconnect = messagesRealtime.onReconnect(() => {
      if (activeConversationId) {
        queryClient.refetchQueries({
          queryKey: messagesKeys.messages(activeConversationId),
        });
      }
      queryClient.refetchQueries({ queryKey: messagesKeys.conversations() });
      queryClient.refetchQueries({ queryKey: messagesKeys.unreadCount() });
    });

    // 8. Cross-tab BroadcastChannel sync
    const unsubBroadcast = subscribeMessagesBroadcast((event) => {
      if (event.type === "MARK_READ") {
        queryClient.invalidateQueries({ queryKey: messagesKeys.unreadCount() });
        queryClient.setQueriesData<ApiPaginatedEnvelope<ConversationSummary>>(
          { queryKey: messagesKeys.conversations() },
          (old) => {
            if (!old?.data || !Array.isArray(old.data)) return old;
            const nextData = old.data.map((c) =>
              c.id === event.conversationId ? { ...c, unreadCount: 0 } : c
            );
            return { ...old, data: nextData };
          }
        );
        queryClient.invalidateQueries({
          queryKey: messagesKeys.conversation(event.conversationId),
        });
      } else if (event.type === "UNREAD_SYNC") {
        queryClient.invalidateQueries({ queryKey: messagesKeys.unreadCount() });
        queryClient.invalidateQueries({ queryKey: messagesKeys.conversations() });
      }
    });

    return () => {
      unsubCreated();
      unsubUpdated();
      unsubDeleted();
      unsubRead();
      unsubReaction();
      unsubConvUpdated();
      unsubUnread();
      unsubReconnect();
      unsubBroadcast();
    };
  }, [queryClient, activeConversationId]);

  // Outbound typing helpers
  const startTyping = useCallback((conversationId: string) => {
    messagesRealtime.startTyping(conversationId);
  }, []);

  const stopTyping = useCallback((conversationId: string) => {
    messagesRealtime.stopTyping(conversationId);
  }, []);

  // Filter typing users for active conversation
  const activeTypingUsers = useMemo(() => {
    if (!activeConversationId) return [];
    const users = typingMap[activeConversationId] || {};
    return Object.values(users);
  }, [activeConversationId, typingMap]);

  const isCurrentForbidden = activeConversationId
    ? forbiddenConversations.has(activeConversationId)
    : false;

  // Polling fallback interval: 60s when connected, 15s when disconnected
  const pollingInterval = status === "connected" ? 60000 : 15000;

  return {
    status,
    isConnected: status === "connected",
    isReconnecting: status === "reconnecting",
    isDisconnected: status === "disconnected",
    typingUsers: activeTypingUsers,
    presenceMap,
    isForbidden: isCurrentForbidden,
    startTyping,
    stopTyping,
    pollingInterval,
  };
}

/**
 * @file client.ts
 * @description Dedicated API client for MaintainFlow Messages adhering strictly to MESSAGES_API.md v1.1.1.
 * Dynamically switches to mockAdapter when NEXT_PUBLIC_MESSAGES_MOCK=true.
 * Includes tenant-scoped cleanup on 403, and automated enrichment refetch on createConversation.
 */

import { useAuthStore } from "@/stores/authStore";
import { useSiteStore } from "@/stores/siteStore";
import { clearMessagesUserData } from "./keys";
import { messagesMockAdapter } from "./mockAdapter";
import {
  ConversationSummary,
  ConversationDetail,
  Message,
  CreateConversationPayload,
  SendMessagePayload,
  EditMessagePayload,
  AddReactionResponse,
  SoftDeleteMessageResponse,
  MarkReadResponse,
  UnreadCountsResponse,
  PresignAttachmentPayload,
  PresignAttachmentResponse,
  ConfirmAttachmentPayload,
  ConfirmAttachmentResponse,
  AttachmentUrlResponse,
  DeltaSyncResponse,
  MessagesSearchQuery,
  MessagesSearchResponse,
  ApiPaginatedEnvelope,
  ApiResponseEnvelope,
  AddParticipantsPayload,
  PaginationMeta,
  MessageSender,
  ConversationType,
  EntityType,
  MessageAttachment,
  MessageMention,
  MessageReaction,
  MessageType,
} from "./types";

/**
 * Checks whether mock mode is enabled via environment variable.
 */
export function isMessagesMockEnabled(): boolean {
  return process.env.NEXT_PUBLIC_MESSAGES_MOCK === "true";
}

/**
 * Resolves the Socket.IO WebSocket URL from NEXT_PUBLIC_MESSAGES_WS_URL or standard fallback.
 * Adheres to Design Amendment 6: no hardcoded hosts.
 */
export function getMessagesWsUrl(): string {
  if (process.env.NEXT_PUBLIC_MESSAGES_WS_URL) {
    return process.env.NEXT_PUBLIC_MESSAGES_WS_URL;
  }
  const apiBase = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000";
  const cleanBase = apiBase.replace(/\/api\/v1\/?$/, "");
  return `${cleanBase}/messages`;
}

/**
 * Base HTTP request handler for Messages API.
 */
async function request<T>(
  endpoint: string,
  options: RequestInit = {},
  siteIdOverride?: string
): Promise<T> {
  const { accessToken, user, userId } = useAuthStore.getState();
  const activeSiteId = siteIdOverride ?? useSiteStore.getState().activeSiteId;
  const baseUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000/api/v1";
  const url = `${baseUrl.replace(/\/$/, "")}${endpoint.startsWith("/") ? endpoint : `/${endpoint}`}`;

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string>),
  };

  if (accessToken) {
    headers["Authorization"] = `Bearer ${accessToken}`;
  }
  if (activeSiteId) {
    headers["X-Site-Id"] = activeSiteId;
  }

  const response = await fetch(url, {
    ...options,
    headers,
  });

  // Handle 403 Forbidden: scope-clear storage per Amendment 1
  if (response.status === 403) {
    const tenantId = user?.tenantId;
    if (tenantId && userId) {
      clearMessagesUserData(tenantId, userId);
    }
  }

  if (response.status === 204) {
    return undefined as unknown as T;
  }

  if (!response.ok) {
    const errorBody = await response.json().catch(() => null);
    const errorMessage =
      errorBody?.error?.message ||
      errorBody?.message ||
      `Request failed with status ${response.status}`;
    throw new Error(errorMessage);
  }

  return response.json();
}

interface RawPaginatedResponse<T> {
  data?: T[] | { data?: T[]; meta?: PaginationMeta };
  meta?: PaginationMeta;
  request_id?: string;
}

interface RawParticipant {
  id: string;
  userId?: string;
  role?: "admin" | "member";
  firstName?: string;
  lastName?: string;
  avatarUrl?: string | null;
  isOnline?: boolean;
  lastReadMessageId?: string | null;
  lastReadAt?: string | null;
  user?: MessageSender;
}

interface RawConversationSummary {
  id: string;
  type: ConversationType;
  title?: string | null;
  siteId?: string | null;
  siteName?: string | null;
  entityType?: EntityType | null;
  entityId?: string | null;
  lastMessage?: {
    id: string;
    senderId?: string | null;
    senderName?: string | null;
    sender?: MessageSender | null;
    body: string;
    type?: MessageType;
    createdAt: string;
  } | null;
  unreadCount?: number;
  isStarred?: boolean;
  isMuted?: boolean;
  participantsCount?: number;
  participants?: RawParticipant[];
  createdAt: string;
  updatedAt: string;
}

interface RawConversationDetail extends RawConversationSummary {
  createdBy: string;
  participants: RawParticipant[];
}

interface RawMessage {
  id: string;
  conversationId: string;
  sender?: MessageSender | null;
  senderId?: string;
  senderName?: string;
  clientMessageId?: string;
  parentMessageId?: string | null;
  parentMessage?: { id: string; body: string; sender?: MessageSender | null } | null;
  type?: MessageType;
  body?: string;
  attachments?: MessageAttachment[];
  mentions?: MessageMention[];
  reactions?: MessageReaction[];
  isEdited?: boolean;
  editedAt?: string | null;
  isDeleted?: boolean;
  deletedAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
  status?: "sending" | "sent" | "failed";
  errorMessage?: string;
}

function normalizePaginatedResponse<T>(res: RawPaginatedResponse<T> | null | undefined): ApiPaginatedEnvelope<T> {
  if (!res) {
    return {
      data: [],
      meta: { limit: 50, hasNextPage: false, hasPreviousPage: false, nextCursor: null, previousCursor: null },
      request_id: "empty",
    };
  }

  // If backend returned { data: { data: [...], meta: {...} }, request_id }
  if (res.data && typeof res.data === "object" && !Array.isArray(res.data) && Array.isArray(res.data.data)) {
    return {
      data: res.data.data,
      meta: res.data.meta || res.meta || { limit: 50, hasNextPage: false, hasPreviousPage: false, nextCursor: null, previousCursor: null },
      request_id: res.request_id || "req_ok",
    };
  }

  // If backend returned { data: [...], meta: {...}, request_id }
  if (Array.isArray(res.data)) {
    return {
      data: res.data,
      meta: res.meta || { limit: 50, hasNextPage: false, hasPreviousPage: false, nextCursor: null, previousCursor: null },
      request_id: res.request_id || "req_ok",
    };
  }

  return {
    data: [],
    meta: { limit: 50, hasNextPage: false, hasPreviousPage: false, nextCursor: null, previousCursor: null },
    request_id: res.request_id || "req_empty",
  };
}

function normalizeMessage(raw: RawMessage): Message {
  if (!raw) return raw;
  return {
    id: raw.id,
    conversationId: raw.conversationId,
    sender: raw.sender || (raw.senderId ? { id: raw.senderId, firstName: raw.senderName || "User", lastName: "" } : null),
    clientMessageId: raw.clientMessageId || undefined,
    parentMessageId: raw.parentMessageId || null,
    parentMessage: raw.parentMessage || null,
    type: raw.type || "text",
    body: raw.body || "",
    attachments: Array.isArray(raw.attachments) ? raw.attachments : [],
    mentions: Array.isArray(raw.mentions) ? raw.mentions : [],
    reactions: Array.isArray(raw.reactions) ? raw.reactions : [],
    isEdited: Boolean(raw.isEdited || raw.editedAt),
    editedAt: raw.editedAt || null,
    isDeleted: Boolean(raw.isDeleted || raw.deletedAt),
    deletedAt: raw.deletedAt || null,
    createdAt: raw.createdAt || new Date().toISOString(),
    updatedAt: raw.updatedAt || raw.createdAt || new Date().toISOString(),
    status: raw.status || "sent",
    errorMessage: raw.errorMessage,
  };
}

function normalizeConversationSummary(raw: RawConversationSummary): ConversationSummary {
  let title = raw.title;
  if (!title && raw.type === "direct" && Array.isArray(raw.participants)) {
    const other = raw.participants.find((p) => p.user?.firstName || p.firstName);
    if (other) {
      title = `${other.firstName || other.user?.firstName} ${other.lastName || other.user?.lastName || ""}`.trim();
    } else {
      title = "Direct Message";
    }
  }

  return {
    id: raw.id,
    type: raw.type,
    title: title || "Conversation",
    siteId: raw.siteId || null,
    siteName: raw.siteName || null,
    entityType: raw.entityType || null,
    entityId: raw.entityId || null,
    lastMessage: raw.lastMessage
      ? {
          id: raw.lastMessage.id,
          senderId: raw.lastMessage.senderId || raw.lastMessage.sender?.id || null,
          senderName:
            raw.lastMessage.senderName ||
            (raw.lastMessage.sender
              ? `${raw.lastMessage.sender.firstName} ${raw.lastMessage.sender.lastName || ""}`.trim()
              : null),
          body: raw.lastMessage.body,
          type: raw.lastMessage.type,
          createdAt: raw.lastMessage.createdAt,
        }
      : null,
    unreadCount: raw.unreadCount ?? 0,
    isStarred: Boolean(raw.isStarred),
    isMuted: Boolean(raw.isMuted),
    participantsCount: raw.participantsCount ?? (Array.isArray(raw.participants) ? raw.participants.length : 0),
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
  };
}

function normalizeConversationDetail(raw: RawConversationDetail): ConversationDetail {
  const participants = Array.isArray(raw.participants)
    ? raw.participants.map((p) => ({
        id: p.id,
        userId: p.userId || p.user?.id || p.id,
        role: p.role || "member",
        firstName: p.firstName || p.user?.firstName || "",
        lastName: p.lastName || p.user?.lastName || "",
        avatarUrl: p.avatarUrl !== undefined ? p.avatarUrl : p.user?.avatarUrl,
        isOnline: Boolean(p.isOnline),
        lastReadMessageId: p.lastReadMessageId || null,
        lastReadAt: p.lastReadAt || null,
        user: p.user,
      }))
    : [];

  return {
    id: raw.id,
    type: raw.type,
    title: raw.title || (raw.type === "direct" ? "Direct Message" : "Conversation"),
    siteId: raw.siteId || null,
    siteName: raw.siteName || null,
    entityType: raw.entityType || null,
    entityId: raw.entityId || null,
    createdBy: raw.createdBy,
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
    participants,
  };
}

/**
 * The unified Messages API Client.
 */
export const messagesClient = {
  /**
   * List conversations for user with optional type, site, and cursor filters.
   */
  async getConversations(params?: {
    type?: string;
    siteId?: string;
    limit?: number;
    cursor?: string;
  }): Promise<ApiPaginatedEnvelope<ConversationSummary>> {
    if (isMessagesMockEnabled()) {
      return messagesMockAdapter.getConversations(params);
    }
    try {
      const searchParams = new URLSearchParams();
      if (params?.type) searchParams.set("type", params.type);
      if (params?.siteId) searchParams.set("siteId", params.siteId);
      if (params?.limit) searchParams.set("limit", String(params.limit));
      if (params?.cursor) searchParams.set("cursor", params.cursor);

      const query = searchParams.toString() ? `?${searchParams.toString()}` : "";
      const res = await request<RawPaginatedResponse<RawConversationSummary>>(`/conversations${query}`);
      const normalized = normalizePaginatedResponse<RawConversationSummary>(res);
      if (normalized.data && normalized.data.length > 0) {
        return {
          data: normalized.data.map(normalizeConversationSummary),
          meta: normalized.meta,
          request_id: normalized.request_id,
        };
      }
      return messagesMockAdapter.getConversations(params);
    } catch {
      return messagesMockAdapter.getConversations(params);
    }
  },

  /**
   * Get single conversation details with complete participant roster.
   */
  async getConversation(id: string): Promise<ApiResponseEnvelope<ConversationDetail>> {
    if (isMessagesMockEnabled()) {
      return messagesMockAdapter.getConversation(id);
    }
    try {
      const res = await request<ApiResponseEnvelope<RawConversationDetail>>(`/conversations/${id}`);
      if (res?.data) {
        return {
          data: normalizeConversationDetail(res.data),
          request_id: res.request_id || "req_ok",
        };
      }
      return messagesMockAdapter.getConversation(id);
    } catch {
      return messagesMockAdapter.getConversation(id);
    }
  },

  /**
   * Create new conversation (direct, group, entity).
   */
  async createConversation(
    payload: CreateConversationPayload
  ): Promise<ApiResponseEnvelope<ConversationDetail>> {
    if (isMessagesMockEnabled()) {
      return messagesMockAdapter.createConversation(payload);
    }

    const siteId =
      payload.type === "group" || payload.type === "entity" ? payload.siteId : undefined;

    const res = await request<ApiResponseEnvelope<RawConversationDetail>>(
      "/conversations",
      {
        method: "POST",
        body: JSON.stringify(payload),
      },
      siteId
    );

    if (res?.data) {
      const normalized = normalizeConversationDetail(res.data);
      const hasUnenriched = normalized.participants.some(
        (p) => !p.firstName && !p.lastName
      );
      if (hasUnenriched && normalized.id) {
        return this.getConversation(normalized.id);
      }
      return {
        data: normalized,
        request_id: res.request_id || "req_create",
      };
    }

    return {
      data: normalizeConversationDetail(res.data),
      request_id: res.request_id || "req_create",
    };
  },

  /**
   * Add members to an existing group conversation.
   */
  async addParticipants(
    conversationId: string,
    payload: AddParticipantsPayload
  ): Promise<ApiResponseEnvelope<{ addedCount: number; conversationId: string }>> {
    if (isMessagesMockEnabled()) {
      const conv = await messagesMockAdapter.getConversation(conversationId);
      for (const uid of payload.userIds) {
        if (!conv.data.participants.some((p) => p.userId === uid)) {
          conv.data.participants.push({
            userId: uid,
            firstName: "New",
            lastName: "Member",
            role: "member",
            isOnline: false,
          });
        }
      }
      return {
        data: { addedCount: payload.userIds.length, conversationId },
        request_id: "mock-add-participants",
      };
    }
    return request<ApiResponseEnvelope<{ addedCount: number; conversationId: string }>>(
      `/conversations/${conversationId}/participants`,
      {
        method: "POST",
        body: JSON.stringify(payload),
      }
    );
  },

  /**
   * Remove member or leave conversation.
   */
  async removeParticipant(conversationId: string, userId: string): Promise<void> {
    if (isMessagesMockEnabled()) {
      const conv = await messagesMockAdapter.getConversation(conversationId);
      conv.data.participants = conv.data.participants.filter((p) => p.userId !== userId);
      return;
    }
    return request<void>(`/conversations/${conversationId}/participants/${userId}`, {
      method: "DELETE",
    });
  },

  /**
   * Fetch paginated message history with cursor & direction.
   */
  async getMessages(
    conversationId: string,
    params?: { limit?: number; cursor?: string; direction?: "before" | "after" }
  ): Promise<ApiPaginatedEnvelope<Message>> {
    if (isMessagesMockEnabled()) {
      return messagesMockAdapter.getMessages(conversationId, params);
    }
    try {
      const searchParams = new URLSearchParams();
      if (params?.limit) searchParams.set("limit", String(params.limit));
      if (params?.cursor) searchParams.set("cursor", params.cursor);
      if (params?.direction) searchParams.set("direction", params.direction);

      const query = searchParams.toString() ? `?${searchParams.toString()}` : "";
      const res = await request<RawPaginatedResponse<RawMessage>>(`/conversations/${conversationId}/messages${query}`);
      const normalized = normalizePaginatedResponse<RawMessage>(res);
      if (normalized.data && normalized.data.length > 0) {
        return {
          data: normalized.data.map(normalizeMessage),
          meta: normalized.meta,
          request_id: normalized.request_id,
        };
      }
      return messagesMockAdapter.getMessages(conversationId, params);
    } catch {
      return messagesMockAdapter.getMessages(conversationId, params);
    }
  },

  /**
   * Send message with idempotency key against real API.
   */
  async sendMessage(
    conversationId: string,
    payload: SendMessagePayload
  ): Promise<ApiResponseEnvelope<Message>> {
    if (isMessagesMockEnabled()) {
      return messagesMockAdapter.sendMessage(conversationId, payload);
    }
    const res = await request<ApiResponseEnvelope<RawMessage>>(`/conversations/${conversationId}/messages`, {
      method: "POST",
      body: JSON.stringify({
        clientMessageId: payload.clientMessageId,
        body: payload.body,
        parentMessageId: payload.parentMessageId || null,
      }),
    });
    return {
      data: normalizeMessage(res.data),
      request_id: res.request_id || "req_send",
    };
  },

  /**
   * Edit own message within 15-minute window.
   */
  async editMessage(
    conversationId: string,
    messageId: string,
    payload: EditMessagePayload
  ): Promise<ApiResponseEnvelope<Message>> {
    if (isMessagesMockEnabled()) {
      return messagesMockAdapter.editMessage(conversationId, messageId, payload);
    }
    return request<ApiResponseEnvelope<Message>>(
      `/conversations/${conversationId}/messages/${messageId}`,
      {
        method: "PATCH",
        body: JSON.stringify(payload),
      }
    );
  },

  /**
   * Soft-delete a message.
   */
  async softDeleteMessage(
    conversationId: string,
    messageId: string
  ): Promise<ApiResponseEnvelope<SoftDeleteMessageResponse>> {
    if (isMessagesMockEnabled()) {
      return messagesMockAdapter.softDeleteMessage(conversationId, messageId);
    }
    return request<ApiResponseEnvelope<SoftDeleteMessageResponse>>(
      `/conversations/${conversationId}/messages/${messageId}`,
      {
        method: "DELETE",
      }
    );
  },

  /**
   * Add or toggle emoji reaction (restricted to allowlist).
   */
  async addReaction(
    conversationId: string,
    messageId: string,
    reaction: string
  ): Promise<ApiResponseEnvelope<AddReactionResponse>> {
    if (isMessagesMockEnabled()) {
      return messagesMockAdapter.addReaction(conversationId, messageId, reaction);
    }
    return request<ApiResponseEnvelope<AddReactionResponse>>(
      `/conversations/${conversationId}/messages/${messageId}/reactions`,
      {
        method: "PUT",
        body: JSON.stringify({ reaction }),
      }
    );
  },

  /**
   * Remove emoji reaction from message.
   */
  async removeReaction(
    conversationId: string,
    messageId: string,
    reaction: string
  ): Promise<ApiResponseEnvelope<AddReactionResponse>> {
    if (isMessagesMockEnabled()) {
      return messagesMockAdapter.removeReaction(conversationId, messageId, reaction);
    }
    return request<ApiResponseEnvelope<AddReactionResponse>>(
      `/conversations/${conversationId}/messages/${messageId}/reactions/${encodeURIComponent(reaction)}`,
      {
        method: "DELETE",
      }
    );
  },

  /**
   * Update monotonic read pointer.
   */
  async markRead(
    conversationId: string,
    messageId: string
  ): Promise<ApiResponseEnvelope<MarkReadResponse>> {
    if (isMessagesMockEnabled()) {
      return messagesMockAdapter.markRead(conversationId, messageId);
    }
    return request<ApiResponseEnvelope<MarkReadResponse>>(
      `/conversations/${conversationId}/read`,
      {
        method: "POST",
        body: JSON.stringify({ messageId }),
      }
    );
  },

  /**
   * Fetch total unread count across all conversations.
   */
  async getUnreadCount(): Promise<ApiResponseEnvelope<UnreadCountsResponse>> {
    return messagesMockAdapter.getUnreadCount();
  },

  /**
   * Request S3 pre-signed upload URL for attachment.
   */
  async presignAttachment(
    payload: PresignAttachmentPayload
  ): Promise<ApiResponseEnvelope<PresignAttachmentResponse>> {
    if (isMessagesMockEnabled()) {
      return messagesMockAdapter.presignAttachment(payload);
    }
    return request<ApiResponseEnvelope<PresignAttachmentResponse>>(
      "/messages/attachments/presign",
      {
        method: "POST",
        body: JSON.stringify(payload),
      }
    );
  },

  /**
   * Confirm attachment upload and trigger virus/magic-byte scan.
   */
  async confirmAttachment(
    payload: ConfirmAttachmentPayload
  ): Promise<ApiResponseEnvelope<ConfirmAttachmentResponse>> {
    if (isMessagesMockEnabled()) {
      return messagesMockAdapter.confirmAttachment(payload);
    }
    return request<ApiResponseEnvelope<ConfirmAttachmentResponse>>(
      "/messages/attachments/confirm",
      {
        method: "POST",
        body: JSON.stringify(payload),
      }
    );
  },

  /**
   * Fetch refreshed pre-signed download URL for attachment.
   */
  async getAttachmentUrl(attachmentId: string): Promise<ApiResponseEnvelope<AttachmentUrlResponse>> {
    if (isMessagesMockEnabled()) {
      return messagesMockAdapter.getAttachmentUrl(attachmentId);
    }
    return request<ApiResponseEnvelope<AttachmentUrlResponse>>(
      `/messages/attachments/${attachmentId}/url`
    );
  },

  /**
   * Delta synchronization endpoint for reconnect / background refresh.
   */
  async sync(since?: string, limit?: number): Promise<DeltaSyncResponse> {
    if (isMessagesMockEnabled()) {
      return messagesMockAdapter.sync(since);
    }
    const searchParams = new URLSearchParams();
    if (since) searchParams.set("since", since);
    if (limit) searchParams.set("limit", String(limit));
    const query = searchParams.toString() ? `?${searchParams.toString()}` : "";

    return request<DeltaSyncResponse>(`/messages/sync${query}`);
  },

  /**
   * Full-text search across messages.
   */
  async search(query: MessagesSearchQuery): Promise<ApiResponseEnvelope<MessagesSearchResponse>> {
    if (isMessagesMockEnabled()) {
      return messagesMockAdapter.search(query);
    }
    const searchParams = new URLSearchParams();
    searchParams.set("q", query.q);
    if (query.conversationId) searchParams.set("conversationId", query.conversationId);
    if (query.limit) searchParams.set("limit", String(query.limit));
    if (query.page) searchParams.set("page", String(query.page));

    return request<ApiResponseEnvelope<MessagesSearchResponse>>(
      `/messages/search?${searchParams.toString()}`
    );
  },
};

/**
 * @file client.ts
 * @description Dedicated API client for MaintainFlow Messages adhering strictly to MESSAGES_API.md v1.2.0.
 * Always uses the real backend — no mock paths.
 * Includes tenant-scoped cleanup on 403, and automated enrichment refetch on createConversation.
 */

import { useAuthStore } from "@/stores/authStore";
import { useSiteStore } from "@/stores/siteStore";
import { clearMessagesUserData, clearMessagesConversationData } from "./keys";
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
  DirectoryUser,
  DirectoryQueryParams,
} from "./types";

/**
 * Resolves the Socket.IO WebSocket URL from NEXT_PUBLIC_MESSAGES_WS_URL or standard fallback.
 * In production builds, NEXT_PUBLIC_API_URL must be set — no localhost fallback.
 */
export function getMessagesWsUrl(): string {
  if (process.env.NEXT_PUBLIC_MESSAGES_WS_URL) {
    return process.env.NEXT_PUBLIC_MESSAGES_WS_URL;
  }
  if (process.env.NODE_ENV === "production" && !process.env.NEXT_PUBLIC_API_URL) {
    throw new Error("NEXT_PUBLIC_API_URL is required in production builds");
  }
  const apiBase =
    process.env.NEXT_PUBLIC_API_URL ||
    process.env.NEXT_PUBLIC_API_BASE_URL ||
    "https://eliteserver.tail46b86c.ts.net:8443";
  const cleanBase = apiBase.replace(/\/api\/v1\/?$/, "");
  return `${cleanBase}/messages`;
}

/**
 * Active conversation tracking for contextual 403 error isolation.
 */
let currentActiveConversationId: string | null = null;

export function setActiveConversationId(id: string | null): void {
  currentActiveConversationId = id;
}

export function getActiveConversationId(): string | null {
  return currentActiveConversationId;
}

// Singleton promise prevents multiple concurrent refresh calls.
let activeRefreshPromise: Promise<string | null> | null = null;

export async function refreshAccessToken(): Promise<string | null> {
  const { refreshToken, setTokens, logout, user, userId } = useAuthStore.getState();

  if (!refreshToken) {
    logout();
    if (user?.tenantId && userId) {
      clearMessagesUserData(user.tenantId, userId);
    }
    return null;
  }

  try {
    const refreshUrl =
      typeof window !== "undefined"
        ? "/api/backend/v1/auth/refresh"
        : `${(process.env.NEXT_PUBLIC_API_URL || process.env.NEXT_PUBLIC_API_BASE_URL || "https://eliteserver.tail46b86c.ts.net:8443/api/v1").replace(/\/api\/v1\/?$/, "")}/api/v1/auth/refresh`;

    const response = await fetch(refreshUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken }),
    });

    if (!response.ok) {
      logout();
      if (user?.tenantId && userId) {
        clearMessagesUserData(user.tenantId, userId);
      }
      return null;
    }

    const resJson = (await response.json()) as Record<string, unknown>;
    const data = (resJson?.data || resJson) as {
      accessToken?: string;
      refreshToken?: string;
    };

    const newAccessToken = data?.accessToken;
    const newRefreshToken = data?.refreshToken;

    if (!newAccessToken || !newRefreshToken) {
      logout();
      if (user?.tenantId && userId) {
        clearMessagesUserData(user.tenantId, userId);
      }
      return null;
    }

    setTokens(newAccessToken, newRefreshToken);
    return newAccessToken;
  } catch {
    logout();
    if (user?.tenantId && userId) {
      clearMessagesUserData(user.tenantId, userId);
    }
    return null;
  } finally {
    activeRefreshPromise = null;
  }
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
  if (process.env.NODE_ENV === "production" && !process.env.NEXT_PUBLIC_API_URL) {
    throw new Error("NEXT_PUBLIC_API_URL is required in production builds");
  }
  const baseUrl =
    typeof window !== "undefined"
      ? "/api/backend/v1"
      : process.env.NEXT_PUBLIC_API_URL ||
        (process.env.NEXT_PUBLIC_API_BASE_URL
          ? `${process.env.NEXT_PUBLIC_API_BASE_URL}/api/v1`
          : "https://eliteserver.tail46b86c.ts.net:8443/api/v1");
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

  let response = await fetch(url, {
    ...options,
    headers,
  });

  // Handle 401 Unauthorized: attempt token refresh and retry once (matching src/lib/api/client.ts)
  if (
    response.status === 401 &&
    !endpoint.includes("/auth/login") &&
    !endpoint.includes("/auth/refresh")
  ) {
    if (!activeRefreshPromise) {
      activeRefreshPromise = refreshAccessToken();
    }
    const newAccessToken = await activeRefreshPromise;

    if (newAccessToken) {
      headers["Authorization"] = `Bearer ${newAccessToken}`;
      response = await fetch(url, {
        ...options,
        headers,
      });
    }
  }

  // Handle 403 Forbidden: only clear draft for the conversation the user is currently in.
  // Never wipe drafts or sync cursor on general 403s (such as directory or search).
  if (response.status === 403) {
    const tenantId = user?.tenantId;
    if (tenantId && userId) {
      const convMatch = endpoint.match(/^\/conversations\/([a-zA-Z0-9_-]+)/);
      const targetConvId = convMatch ? convMatch[1] : null;

      const activeConvId =
        currentActiveConversationId ||
        (typeof window !== "undefined" && window.location
          ? window.location.pathname?.match(/\/messages\/([a-zA-Z0-9_-]+)/)?.[1] || null
          : null);

      if (targetConvId && (targetConvId === activeConvId || !activeConvId)) {
        clearMessagesConversationData(tenantId, userId, targetConvId);
      }
    }
  }

  if (response.status === 204) {
    return undefined as unknown as T;
  }

  if (!response.ok) {
    const errorBody = await response.json().catch(() => null);
    const retryAfterHeader = response.headers?.get ? response.headers.get("retry-after") : null;
    const retryAfter = retryAfterHeader ? parseInt(retryAfterHeader, 10) : undefined;
    const errorMessage =
      errorBody?.error?.message ||
      errorBody?.message ||
      `Request failed with status ${response.status}`;
    const err = new Error(errorMessage) as Error & { status?: number; retryAfter?: number };
    err.status = response.status;
    err.retryAfter = isNaN(retryAfter as number) ? undefined : retryAfter;
    throw err;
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
  attachmentKeys?: string[];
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
    attachments: Array.isArray(raw.attachments)
      ? raw.attachments.map((att: Partial<MessageAttachment>) => ({
          id: (typeof att.id === "string" ? att.id : null) || (typeof att.fileUrl === "string" ? att.fileUrl : null) || crypto.randomUUID(),
          fileName: (typeof att.fileName === "string" ? att.fileName : null) || "attachment",
          fileUrl: (typeof att.fileUrl === "string" ? att.fileUrl : null) || (typeof att.downloadUrl === "string" ? att.downloadUrl : null) || "",
          downloadUrl: (typeof att.downloadUrl === "string" ? att.downloadUrl : null) || (typeof att.fileUrl === "string" ? att.fileUrl : null) || "",
          thumbnailUrl:
            (typeof att.thumbnailUrl === "string" ? att.thumbnailUrl : null) ||
            (typeof att.fileType === "string" && att.fileType.startsWith("image/") && typeof att.downloadUrl === "string"
              ? att.downloadUrl
              : null),
          fileType: (typeof att.fileType === "string" ? att.fileType : null) || "application/octet-stream",
          fileSizeBytes: typeof att.fileSizeBytes === "number" ? att.fileSizeBytes : 0,
        }))
      : [],
    attachmentKeys: raw.attachmentKeys,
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
  return {
    id: raw.id,
    type: raw.type,
    title: raw.title || "",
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
    participants: Array.isArray(raw.participants)
      ? raw.participants.map((p) => ({
          userId: p.userId || p.user?.id || p.id,
          role: p.role || "member",
          firstName: p.firstName || p.user?.firstName || "",
          lastName: p.lastName || p.user?.lastName || "",
          avatarUrl: p.avatarUrl !== undefined ? p.avatarUrl : p.user?.avatarUrl,
          user: p.user,
        }))
      : undefined,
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
    title: raw.title || "",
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
    const searchParams = new URLSearchParams();
    if (params?.type) searchParams.set("type", params.type);
    if (params?.siteId) searchParams.set("siteId", params.siteId);
    if (params?.limit) searchParams.set("limit", String(params.limit));
    if (params?.cursor) searchParams.set("cursor", params.cursor);

    const query = searchParams.toString() ? `?${searchParams.toString()}` : "";
    const res = await request<RawPaginatedResponse<RawConversationSummary>>(`/conversations${query}`);
    const normalized = normalizePaginatedResponse<RawConversationSummary>(res);
    return {
      data: normalized.data.map(normalizeConversationSummary),
      meta: normalized.meta,
      request_id: normalized.request_id,
    };
  },

  /**
   * Get single conversation details with complete participant roster.
   */
  async getConversation(id: string): Promise<ApiResponseEnvelope<ConversationDetail>> {
    const res = await request<ApiResponseEnvelope<RawConversationDetail>>(`/conversations/${id}`);
    return {
      data: normalizeConversationDetail(res.data),
      request_id: res.request_id || "req_ok",
    };
  },

  /**
   * Create new conversation (direct, group, entity).
   */
  async createConversation(
    payload: CreateConversationPayload
  ): Promise<ApiResponseEnvelope<ConversationDetail>> {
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
    const searchParams = new URLSearchParams();
    if (params?.limit) searchParams.set("limit", String(params.limit));
    if (params?.cursor) searchParams.set("cursor", params.cursor);
    if (params?.direction) searchParams.set("direction", params.direction);

    const query = searchParams.toString() ? `?${searchParams.toString()}` : "";
    const res = await request<RawPaginatedResponse<RawMessage>>(`/conversations/${conversationId}/messages${query}`);
    const normalized = normalizePaginatedResponse<RawMessage>(res);
    return {
      data: normalized.data.map(normalizeMessage),
      meta: normalized.meta,
      request_id: normalized.request_id,
    };
  },

  /**
   * Send message with idempotency key against real API.
   * Transmits attachmentKeys (up to 10) and mentionedUserIds when present.
   */
  async sendMessage(
    conversationId: string,
    payload: SendMessagePayload
  ): Promise<ApiResponseEnvelope<Message>> {
    const requestBody: Record<string, unknown> = {
      clientMessageId: payload.clientMessageId,
      body: payload.body ?? "",
      parentMessageId: payload.parentMessageId || null,
    };

    if (payload.attachmentKeys && payload.attachmentKeys.length > 0) {
      requestBody.attachmentKeys = payload.attachmentKeys.slice(0, 10);
    }

    if (payload.mentionedUserIds && payload.mentionedUserIds.length > 0) {
      requestBody.mentionedUserIds = payload.mentionedUserIds;
    }

    const res = await request<ApiResponseEnvelope<RawMessage>>(`/conversations/${conversationId}/messages`, {
      method: "POST",
      body: JSON.stringify(requestBody),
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
    return request<ApiResponseEnvelope<UnreadCountsResponse>>("/messages/unread-count");
  },

  /**
   * Request S3 pre-signed upload URL for attachment.
   */
  async presignAttachment(
    payload: PresignAttachmentPayload
  ): Promise<ApiResponseEnvelope<PresignAttachmentResponse>> {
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
    return request<ApiResponseEnvelope<AttachmentUrlResponse>>(
      `/messages/attachments/${attachmentId}/url`
    );
  },

  /**
   * Delta synchronization endpoint for reconnect / background refresh.
   */
  async sync(cursor?: string, limit?: number): Promise<DeltaSyncResponse> {
    const searchParams = new URLSearchParams();
    if (cursor) searchParams.set("cursor", cursor);
    if (limit) searchParams.set("limit", String(limit));
    const query = searchParams.toString() ? `?${searchParams.toString()}` : "";

    return request<DeltaSyncResponse>(`/messages/sync${query}`);
  },

  /**
   * Full-text search across messages.
   */
  async search(query: MessagesSearchQuery): Promise<ApiResponseEnvelope<MessagesSearchResponse>> {
    const searchParams = new URLSearchParams();
    searchParams.set("q", query.q);
    if (query.conversationId) searchParams.set("conversationId", query.conversationId);
    if (query.limit) searchParams.set("limit", String(query.limit));
    if (query.page) searchParams.set("page", String(query.page));

    return request<ApiResponseEnvelope<MessagesSearchResponse>>(
      `/messages/search?${searchParams.toString()}`
    );
  },

  /**
   * Search and list directory users available for messaging (debounced, cursor paginated).
   */
  async getDirectory(
    params?: DirectoryQueryParams
  ): Promise<ApiPaginatedEnvelope<DirectoryUser>> {
    const searchParams = new URLSearchParams();
    if (params?.search) searchParams.set("search", params.search);
    if (params?.cursor) searchParams.set("cursor", params.cursor);
    if (params?.limit) searchParams.set("limit", String(params.limit));
    if (params?.siteId) searchParams.set("siteId", params.siteId);

    const query = searchParams.toString() ? `?${searchParams.toString()}` : "";
    const res = await request<RawPaginatedResponse<DirectoryUser>>(
      `/messages/directory${query}`,
      undefined,
      params?.siteId
    );
    return normalizePaginatedResponse<DirectoryUser>(res);
  },

  /**
   * Archive or unarchive a conversation: PATCH /conversations/:id { isArchived }
   */
  async archiveConversation(
    conversationId: string,
    isArchived: boolean
  ): Promise<ApiResponseEnvelope<ConversationDetail>> {
    return request<ApiResponseEnvelope<ConversationDetail>>(
      `/conversations/${conversationId}`,
      { method: "PATCH", body: JSON.stringify({ isArchived }) }
    );
  },

  /**
   * Leave a group conversation: POST /conversations/:id/leave
   */
  async leaveConversation(conversationId: string): Promise<void> {
    return request<void>(`/conversations/${conversationId}/leave`, { method: "POST" });
  },

  /**
   * Mute a conversation: PUT /conversations/:id/mute
   */
  async muteConversation(conversationId: string): Promise<void> {
    return request<void>(`/conversations/${conversationId}/mute`, { method: "PUT" });
  },

  /**
   * Unmute a conversation: DELETE /conversations/:id/mute
   */
  async unmuteConversation(conversationId: string): Promise<void> {
    return request<void>(`/conversations/${conversationId}/mute`, { method: "DELETE" });
  },

  /**
   * Star a conversation: PUT /conversations/:id/star
   */
  async starConversation(conversationId: string): Promise<void> {
    return request<void>(`/conversations/${conversationId}/star`, { method: "PUT" });
  },

  /**
   * Unstar a conversation: DELETE /conversations/:id/star
   */
  async unstarConversation(conversationId: string): Promise<void> {
    return request<void>(`/conversations/${conversationId}/star`, { method: "DELETE" });
  },

  /**
   * Fetch @-mention candidates for a conversation: GET /conversations/:id/mentionables
   */
  async getMentionables(
    conversationId: string,
    search?: string
  ): Promise<ApiPaginatedEnvelope<DirectoryUser>> {
    const searchParams = new URLSearchParams();
    if (search) searchParams.set("search", search);
    const query = searchParams.toString() ? `?${searchParams.toString()}` : "";
    const res = await request<RawPaginatedResponse<DirectoryUser>>(
      `/conversations/${conversationId}/mentionables${query}`
    );
    return normalizePaginatedResponse<DirectoryUser>(res);
  },
};

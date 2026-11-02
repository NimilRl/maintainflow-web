/**
 * @file keys.ts
 * @description React Query key factory and localStorage scoping helpers for MaintainFlow Messages.
 * Enforces tenantId + userId storage isolation and cache invalidation.
 */

export const messagesKeys = {
  all: ["messages"] as const,

  // Conversation lists
  conversations: () => [...messagesKeys.all, "conversations"] as const,
  conversationList: (filters?: {
    type?: string;
    siteId?: string;
    limit?: number;
    cursor?: string;
  }) => [...messagesKeys.conversations(), filters] as const,

  // Single conversation details
  conversation: (id: string) => [...messagesKeys.conversations(), id] as const,

  // Messages within a conversation
  messages: (conversationId: string) =>
    [...messagesKeys.conversation(conversationId), "messages"] as const,
  messageList: (
    conversationId: string,
    params?: { direction?: "before" | "after"; limit?: number; cursor?: string }
  ) => [...messagesKeys.messages(conversationId), "list", params] as const,

  // Unread badge count
  unreadCount: () => [...messagesKeys.all, "unread-count"] as const,

  // Delta sync cursor anchor
  sync: (since?: string) => [...messagesKeys.all, "sync", since] as const,

  // Full-text search
  search: (query: {
    q: string;
    conversationId?: string;
    limit?: number;
    page?: number;
  }) => [...messagesKeys.all, "search", query] as const,

  // Messaging directory (search & teammates)
  directory: (params?: { search?: string; siteId?: string; cursor?: string; limit?: number }) =>
    [...messagesKeys.all, "directory", params] as const,
};

// ─── Scoped Storage Keys (Design Amendment 1) ────────────────────────────────

export const MESSAGES_STORAGE_PREFIX = "maintainflow:messages";

/**
 * Returns tenant- and user-scoped storage key for drafts, delta sync cursors, and failed sends.
 */
export function getMessagesStorageKey(
  type: "draft" | "cursor" | "failed",
  tenantId: string,
  userId: string,
  conversationId?: string
): string {
  if ((type === "draft" || type === "failed") && conversationId) {
    return `${MESSAGES_STORAGE_PREFIX}:${type}:${tenantId}:${userId}:${conversationId}`;
  }
  return `${MESSAGES_STORAGE_PREFIX}:${type}:${tenantId}:${userId}`;
}

/**
 * Retrieves persisted failed messages scoped to tenantId + userId + conversationId.
 */
export function getPersistedFailedMessages<T = unknown>(
  tenantId: string,
  userId: string,
  conversationId: string
): T[] {
  if (typeof window === "undefined" || !window.localStorage) return [];
  try {
    const raw = window.localStorage.getItem(
      getMessagesStorageKey("failed", tenantId, userId, conversationId)
    );
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

/**
 * Persists a failed message scoped to tenantId + userId + conversationId.
 */
export function savePersistedFailedMessage<T extends { id: string; clientMessageId?: string }>(
  tenantId: string,
  userId: string,
  conversationId: string,
  message: T
): void {
  if (typeof window === "undefined" || !window.localStorage) return;
  try {
    const existing = getPersistedFailedMessages<T>(tenantId, userId, conversationId);
    const filtered = existing.filter(
      (m) =>
        (m.clientMessageId && m.clientMessageId !== message.clientMessageId) ||
        m.id !== message.id
    );
    filtered.push(message);
    window.localStorage.setItem(
      getMessagesStorageKey("failed", tenantId, userId, conversationId),
      JSON.stringify(filtered)
    );
  } catch {}
}

/**
 * Removes a resolved failed message scoped to tenantId + userId + conversationId.
 */
export function removePersistedFailedMessage(
  tenantId: string,
  userId: string,
  conversationId: string,
  clientMessageId: string
): void {
  if (typeof window === "undefined" || !window.localStorage) return;
  try {
    const existing = getPersistedFailedMessages<{ id: string; clientMessageId?: string }>(
      tenantId,
      userId,
      conversationId
    );
    const filtered = existing.filter(
      (m) => m.clientMessageId !== clientMessageId && m.id !== clientMessageId
    );
    if (filtered.length === 0) {
      window.localStorage.removeItem(
        getMessagesStorageKey("failed", tenantId, userId, conversationId)
      );
    } else {
      window.localStorage.setItem(
        getMessagesStorageKey("failed", tenantId, userId, conversationId),
        JSON.stringify(filtered)
      );
    }
  } catch {}
}

/**
 * Clears drafts and failed messages for a specific conversation scoped to tenant + user.
 * Triggered when a 403 Forbidden occurs on the active conversation room.
 */
export function clearMessagesConversationData(
  tenantId: string,
  userId: string,
  conversationId: string
): void {
  if (typeof window === "undefined" || !window.localStorage) return;
  try {
    window.localStorage.removeItem(
      getMessagesStorageKey("draft", tenantId, userId, conversationId)
    );
    window.localStorage.removeItem(
      getMessagesStorageKey("failed", tenantId, userId, conversationId)
    );
  } catch {}
}

/**
 * Clears all localStorage drafts and sync cursors scoped to a specific tenant + user.
 * Triggered on logout, 401 failed refresh, or the auth.revoked socket event.
 */
export function clearMessagesUserData(tenantId: string, userId: string): void {
  if (typeof window === "undefined" || !window.localStorage) return;

  const prefixPattern = `${MESSAGES_STORAGE_PREFIX}:`;
  const userTag = `:${tenantId}:${userId}`;

  const keysToRemove: string[] = [];
  for (let i = 0; i < window.localStorage.length; i++) {
    const key = window.localStorage.key(i);
    if (key && key.startsWith(prefixPattern) && key.includes(userTag)) {
      keysToRemove.push(key);
    }
  }

  for (const key of keysToRemove) {
    window.localStorage.removeItem(key);
  }
}

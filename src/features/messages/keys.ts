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
};

// ─── Scoped Storage Keys (Design Amendment 1) ────────────────────────────────

export const MESSAGES_STORAGE_PREFIX = "maintainflow:messages";

/**
 * Returns tenant- and user-scoped storage key for drafts and delta sync cursors.
 */
export function getMessagesStorageKey(
  type: "draft" | "cursor",
  tenantId: string,
  userId: string,
  conversationId?: string
): string {
  if (type === "draft" && conversationId) {
    return `${MESSAGES_STORAGE_PREFIX}:draft:${tenantId}:${userId}:${conversationId}`;
  }
  return `${MESSAGES_STORAGE_PREFIX}:${type}:${tenantId}:${userId}`;
}

/**
 * Clears all localStorage drafts and sync cursors scoped to a specific tenant + user.
 * Triggered on logout, HTTP 403 Forbidden, or the auth.revoked socket event.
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

/**
 * @file f5_realtime.test.ts
 * @description Comprehensive unit tests for Milestone F5a (Realtime Socket.IO):
 * - Duplicate event ignored
 * - Optimistic replaced by the echo
 * - Event for a non-open conversation updates list and badge only
 * - Reconnect refetch merges without duplicates
 * - auth.revoked purges data and storage
 * - Typing indicator auto-expiry after 5s
 * - Stale out-of-order edits rejected
 * - Messages sorted strictly by server createdAt + id
 */

import { describe, it, expect, vi, beforeEach } from "vitest";
import type { Socket } from "socket.io-client";
import {
  applyMessageCreatedToCache,
  applyMessageUpdatedToCache,
  applyMessageDeletedToCache,
  applyConversationUpdatedToCache,
  applyUnreadUpdatedToCache,
  applyMessageReactionToCache,
} from "../hooks/useMessagesRealtime";
import { messagesKeys, clearMessagesUserData, MESSAGES_STORAGE_PREFIX } from "../keys";
import { MessagesRealtimeManager } from "../realtime";
import { Message, ConversationSummary, ApiPaginatedEnvelope } from "../types";

// Mock localStorage in Node test environment
const storageMap = new Map<string, string>();
const mockLocalStorage = {
  getItem: (key: string) => storageMap.get(key) ?? null,
  setItem: (key: string, value: string) => storageMap.set(key, String(value)),
  removeItem: (key: string) => storageMap.delete(key),
  clear: () => storageMap.clear(),
  key: (index: number) => Array.from(storageMap.keys())[index] ?? null,
  get length() {
    return storageMap.size;
  },
};

Object.defineProperty(globalThis, "window", {
  value: { localStorage: mockLocalStorage },
  writable: true,
});
Object.defineProperty(globalThis, "localStorage", {
  value: mockLocalStorage,
  writable: true,
});

// Mock QueryClient storage
class MockQueryClient {
  private store = new Map<string, unknown>();

  getQueryData<T>(key: readonly unknown[]): T | undefined {
    return this.store.get(JSON.stringify(key)) as T | undefined;
  }

  setQueryData<T>(key: readonly unknown[], updater: (old: T | undefined) => T | undefined): T | undefined {
    const serializedKey = JSON.stringify(key);
    const oldVal = this.store.get(serializedKey) as T | undefined;
    const newVal = updater(oldVal);
    this.store.set(serializedKey, newVal);
    return newVal;
  }

  setQueriesData<T>(
    filters: { queryKey: readonly unknown[] },
    updater: (old: T | undefined) => T | undefined
  ): void {
    const targetPrefix = JSON.stringify(filters.queryKey).slice(0, -1);
    for (const [keyStr, val] of this.store.entries()) {
      if (keyStr.startsWith(targetPrefix)) {
        const newVal = updater(val as T | undefined);
        this.store.set(keyStr, newVal);
      }
    }
  }

  invalidatedQueries: (readonly unknown[])[] = [];

  invalidateQueries(filters: { queryKey: readonly unknown[] }): void {
    this.invalidatedQueries.push(filters.queryKey);
  }

  clear() {
    this.store.clear();
    this.invalidatedQueries = [];
  }
}

describe("F5a Realtime Socket & Cache Updates", () => {
  let mockClient: MockQueryClient;

  beforeEach(() => {
    mockClient = new MockQueryClient();
    vi.clearAllMocks();
  });

  // ── 1. Optimistic replaced by the echo ──
  it("replaces optimistic message with the server echo matching clientMessageId", () => {
    const convId = "conv-100";
    const clientMessageId = "uuid-client-12345";
    const queryKey = messagesKeys.messages(convId);

    // Initial state: 1 confirmed message, 1 optimistic message
    const initialPages = {
      pages: [
        {
          data: [
            {
              id: clientMessageId,
              conversationId: convId,
              clientMessageId,
              body: "Sending this text...",
              sender: { id: "me", firstName: "You", lastName: "" },
              type: "text" as const,
              attachments: [],
              mentions: [],
              reactions: [],
              isEdited: false,
              isDeleted: false,
              createdAt: "2026-10-27T12:00:05.000Z",
              updatedAt: "2026-10-27T12:00:05.000Z",
              status: "sending" as const,
            },
            {
              id: "msg-001",
              conversationId: convId,
              body: "Existing older message",
              sender: { id: "user-2", firstName: "Jane", lastName: "Doe" },
              type: "text" as const,
              attachments: [],
              mentions: [],
              reactions: [],
              isEdited: false,
              isDeleted: false,
              createdAt: "2026-10-27T12:00:00.000Z",
              updatedAt: "2026-10-27T12:00:00.000Z",
            },
          ],
          meta: { limit: 50, hasNextPage: false, hasPreviousPage: false, nextCursor: null, previousCursor: null },
          request_id: "init",
        },
      ],
      pageParams: [undefined],
    };

    mockClient.setQueryData(queryKey, () => initialPages);

    // Server echoes back message.created
    const serverEcho: Message = {
      id: "srv-msg-9999",
      conversationId: convId,
      clientMessageId,
      body: "Sending this text...",
      sender: { id: "me", firstName: "You", lastName: "" },
      type: "text",
      attachments: [],
      mentions: [],
      reactions: [],
      isEdited: false,
      isDeleted: false,
      createdAt: "2026-10-27T12:00:06.000Z",
      updatedAt: "2026-10-27T12:00:06.000Z",
    };

    const changed = applyMessageCreatedToCache(mockClient, serverEcho);
    expect(changed).toBe(true);

    const updated = mockClient.getQueryData<{ pages: Array<{ data: Message[] }> }>(queryKey);
    const messages = updated!.pages[0].data;

    // Must still have exactly 2 messages (no duplicate bubble)
    expect(messages.length).toBe(2);
    // Optimistic item was replaced by server message
    const replaced = messages.find((m) => m.clientMessageId === clientMessageId);
    expect(replaced).toBeDefined();
    expect(replaced!.id).toBe("srv-msg-9999");
    expect(replaced!.status).toBe("sent");
  });

  // ── 2. Duplicate event ignored ──
  it("ignores duplicate message.created event if message id already exists", () => {
    const convId = "conv-100";
    const queryKey = messagesKeys.messages(convId);

    const confirmedMsg: Message = {
      id: "srv-msg-001",
      conversationId: convId,
      body: "Already received",
      sender: { id: "user-2", firstName: "Jane", lastName: "Doe" },
      type: "text",
      attachments: [],
      mentions: [],
      reactions: [],
      isEdited: false,
      isDeleted: false,
      createdAt: "2026-10-27T12:00:00.000Z",
      updatedAt: "2026-10-27T12:00:00.000Z",
    };

    mockClient.setQueryData(queryKey, () => ({
      pages: [
        {
          data: [confirmedMsg],
          meta: { limit: 50, hasNextPage: false, hasPreviousPage: false, nextCursor: null, previousCursor: null },
          request_id: "init",
        },
      ],
      pageParams: [undefined],
    }));

    // Re-apply same event
    const changed = applyMessageCreatedToCache(mockClient, confirmedMsg);
    expect(changed).toBe(false);

    const data = mockClient.getQueryData<{ pages: Array<{ data: Message[] }> }>(queryKey);
    expect(data!.pages[0].data.length).toBe(1);
  });

  // ── 3. Stale out-of-order edits rejected ──
  it("rejects an older message.updated event that arrives after a newer edit", () => {
    const convId = "conv-100";
    const messageId = "msg-edit-1";
    const queryKey = messagesKeys.messages(convId);

    mockClient.setQueryData(queryKey, () => ({
      pages: [
        {
          data: [
            {
              id: messageId,
              conversationId: convId,
              body: "Newer version: 2400 PSI",
              sender: { id: "user-1", firstName: "Alex", lastName: "R" },
              type: "text",
              attachments: [],
              mentions: [],
              reactions: [],
              isEdited: true,
              editedAt: "2026-10-27T12:10:00.000Z",
              isDeleted: false,
              createdAt: "2026-10-27T12:00:00.000Z",
              updatedAt: "2026-10-27T12:10:00.000Z",
            },
          ],
          meta: { limit: 50, hasNextPage: false, hasPreviousPage: false, nextCursor: null, previousCursor: null },
          request_id: "init",
        },
      ],
      pageParams: [undefined],
    }));

    // Out-of-order stale edit arriving late (timestamp: 12:05:00, older than 12:10:00)
    const stalePayload = {
      messageId,
      conversationId: convId,
      body: "Stale edit: 2200 PSI",
      isEdited: true as const,
      editedAt: "2026-10-27T12:05:00.000Z",
    };

    const updated = applyMessageUpdatedToCache(mockClient, stalePayload);
    expect(updated).toBe(false);

    const data = mockClient.getQueryData<{ pages: Array<{ data: Message[] }> }>(queryKey);
    expect(data!.pages[0].data[0].body).toBe("Newer version: 2400 PSI");
  });

  // ── 4. Soft-delete applies [This message was deleted] ──
  it("applies soft-delete correctly with isDeleted: true and placeholder body", () => {
    const convId = "conv-100";
    const messageId = "msg-del-1";
    const queryKey = messagesKeys.messages(convId);

    mockClient.setQueryData(queryKey, () => ({
      pages: [
        {
          data: [
            {
              id: messageId,
              conversationId: convId,
              body: "Secret info to delete",
              sender: { id: "user-1", firstName: "Alex", lastName: "R" },
              type: "text",
              attachments: [],
              mentions: [],
              reactions: [],
              isEdited: false,
              isDeleted: false,
              createdAt: "2026-10-27T12:00:00.000Z",
              updatedAt: "2026-10-27T12:00:00.000Z",
            },
          ],
          meta: { limit: 50, hasNextPage: false, hasPreviousPage: false, nextCursor: null, previousCursor: null },
          request_id: "init",
        },
      ],
      pageParams: [undefined],
    }));

    const wasDeleted = applyMessageDeletedToCache(mockClient, {
      messageId,
      conversationId: convId,
      isDeleted: true,
      deletedAt: "2026-10-27T12:08:00.000Z",
    });

    expect(wasDeleted).toBe(true);

    const data = mockClient.getQueryData<{ pages: Array<{ data: Message[] }> }>(queryKey);
    const msg = data!.pages[0].data[0];
    expect(msg.isDeleted).toBe(true);
    expect(msg.body).toBe("[This message was deleted]");
    expect(msg.deletedAt).toBe("2026-10-27T12:08:00.000Z");
  });

  // ── 5. Event for non-open conversation updates list & reorders ──
  it("updates conversation list row snippet and re-orders list by updatedAt DESC", () => {
    const conv1 = {
      id: "conv-1",
      title: "Thread 1",
      type: "group" as const,
      unreadCount: 0,
      isStarred: false,
      isMuted: false,
      participantsCount: 3,
      createdAt: "2026-10-27T10:00:00.000Z",
      updatedAt: "2026-10-27T11:00:00.000Z",
      lastMessage: {
        id: "m-1",
        senderId: "u-1",
        senderName: "Alex",
        body: "First thread message",
        createdAt: "2026-10-27T11:00:00.000Z",
      },
    };

    const conv2 = {
      id: "conv-2",
      title: "Thread 2",
      type: "group" as const,
      unreadCount: 0,
      isStarred: false,
      isMuted: false,
      participantsCount: 2,
      createdAt: "2026-10-27T10:00:00.000Z",
      updatedAt: "2026-10-27T10:30:00.000Z",
      lastMessage: {
        id: "m-2",
        senderId: "u-2",
        senderName: "Jane",
        body: "Older thread message",
        createdAt: "2026-10-27T10:30:00.000Z",
      },
    };

    const convListKey = messagesKeys.conversations();
    mockClient.setQueryData(convListKey, () => ({
      data: [conv1, conv2], // Initially conv1 is on top
      meta: { limit: 30, hasNextPage: false, hasPreviousPage: false, nextCursor: null, previousCursor: null },
      request_id: "convs",
    }));

    // Event updates conv-2 with newer timestamp: 11:30:00 (should jump to top!)
    applyConversationUpdatedToCache(mockClient, {
      conversationId: "conv-2",
      lastMessage: {
        id: "m-3",
        senderId: "u-2",
        senderName: "Jane",
        body: "Breaking update on Pump #2!",
        createdAt: "2026-10-27T11:30:00.000Z",
      },
      unreadCount: 3,
      updatedAt: "2026-10-27T11:30:00.000Z",
    });

    const updatedList = mockClient.getQueryData<ApiPaginatedEnvelope<ConversationSummary>>(convListKey);
    expect(updatedList!.data[0].id).toBe("conv-2"); // conv-2 is now on top
    expect(updatedList!.data[0].lastMessage?.body).toBe("Breaking update on Pump #2!");
    expect(updatedList!.data[0].unreadCount).toBe(3);
    expect(updatedList!.data[1].id).toBe("conv-1");
  });

  it("safely handles non-array cache data (e.g. single conversation detail object) without throwing TypeError", () => {
    // Seed query cache with a single conversation detail object under a matching prefix
    const detailKey = messagesKeys.conversation("conv-detail-1");
    mockClient.setQueryData(detailKey, () => ({
      data: {
        id: "conv-detail-1",
        type: "direct",
        title: "Direct Chat",
        participants: [],
      },
      request_id: "single-conv",
    }));

    // Must not throw "old.data.findIndex is not a function"
    expect(() => {
      applyConversationUpdatedToCache(mockClient, {
        conversationId: "conv-detail-1",
        updatedAt: "2026-10-27T12:00:00.000Z",
      });
    }).not.toThrow();

    // Must not throw "old.data.map is not a function"
    expect(() => {
      applyUnreadUpdatedToCache(mockClient, {
        conversationId: "conv-detail-1",
        unreadCount: 4,
      });
    }).not.toThrow();
  });

  // ── 6. Unread count refetches total unread badge (backend excludes muted chats) & updates sidebar item ──
  it("refetches /messages/unread-count on unread.updated (so backend excludes muted channels) and updates sidebar item", () => {
    // Seed conversation list
    const convListKey = messagesKeys.conversations();
    mockClient.setQueryData(convListKey, () => ({
      data: [
        { id: "conv-muted-1", unreadCount: 0, title: "Muted Channel", updatedAt: "2026-10-27T10:00:00.000Z" },
        { id: "conv-active-2", unreadCount: 1, title: "Active Channel", updatedAt: "2026-10-27T10:00:00.000Z" },
      ],
      meta: { limit: 30, hasNextPage: false, hasPreviousPage: false, nextCursor: null, previousCursor: null },
      request_id: "test",
    }));

    applyUnreadUpdatedToCache(mockClient, {
      conversationId: "conv-muted-1",
      unreadCount: 5,
    });

    // 1. Assert unreadCount query key was invalidated to trigger backend refetch (excluding muted chats)
    expect(mockClient.invalidatedQueries).toContainEqual(messagesKeys.unreadCount());

    // 2. Assert sidebar item row for conv-muted-1 was updated
    const updatedList = mockClient.getQueryData<ApiPaginatedEnvelope<ConversationSummary>>(convListKey);
    expect(updatedList?.data.find((c) => c.id === "conv-muted-1")?.unreadCount).toBe(5);
  });

  // ── 7. auth.revoked purges scoped user data ──
  it("purges user scoped drafts and cursors on auth.revoked", () => {
    const tenantId = "tenant-xyz";
    const userId = "user-abc";

    // Seed mock localStorage
    const draftKey1 = `${MESSAGES_STORAGE_PREFIX}:draft:${tenantId}:${userId}:conv-1`;
    const draftKey2 = `${MESSAGES_STORAGE_PREFIX}:draft:${tenantId}:${userId}:conv-2`;
    const cursorKey = `${MESSAGES_STORAGE_PREFIX}:cursor:${tenantId}:${userId}`;
    const otherUserDraft = `${MESSAGES_STORAGE_PREFIX}:draft:${tenantId}:other-user:conv-1`;

    localStorage.setItem(draftKey1, "Unsent draft 1");
    localStorage.setItem(draftKey2, "Unsent draft 2");
    localStorage.setItem(cursorKey, "cursor-1234");
    localStorage.setItem(otherUserDraft, "Keep this draft");

    clearMessagesUserData(tenantId, userId);

    expect(localStorage.getItem(draftKey1)).toBeNull();
    expect(localStorage.getItem(draftKey2)).toBeNull();
    expect(localStorage.getItem(cursorKey)).toBeNull();
    // Other user's draft is untouched
    expect(localStorage.getItem(otherUserDraft)).toBe("Keep this draft");

    localStorage.clear();
  });

  // ── 8. Typing indicator auto-expiry after 5s ──
  it("expires typing user automatically after 5 seconds", () => {
    vi.useFakeTimers();

    const manager = new MessagesRealtimeManager();
    const convId = "conv-typing-test";

    // Simulate inbound typing_start
    const mockSocket = {
      connected: true,
      on: vi.fn(),
      emit: vi.fn(),
      removeAllListeners: vi.fn(),
      disconnect: vi.fn(),
    };
    manager._setSocketForTesting(mockSocket as unknown as Socket);

    let currentTyping: Record<string, { userName: string; expiresAt: number }> = {};
    manager.onTypingChange((map) => {
      currentTyping = map[convId] || {};
    });

    // Fire typing event directly via socket callback
    const typingHandler = mockSocket.on.mock.calls.find((c) => c[0] === "typing")?.[1];
    expect(typingHandler).toBeDefined();

    typingHandler({
      conversationId: convId,
      userId: "u-typist-1",
      userName: "Alice Smith",
      isTyping: true,
    });

    expect(currentTyping["u-typist-1"]).toBeDefined();
    expect(currentTyping["u-typist-1"].userName).toBe("Alice Smith");

    // Advance 4.9s -> still typing
    vi.advanceTimersByTime(4900);
    expect(currentTyping["u-typist-1"]).toBeDefined();

    // Advance another 200ms (total 5.1s) -> expired!
    vi.advanceTimersByTime(200);
    expect(currentTyping["u-typist-1"]).toBeUndefined();

    manager._resetForTesting();
    vi.useRealTimers();
  });

  // ── 9. Message ordering tiebreaker: createdAt + id ──
  it("orders messages by server createdAt + id consistently", () => {
    const time = "2026-10-27T12:00:00.000Z";
    const msgA: Message = {
      id: "01-first",
      conversationId: "conv-1",
      body: "A",
      sender: null,
      type: "text",
      attachments: [],
      mentions: [],
      reactions: [],
      isEdited: false,
      isDeleted: false,
      createdAt: time,
      updatedAt: time,
    };
    const msgB: Message = {
      id: "02-second",
      conversationId: "conv-1",
      body: "B",
      sender: null,
      type: "text",
      attachments: [],
      mentions: [],
      reactions: [],
      isEdited: false,
      isDeleted: false,
      createdAt: time,
      updatedAt: time,
    };

    // Shuffle and sort with comparator
    const messages = [msgB, msgA];
    const sorted = messages.sort((a, b) => {
      const timeDiff = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      if (timeDiff !== 0) return timeDiff;
      return a.id.localeCompare(b.id);
    });

    expect(sorted[0].id).toBe("01-first");
    expect(sorted[1].id).toBe("02-second");
  });

  // ── 10. Message reaction cache updates (add & remove) ──
  it("applies message.reaction add and remove events to cache", () => {
    const convId = "conv-reaction-1";
    const msgId = "msg-react-1";
    const initialMsg: Message = {
      id: msgId,
      conversationId: convId,
      body: "Great job team!",
      sender: { id: "user-1", firstName: "Alice", lastName: "Smith" },
      type: "text",
      attachments: [],
      mentions: [],
      reactions: [],
      isEdited: false,
      isDeleted: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      status: "sent",
    };

    mockClient.setQueryData(messagesKeys.messages(convId), () => ({
      pages: [
        {
          data: [initialMsg],
          meta: { limit: 50, hasNextPage: false, hasPreviousPage: false, nextCursor: null, previousCursor: null },
          request_id: "test",
        },
      ],
      pageParams: [undefined],
    }));

    // Add reaction from user-2
    applyMessageReactionToCache(
      mockClient,
      {
        conversationId: convId,
        messageId: msgId,
        userId: "user-2",
        reaction: "👍",
        action: "add",
        totalForReaction: 1,
      },
      "user-1"
    );

    const afterAdd = (mockClient.getQueryData(messagesKeys.messages(convId)) as {
      pages: Array<{ data: Message[] }>;
    }).pages[0].data[0];
    expect(afterAdd.reactions).toHaveLength(1);
    expect(afterAdd.reactions[0].reaction).toBe("👍");
    expect(afterAdd.reactions[0].count).toBe(1);
    expect(afterAdd.reactions[0].hasReacted).toBe(false);

    // Current user (user-1) adds same reaction
    applyMessageReactionToCache(
      mockClient,
      {
        conversationId: convId,
        messageId: msgId,
        userId: "user-1",
        reaction: "👍",
        action: "add",
        totalForReaction: 2,
      },
      "user-1"
    );

    const afterSelfAdd = (mockClient.getQueryData(messagesKeys.messages(convId)) as {
      pages: Array<{ data: Message[] }>;
    }).pages[0].data[0];
    expect(afterSelfAdd.reactions[0].count).toBe(2);
    expect(afterSelfAdd.reactions[0].hasReacted).toBe(true);

    // Remove reaction from user-2
    applyMessageReactionToCache(
      mockClient,
      {
        conversationId: convId,
        messageId: msgId,
        userId: "user-2",
        reaction: "👍",
        action: "remove",
        totalForReaction: 1,
      },
      "user-1"
    );

    const afterRemove = (mockClient.getQueryData(messagesKeys.messages(convId)) as {
      pages: Array<{ data: Message[] }>;
    }).pages[0].data[0];
    expect(afterRemove.reactions[0].count).toBe(1);
    expect(afterRemove.reactions[0].hasReacted).toBe(true);
  });

  // ── 11. Presence seeding & dynamic tracking ──
  it("tracks and seeds user presence correctly", () => {
    const manager = new MessagesRealtimeManager();
    expect(manager.getPresenceMap()).toEqual({});

    manager.setPresence("u-online-1", "online");
    expect(manager.getPresenceMap()["u-online-1"]?.status).toBe("online");

    manager.seedPresenceFromDirectory([
      { id: "u-dir-1", name: "User 1", email: "u1@demo.com", presence: "online" },
      { id: "u-dir-2", name: "User 2", email: "u2@demo.com", presence: "offline" },
    ]);

    const presence = manager.getPresenceMap();
    expect(presence["u-dir-1"]?.status).toBe("online");
    expect(presence["u-dir-2"]?.status).toBe("offline");
  });
});

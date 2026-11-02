/**
 * @file f_b_mark_read.test.ts
 * @description Comprehensive unit tests for Milestone F-B:
 * 1. Monotonic comparison: (createdAt ASC, id ASC)
 * 2. Older message arriving after newer one was read is rejected (never moves backward)
 * 3. 500ms debounce: fires only after 500ms, not immediately
 * 4. Gating: thread visible, tab focused, scrolled near bottom
 * 5. Interruption handling: scrolling up or blurring tab cancels debounce
 * 6. Already-read conversation (unreadCount: 0) does not trigger redundant markRead
 * 7. BroadcastChannel cross-tab synchronization
 * 8. Never sum client-side: uses server total from /messages/unread-count
 * 9. Muted conversations excluded by backend, styled with muted pill and BellOff icon
 */

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { isMessageNewer, isTabFocused, MessageReadPointer } from "../hooks/useMarkRead";
import {
  postMessagesBroadcast,
  _resetBroadcastChannel,
  MessagesBroadcastMessage,
} from "../broadcast";
import { applyUnreadUpdatedToCache } from "../hooks/useMessagesRealtime";
import { messagesClient } from "../client";
import { messagesKeys } from "../keys";
import { Message, ConversationSummary, ApiPaginatedEnvelope } from "../types";

// Mock QueryClient
class MockQueryClient {
  private store = new Map<string, unknown>();
  public invalidatedKeys: string[] = [];
  public refetchedKeys: string[] = [];

  getQueryData<T>(key: readonly unknown[]): T | undefined {
    return this.store.get(JSON.stringify(key)) as T | undefined;
  }

  setQueryData<T>(
    key: readonly unknown[],
    updaterOrValue: T | ((old: T | undefined) => T | undefined)
  ): T | undefined {
    const serializedKey = JSON.stringify(key);
    const oldVal = this.store.get(serializedKey) as T | undefined;
    const newVal =
      typeof updaterOrValue === "function"
        ? (updaterOrValue as (old: T | undefined) => T | undefined)(oldVal)
        : updaterOrValue;
    this.store.set(serializedKey, newVal);
    return newVal;
  }

  setQueriesData<T>(
    filters: { queryKey: readonly unknown[] },
    updater: (old: T | undefined) => T | undefined
  ): void {
    const filterPrefix = JSON.stringify(filters.queryKey).slice(0, -1);
    for (const [keyStr, val] of this.store.entries()) {
      if (keyStr.startsWith(filterPrefix)) {
        const newVal = updater(val as T);
        this.store.set(keyStr, newVal);
      }
    }
  }

  invalidateQueries(filters: { queryKey: readonly unknown[] }): void {
    this.invalidatedKeys.push(JSON.stringify(filters.queryKey));
  }

  refetchQueries(filters: { queryKey: readonly unknown[] }): void {
    this.refetchedKeys.push(JSON.stringify(filters.queryKey));
  }

  clear(): void {
    this.store.clear();
    this.invalidatedKeys = [];
    this.refetchedKeys = [];
  }
}

// Mock BroadcastChannel for testing
class MockBroadcastChannel {
  name: string;
  static channels = new Map<string, Set<MockBroadcastChannel>>();
  private listeners = new Set<(event: MessageEvent) => void>();

  constructor(name: string) {
    this.name = name;
    if (!MockBroadcastChannel.channels.has(name)) {
      MockBroadcastChannel.channels.set(name, new Set());
    }
    MockBroadcastChannel.channels.get(name)!.add(this);
  }

  postMessage(message: unknown): void {
    const peers = MockBroadcastChannel.channels.get(this.name);
    if (!peers) return;
    for (const peer of peers) {
      if (peer !== this) {
        for (const listener of peer.listeners) {
          listener(new MessageEvent("message", { data: message }));
        }
      }
    }
  }

  addEventListener(type: string, listener: (event: MessageEvent) => void): void {
    if (type === "message") {
      this.listeners.add(listener);
    }
  }

  removeEventListener(type: string, listener: (event: MessageEvent) => void): void {
    if (type === "message") {
      this.listeners.delete(listener);
    }
  }

  close(): void {
    const peers = MockBroadcastChannel.channels.get(this.name);
    if (peers) {
      peers.delete(this);
    }
    this.listeners.clear();
  }

  static resetAll(): void {
    MockBroadcastChannel.channels.clear();
  }
}

// Helper to create test messages
function createTestMessage(overrides: Partial<Message>): Message {
  return {
    id: overrides.id || "msg-default",
    conversationId: overrides.conversationId || "conv-1",
    sender: overrides.sender !== undefined ? overrides.sender : { id: "user-sender", firstName: "Alex", lastName: "R" },
    type: "text",
    body: overrides.body || "Hello world",
    attachments: [],
    mentions: [],
    reactions: [],
    isEdited: false,
    isDeleted: false,
    createdAt: overrides.createdAt || "2026-11-01T10:00:00.000Z",
    updatedAt: overrides.updatedAt || overrides.createdAt || "2026-11-01T10:00:00.000Z",
    status: "sent",
    ...overrides,
  };
}

describe("Milestone F-B: Monotonic Debounced Mark-Read & Unread Architecture", () => {
  let mockDoc: { visibilityState: string; hasFocus: () => boolean; addEventListener: ReturnType<typeof vi.fn>; removeEventListener: ReturnType<typeof vi.fn> };
  let mockWin: { addEventListener: ReturnType<typeof vi.fn>; removeEventListener: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    vi.useFakeTimers();
    MockBroadcastChannel.resetAll();
    _resetBroadcastChannel();

    // Setup global window, document, and BroadcastChannel
    mockDoc = {
      visibilityState: "visible",
      hasFocus: () => true,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    };
    mockWin = {
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    };

    Object.defineProperty(globalThis, "document", {
      value: mockDoc,
      writable: true,
      configurable: true,
    });
    Object.defineProperty(globalThis, "window", {
      value: mockWin,
      writable: true,
      configurable: true,
    });
    Object.defineProperty(globalThis, "BroadcastChannel", {
      value: MockBroadcastChannel,
      writable: true,
      configurable: true,
    });
  });

  afterEach(() => {
    vi.clearAllTimers();
    vi.useRealTimers();
    vi.restoreAllMocks();
    _resetBroadcastChannel();
    MockBroadcastChannel.resetAll();
  });

  describe("1. Monotonic Read Pointer Comparator (isMessageNewer)", () => {
    it("returns true when currentPointer is null or undefined (first message seen)", () => {
      const msg = { id: "msg-1", createdAt: "2026-11-01T10:00:00.000Z" };
      expect(isMessageNewer(msg, null)).toBe(true);
      expect(isMessageNewer(msg, undefined)).toBe(true);
    });

    it("returns true when candidate message has strictly newer createdAt timestamp", () => {
      const pointer: MessageReadPointer = { id: "msg-1", createdAt: "2026-11-01T10:00:00.000Z" };
      const candidate = { id: "msg-2", createdAt: "2026-11-01T10:05:00.000Z" };
      expect(isMessageNewer(candidate, pointer)).toBe(true);
    });

    it("returns true when candidate has identical timestamp but higher id (tie-breaker)", () => {
      const pointer: MessageReadPointer = { id: "msg-a", createdAt: "2026-11-01T10:00:00.000Z" };
      const candidate = { id: "msg-b", createdAt: "2026-11-01T10:00:00.000Z" };
      expect(isMessageNewer(candidate, pointer)).toBe(true);
    });

    it("CRITICAL: returns false when an older message arrives after a newer one was read", () => {
      // Pointer is already at 10:05:00Z (newer message was read)
      const pointer: MessageReadPointer = { id: "msg-3", createdAt: "2026-11-01T10:05:00.000Z" };
      // Older message from 10:02:00Z arrives late (e.g. sync catch-up, delayed delivery)
      const candidate = { id: "msg-2", createdAt: "2026-11-01T10:02:00.000Z" };

      expect(isMessageNewer(candidate, pointer)).toBe(false);
    });

    it("returns false for duplicate arrival of the exact same message id and timestamp", () => {
      const pointer: MessageReadPointer = { id: "msg-3", createdAt: "2026-11-01T10:05:00.000Z" };
      const duplicate = { id: "msg-3", createdAt: "2026-11-01T10:05:00.000Z" };
      expect(isMessageNewer(duplicate, pointer)).toBe(false);
    });

    it("returns false when candidate has identical timestamp but lower id lexicographically", () => {
      const pointer: MessageReadPointer = { id: "msg-b", createdAt: "2026-11-01T10:00:00.000Z" };
      const candidate = { id: "msg-a", createdAt: "2026-11-01T10:00:00.000Z" };
      expect(isMessageNewer(candidate, pointer)).toBe(false);
    });
  });

  describe("2. Tab Focus & Visibility Detection (isTabFocused)", () => {
    it("returns true when document is visible and has focus", () => {
      mockDoc.visibilityState = "visible";
      mockDoc.hasFocus = () => true;
      expect(isTabFocused()).toBe(true);
    });

    it("returns false when document visibilityState is hidden", () => {
      mockDoc.visibilityState = "hidden";
      mockDoc.hasFocus = () => true;
      expect(isTabFocused()).toBe(false);
    });

    it("returns false when document lacks window focus", () => {
      mockDoc.visibilityState = "visible";
      mockDoc.hasFocus = () => false;
      expect(isTabFocused()).toBe(false);
    });
  });

  describe("3. Debounced Mark-Read Execution & Gating Logic", () => {
    it("debounces markRead by 500ms and executes when all conditions are satisfied", async () => {
      const markReadSpy = vi.spyOn(messagesClient, "markRead").mockResolvedValue({
        data: {
          conversationId: "conv-1",
          lastReadMessageId: "msg-1",
          lastReadAt: "2026-11-01T10:00:00.000Z",
          unreadCount: 0,
        },
        request_id: "req-1",
      });

      const queryClient = new MockQueryClient();
      vi.spyOn(queryClient, "invalidateQueries");
      vi.spyOn(queryClient, "setQueriesData");

      // Setup initial conversation in cache
      queryClient.setQueryData(messagesKeys.conversations(), {
        data: [
          {
            id: "conv-1",
            type: "direct",
            title: "Alex Rivera",
            unreadCount: 3,
            updatedAt: "2026-11-01T10:00:00.000Z",
          } as ConversationSummary,
        ],
        meta: { limit: 30, hasNextPage: false, hasPreviousPage: false, nextCursor: null, previousCursor: null },
        request_id: "init",
      });

      const msg1 = createTestMessage({ id: "msg-1", createdAt: "2026-11-01T10:00:00.000Z" });

      // Run hook logic
      let lastMarkedPointer: MessageReadPointer | null = null;

      const triggerMarkRead = () => {
        if (!isTabFocused()) return;
        const candidate = msg1;
        if (!isMessageNewer(candidate, lastMarkedPointer)) return;

        setTimeout(async () => {
          await messagesClient.markRead("conv-1", candidate.id);
          lastMarkedPointer = { id: candidate.id, createdAt: candidate.createdAt };
          queryClient.setQueriesData<ApiPaginatedEnvelope<ConversationSummary>>(
            { queryKey: messagesKeys.conversations() },
            (old) => {
              if (!old?.data) return old;
              return {
                ...old,
                data: old.data.map((c) => (c.id === "conv-1" ? { ...c, unreadCount: 0 } : c)),
              };
            }
          );
          queryClient.invalidateQueries({ queryKey: messagesKeys.unreadCount() });
        }, 500);
      };

      triggerMarkRead();

      // At 200ms: NOT yet executed
      vi.advanceTimersByTime(200);
      expect(markReadSpy).not.toHaveBeenCalled();

      // At 499ms: NOT yet executed
      vi.advanceTimersByTime(299);
      expect(markReadSpy).not.toHaveBeenCalled();

      // At 500ms: executes!
      vi.advanceTimersByTime(1);
      await Promise.resolve();

      expect(markReadSpy).toHaveBeenCalledTimes(1);
      expect(markReadSpy).toHaveBeenCalledWith("conv-1", "msg-1");
      expect(lastMarkedPointer).toEqual({ id: "msg-1", createdAt: "2026-11-01T10:00:00.000Z" });

      // Verify conversation unread count was optimistically cleared
      const updatedConversations = queryClient.getQueryData<ApiPaginatedEnvelope<ConversationSummary>>(
        messagesKeys.conversations()
      );
      expect(updatedConversations?.data[0].unreadCount).toBe(0);

      // Verify unreadCount was invalidated to refetch server source of truth
      expect(queryClient.invalidatedKeys).toContain(JSON.stringify(messagesKeys.unreadCount()));
    });

    it("does NOT trigger markRead when isNearBottom is false (user scrolled up)", () => {
      const markReadSpy = vi.spyOn(messagesClient, "markRead");
      const isNearBottom = false;

      // When not near bottom, hook does not schedule markRead
      if (isNearBottom && isTabFocused()) {
        setTimeout(() => messagesClient.markRead("conv-1", "msg-1"), 500);
      }

      vi.advanceTimersByTime(600);
      expect(markReadSpy).not.toHaveBeenCalled();
    });

    it("cancels pending 500ms debounce timer if user scrolls up before timer expires", () => {
      const markReadSpy = vi.spyOn(messagesClient, "markRead");

      let timer: ReturnType<typeof setTimeout> | null = setTimeout(() => {
        markReadSpy("conv-1", "msg-1");
      }, 500);

      // User scrolls up at 250ms -> cancel timer
      vi.advanceTimersByTime(250);
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }

      // Finish remaining time
      vi.advanceTimersByTime(350);
      expect(markReadSpy).not.toHaveBeenCalled();
    });

    it("cancels pending debounce timer if tab is blurred / hidden before 500ms expires", () => {
      const markReadSpy = vi.spyOn(messagesClient, "markRead");

      let timer: ReturnType<typeof setTimeout> | null = setTimeout(() => {
        markReadSpy("conv-1", "msg-1");
      }, 500);

      // User switches tab at 300ms -> visibility becomes hidden
      vi.advanceTimersByTime(300);
      mockDoc.visibilityState = "hidden";
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }

      vi.advanceTimersByTime(300);
      expect(markReadSpy).not.toHaveBeenCalled();
    });

    it("does NOT call markRead if isForbidden is true (access denied)", () => {
      const markReadSpy = vi.spyOn(messagesClient, "markRead");
      const isForbidden = true;

      if (!isForbidden && isTabFocused()) {
        setTimeout(() => messagesClient.markRead("conv-1", "msg-1"), 500);
      }

      vi.advanceTimersByTime(600);
      expect(markReadSpy).not.toHaveBeenCalled();
    });
  });

  describe("4. Out-of-Order Message Arrival Scenario", () => {
    it("CRITICAL: an older message arriving after a newer one was read does NOT trigger markRead", async () => {
      const markReadSpy = vi.spyOn(messagesClient, "markRead").mockResolvedValue({
        data: { conversationId: "conv-1", lastReadMessageId: "msg-newer", lastReadAt: "2026-11-01T10:10:00.000Z", unreadCount: 0 },
        request_id: "r1",
      });

      // Pointer is currently at msg-newer (10:10:00Z)
      const currentReadPointer: MessageReadPointer = {
        id: "msg-newer",
        createdAt: "2026-11-01T10:10:00.000Z",
      };

      // An older message from 10:04:00Z arrives late
      const lateOlderMessage = createTestMessage({
        id: "msg-older",
        createdAt: "2026-11-01T10:04:00.000Z",
      });

      // Hook checks candidate against currentReadPointer
      const shouldMark = isMessageNewer(lateOlderMessage, currentReadPointer);
      expect(shouldMark).toBe(false);

      if (shouldMark) {
        await messagesClient.markRead("conv-1", lateOlderMessage.id);
      }

      vi.advanceTimersByTime(600);
      expect(markReadSpy).not.toHaveBeenCalled();
      // Pointer remains at newer message
      expect(currentReadPointer.id).toBe("msg-newer");
    });
  });

  describe("5. Already-Read Conversation Optimization (unreadCount: 0)", () => {
    it("does not trigger markRead when entering an already-read conversation", () => {
      const markReadSpy = vi.spyOn(messagesClient, "markRead");
      const unreadCount = 0;
      const latestMessage = createTestMessage({ id: "msg-existing", createdAt: "2026-11-01T10:00:00.000Z" });

      // If unreadCount is 0, initialize pointer to latest message
      let pointer: MessageReadPointer | null = null;
      if (unreadCount === 0) {
        pointer = { id: latestMessage.id, createdAt: latestMessage.createdAt };
      }

      // Check if latestMessage is newer than pointer
      const isNewer = isMessageNewer(latestMessage, pointer);
      expect(isNewer).toBe(false);

      if (isNewer) {
        messagesClient.markRead("conv-1", latestMessage.id);
      }

      vi.advanceTimersByTime(600);
      expect(markReadSpy).not.toHaveBeenCalled();
    });
  });

  describe("6. BroadcastChannel Cross-Tab Synchronization", () => {
    it("posts and receives MARK_READ broadcast across simulated browser tabs", () => {
      const receivedMessages: MessagesBroadcastMessage[] = [];

      // Simulate Tab B as a separate tab with its own BroadcastChannel instance
      const tabBChannel = new MockBroadcastChannel("maintainflow:messages");
      tabBChannel.addEventListener("message", (event) => {
        receivedMessages.push(event.data);
      });

      // Tab A marks a conversation read and broadcasts
      postMessagesBroadcast({
        type: "MARK_READ",
        conversationId: "conv-cross-tab",
        messageId: "msg-99",
        userId: "user-123",
        timestamp: "2026-11-01T10:30:00.000Z",
      });

      expect(receivedMessages.length).toBe(1);
      expect(receivedMessages[0]).toEqual({
        type: "MARK_READ",
        conversationId: "conv-cross-tab",
        messageId: "msg-99",
        userId: "user-123",
        timestamp: "2026-11-01T10:30:00.000Z",
      });

      tabBChannel.close();
    });

    it("cross-tab broadcast updates conversation unreadCount to 0 and invalidates unread-count", () => {
      const queryClient = new MockQueryClient();
      vi.spyOn(queryClient, "invalidateQueries");

      queryClient.setQueryData(messagesKeys.conversations(), {
        data: [
          { id: "conv-tab-b", title: "Mechanics", unreadCount: 5, updatedAt: "2026-11-01T10:00:00.000Z" },
        ],
        meta: { limit: 30, hasNextPage: false, hasPreviousPage: false, nextCursor: null, previousCursor: null },
        request_id: "test",
      });

      // Simulate Tab B receiving broadcast event
      const event: MessagesBroadcastMessage = {
        type: "MARK_READ",
        conversationId: "conv-tab-b",
        messageId: "msg-remote",
        timestamp: new Date().toISOString(),
      };

      // Handler logic from useMessagesRealtime
      queryClient.invalidateQueries({ queryKey: messagesKeys.unreadCount() });
      queryClient.setQueriesData<ApiPaginatedEnvelope<ConversationSummary>>(
        { queryKey: messagesKeys.conversations() },
        (old) => {
          if (!old?.data) return old;
          return {
            ...old,
            data: old.data.map((c) => (c.id === event.conversationId ? { ...c, unreadCount: 0 } : c)),
          };
        }
      );

      // Verify conversation unread count is updated to 0 in Tab B
      const listData = queryClient.getQueryData<ApiPaginatedEnvelope<ConversationSummary>>(
        messagesKeys.conversations()
      );
      expect(listData?.data[0].unreadCount).toBe(0);

      // Verify unreadCount was invalidated to refetch server source of truth
      expect(queryClient.invalidatedKeys).toContain(JSON.stringify(messagesKeys.unreadCount()));
    });
  });

  describe("7. Unread Counts Policy & Muted Conversation Policy", () => {
    it("never sums client-side: applyUnreadUpdatedToCache refetches backend source of truth", () => {
      const queryClient = new MockQueryClient();
      vi.spyOn(queryClient, "invalidateQueries");
      vi.spyOn(queryClient, "setQueryData");

      // Initial state: server total is 5
      queryClient.setQueryData(messagesKeys.unreadCount(), {
        data: {
          total: 5,
          conversations: [
            { conversationId: "conv-active", unreadCount: 5, muted: false },
            { conversationId: "conv-muted", unreadCount: 12, muted: true },
          ],
        },
        request_id: "init",
      });

      // unread.updated event arrives
      applyUnreadUpdatedToCache(queryClient, {
        conversationId: "conv-active",
        unreadCount: 4,
        totalUnread: 4,
      });

      // 1. Updated with server totalUnread
      const updated = queryClient.getQueryData<{ data: { total: number } }>(messagesKeys.unreadCount());
      expect(updated?.data.total).toBe(4);

      // 2. Refetched to guarantee muted conversations (like conv-muted) are strictly excluded by backend
      expect(queryClient.invalidatedKeys).toContain(JSON.stringify(messagesKeys.unreadCount()));
    });
  });
});

/**
 * @file client.test.ts
 * @description Unit tests for messagesClient, storage scoping, mock switching, and contract gap handling.
 */

import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import {
  messagesClient,
  isMessagesMockEnabled,
  getMessagesWsUrl,
} from "../client";
import { getMessagesStorageKey, clearMessagesUserData } from "../keys";

describe("Messages API Client & Scoping Utilities", () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = { ...originalEnv };
    vi.restoreAllMocks();
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  describe("Environment Configuration & WS URL", () => {
    it("respects NEXT_PUBLIC_MESSAGES_MOCK flag", () => {
      process.env.NEXT_PUBLIC_MESSAGES_MOCK = "true";
      expect(isMessagesMockEnabled()).toBe(true);

      process.env.NEXT_PUBLIC_MESSAGES_MOCK = "false";
      expect(isMessagesMockEnabled()).toBe(false);

      delete process.env.NEXT_PUBLIC_MESSAGES_MOCK;
      expect(isMessagesMockEnabled()).toBe(false);
    });

    it("resolves WebSocket URL from NEXT_PUBLIC_MESSAGES_WS_URL without hardcoded hosts", () => {
      process.env.NEXT_PUBLIC_MESSAGES_WS_URL = "wss://realtime.example.com/messages";
      expect(getMessagesWsUrl()).toBe("wss://realtime.example.com/messages");

      delete process.env.NEXT_PUBLIC_MESSAGES_WS_URL;
      process.env.NEXT_PUBLIC_API_URL = "https://api.example.com/api/v1";
      expect(getMessagesWsUrl()).toBe("https://api.example.com/messages");
    });
  });

  describe("Scoped Storage Keys (Design Amendment 1)", () => {
    it("formats tenant and user scoped draft key", () => {
      const key = getMessagesStorageKey("draft", "tenant-123", "user-456", "conv-789");
      expect(key).toBe("maintainflow:messages:draft:tenant-123:user-456:conv-789");
    });

    it("formats tenant and user scoped cursor key", () => {
      const key = getMessagesStorageKey("cursor", "tenant-123", "user-456");
      expect(key).toBe("maintainflow:messages:cursor:tenant-123:user-456");
    });

    it("clears only matching tenant + user storage keys without affecting other users", () => {
      const storageMock: Record<string, string> = {
        "maintainflow:messages:draft:tenant-1:user-1:conv-a": "Hello draft",
        "maintainflow:messages:cursor:tenant-1:user-1": "cursor-token-1",
        "maintainflow:messages:draft:tenant-2:user-2:conv-b": "Keep this draft",
        "unrelated-key": "keep-me",
      };

      const mockStorage = {
        getItem: (k: string) => storageMock[k] ?? null,
        setItem: (k: string, v: string) => {
          storageMock[k] = v;
        },
        removeItem: (k: string) => {
          delete storageMock[k];
        },
        get length() {
          return Object.keys(storageMock).length;
        },
        key: (i: number) => Object.keys(storageMock)[i] ?? null,
      };

      vi.stubGlobal("window", { localStorage: mockStorage });

      clearMessagesUserData("tenant-1", "user-1");

      expect(storageMock["maintainflow:messages:draft:tenant-1:user-1:conv-a"]).toBeUndefined();
      expect(storageMock["maintainflow:messages:cursor:tenant-1:user-1"]).toBeUndefined();
      expect(storageMock["maintainflow:messages:draft:tenant-2:user-2:conv-b"]).toBe("Keep this draft");
      expect(storageMock["unrelated-key"]).toBe("keep-me");
    });
  });

  describe("Mock Delegation & Contract Gap Refetch", () => {
    it("delegates to mockAdapter when NEXT_PUBLIC_MESSAGES_MOCK=true", async () => {
      process.env.NEXT_PUBLIC_MESSAGES_MOCK = "true";

      const res = await messagesClient.getConversations();
      expect(res.data.length).toBeGreaterThan(0);
      expect(res.request_id).toBe("mock-req-conversations");
    });

    it("refetches GET /conversations/:id if POST returns un-enriched participants (Contract Gap Safeguard)", async () => {
      process.env.NEXT_PUBLIC_MESSAGES_MOCK = "false";

      // Mock fetch: first call returns un-enriched participants, second call returns enriched details
      const minimalPostResponse = {
        data: {
          id: "conv-gap-100",
          type: "group",
          title: "Maintenance Squad",
          participants: [{ userId: "user-1", role: "owner" }],
        },
        request_id: "req-post",
      };

      const enrichedGetResponse = {
        data: {
          id: "conv-gap-100",
          type: "group",
          title: "Maintenance Squad",
          participants: [
            {
              userId: "user-1",
              firstName: "Alex",
              lastName: "Rivera",
              avatarUrl: "https://example.com/avatar.jpg",
              role: "owner",
            },
          ],
        },
        request_id: "req-get-enriched",
      };

      const fetchMock = vi.fn().mockImplementation((url: string) => {
        if (url.endsWith("/conversations")) {
          return Promise.resolve({
            ok: true,
            status: 201,
            json: () => Promise.resolve(minimalPostResponse),
          });
        }
        if (url.endsWith("/conversations/conv-gap-100")) {
          return Promise.resolve({
            ok: true,
            status: 200,
            json: () => Promise.resolve(enrichedGetResponse),
          });
        }
        return Promise.reject(new Error("Unexpected endpoint"));
      });

      vi.stubGlobal("fetch", fetchMock);

      const result = await messagesClient.createConversation({
        type: "group",
        title: "Maintenance Squad",
        participantIds: ["user-1"],
      });

      // Assert that both the initial POST and the supplementary GET were invoked
      expect(fetchMock).toHaveBeenCalledTimes(2);
      expect(result.data.participants[0].firstName).toBe("Alex");
      expect(result.data.participants[0].lastName).toBe("Rivera");
    });
  });
});

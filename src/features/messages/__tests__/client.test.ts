/**
 * @file client.test.ts
 * @description Unit tests for messagesClient, storage scoping, mock switching, and contract gap handling.
 */

import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import {
  messagesClient,
  getMessagesWsUrl,
  setActiveConversationId,
} from "../client";
import { getMessagesStorageKey, clearMessagesUserData } from "../keys";
import { useAuthStore } from "@/stores/authStore";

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

  describe("Contract Gap Refetch", () => {
    it("refetches GET /conversations/:id if POST returns un-enriched participants (Contract Gap Safeguard)", async () => {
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

  describe("401 Unauthorized: Refresh and Retry", () => {
    it("refreshes token on 401 and retries original request with new Bearer token", async () => {
      useAuthStore.setState({
        accessToken: "expired-access-token",
        refreshToken: "valid-refresh-token",
        userId: "user-1",
        user: { id: "user-1", email: "user@demo.com", firstName: "Alex", lastName: "Dev", tenantId: "tenant-1" },
        isAuthenticated: true,
        isLoading: false,
      });

      const fetchMock = vi.fn().mockImplementation((url: string, options: RequestInit = {}) => {
        // Initial request with expired token fails with 401
        if (url.includes("/conversations") && options.headers && (options.headers as Record<string, string>)["Authorization"] === "Bearer expired-access-token") {
          return Promise.resolve({
            ok: false,
            status: 401,
            json: () => Promise.resolve({ message: "Unauthorized" }),
          });
        }
        // Refresh token endpoint succeeds
        if (url.includes("/auth/refresh")) {
          return Promise.resolve({
            ok: true,
            status: 200,
            json: () =>
              Promise.resolve({
                data: {
                  accessToken: "fresh-access-token-999",
                  refreshToken: "rotated-refresh-token-999",
                },
              }),
          });
        }
        // Retried request with fresh token succeeds
        if (url.includes("/conversations") && options.headers && (options.headers as Record<string, string>)["Authorization"] === "Bearer fresh-access-token-999") {
          return Promise.resolve({
            ok: true,
            status: 200,
            json: () =>
              Promise.resolve({
                data: [{ id: "conv-1", title: "Refreshed Conversation" }],
                meta: { hasNextPage: false },
              }),
          });
        }
        return Promise.reject(new Error(`Unexpected fetch call to ${url}`));
      });

      vi.stubGlobal("fetch", fetchMock);

      const res = await messagesClient.getConversations();

      expect(fetchMock).toHaveBeenCalledTimes(3);
      expect(useAuthStore.getState().accessToken).toBe("fresh-access-token-999");
      expect(useAuthStore.getState().refreshToken).toBe("rotated-refresh-token-999");
      expect(res.data[0].id).toBe("conv-1");
    });

    it("logs out and clears messages user data when token refresh fails", async () => {
      const storageMock: Record<string, string> = {
        "maintainflow:messages:draft:tenant-1:user-1:conv-1": "Active draft",
        "maintainflow:messages:cursor:tenant-1:user-1": "cursor-token-1",
      };

      vi.stubGlobal("window", {
        localStorage: {
          getItem: (k: string) => storageMock[k] ?? null,
          setItem: (k: string, v: string) => { storageMock[k] = v; },
          removeItem: (k: string) => { delete storageMock[k]; },
          get length() { return Object.keys(storageMock).length; },
          key: (i: number) => Object.keys(storageMock)[i] ?? null,
        },
      });

      useAuthStore.setState({
        accessToken: "expired-access-token",
        refreshToken: "revoked-refresh-token",
        userId: "user-1",
        user: { id: "user-1", email: "user@demo.com", firstName: "Alex", lastName: "Dev", tenantId: "tenant-1" },
        isAuthenticated: true,
        isLoading: false,
      });

      const fetchMock = vi.fn().mockImplementation((url: string) => {
        if (url.includes("/auth/refresh")) {
          return Promise.resolve({
            ok: false,
            status: 401,
            json: () => Promise.resolve({ message: "Invalid refresh token" }),
          });
        }
        return Promise.resolve({
          ok: false,
          status: 401,
          json: () => Promise.resolve({ message: "Unauthorized" }),
        });
      });

      vi.stubGlobal("fetch", fetchMock);

      await expect(messagesClient.getConversations()).rejects.toThrow();

      // State should be logged out
      expect(useAuthStore.getState().isAuthenticated).toBe(false);
      // Storage should be cleared
      expect(storageMock["maintainflow:messages:draft:tenant-1:user-1:conv-1"]).toBeUndefined();
      expect(storageMock["maintainflow:messages:cursor:tenant-1:user-1"]).toBeUndefined();
    });
  });

  describe("403 Forbidden: Storage Isolation", () => {
    it("does NOT wipe drafts or sync cursor when non-conversation endpoint (e.g. directory) returns 403", async () => {
      const storageMock: Record<string, string> = {
        "maintainflow:messages:draft:tenant-1:user-1:conv-1": "My valuable draft",
        "maintainflow:messages:cursor:tenant-1:user-1": "opaque-cursor-12345",
      };

      vi.stubGlobal("window", {
        location: { pathname: "/messages" },
        localStorage: {
          getItem: (k: string) => storageMock[k] ?? null,
          setItem: (k: string, v: string) => { storageMock[k] = v; },
          removeItem: (k: string) => { delete storageMock[k]; },
          get length() { return Object.keys(storageMock).length; },
          key: (i: number) => Object.keys(storageMock)[i] ?? null,
        },
      });

      useAuthStore.setState({
        accessToken: "valid-token",
        refreshToken: "valid-refresh",
        userId: "user-1",
        user: { id: "user-1", email: "user@demo.com", firstName: "Alex", lastName: "Dev", tenantId: "tenant-1" },
        isAuthenticated: true,
        isLoading: false,
      });

      // Mock directory 403 (the backend defect)
      const fetchMock = vi.fn().mockResolvedValue({
        ok: false,
        status: 403,
        headers: { get: () => null },
        json: () => Promise.resolve({ error: { code: "FORBIDDEN", message: "Permission denied: messages.read required" } }),
      });

      vi.stubGlobal("fetch", fetchMock);

      await expect(messagesClient.getDirectory()).rejects.toThrow("Permission denied: messages.read required");

      // Drafts and cursor MUST survive
      expect(storageMock["maintainflow:messages:draft:tenant-1:user-1:conv-1"]).toBe("My valuable draft");
      expect(storageMock["maintainflow:messages:cursor:tenant-1:user-1"]).toBe("opaque-cursor-12345");
    });

    it("clears draft for active conversation when 403 occurs on that specific conversation room", async () => {
      const storageMock: Record<string, string> = {
        "maintainflow:messages:draft:tenant-1:user-1:conv-forbidden": "Draft in forbidden thread",
        "maintainflow:messages:draft:tenant-1:user-1:conv-safe": "Draft in safe thread",
        "maintainflow:messages:cursor:tenant-1:user-1": "opaque-cursor-12345",
      };

      vi.stubGlobal("window", {
        location: { pathname: "/messages/conv-forbidden" },
        localStorage: {
          getItem: (k: string) => storageMock[k] ?? null,
          setItem: (k: string, v: string) => { storageMock[k] = v; },
          removeItem: (k: string) => { delete storageMock[k]; },
          get length() { return Object.keys(storageMock).length; },
          key: (i: number) => Object.keys(storageMock)[i] ?? null,
        },
      });

      useAuthStore.setState({
        accessToken: "valid-token",
        refreshToken: "valid-refresh",
        userId: "user-1",
        user: { id: "user-1", email: "user@demo.com", firstName: "Alex", lastName: "Dev", tenantId: "tenant-1" },
        isAuthenticated: true,
        isLoading: false,
      });

      setActiveConversationId("conv-forbidden");

      const fetchMock = vi.fn().mockResolvedValue({
        ok: false,
        status: 403,
        headers: { get: () => null },
        json: () => Promise.resolve({ error: { code: "FORBIDDEN", message: "Access restricted" } }),
      });

      vi.stubGlobal("fetch", fetchMock);

      await expect(messagesClient.getConversation("conv-forbidden")).rejects.toThrow("Access restricted");

      // Active conversation draft is cleared
      expect(storageMock["maintainflow:messages:draft:tenant-1:user-1:conv-forbidden"]).toBeUndefined();
      // Other conversation draft and cursor remain intact
      expect(storageMock["maintainflow:messages:draft:tenant-1:user-1:conv-safe"]).toBe("Draft in safe thread");
      expect(storageMock["maintainflow:messages:cursor:tenant-1:user-1"]).toBe("opaque-cursor-12345");

      setActiveConversationId(null);
    });
  });
});

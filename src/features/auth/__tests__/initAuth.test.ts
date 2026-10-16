/**
 * @file initAuth.test.ts
 * @description Unit tests verifying that initAuth gates data fetches until token refresh has finished.
 */
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";

const storage = new Map<string, string>();
const mockLocalStorage = {
  getItem: (key: string) => storage.get(key) ?? null,
  setItem: (key: string, value: string) => storage.set(key, String(value)),
  removeItem: (key: string) => storage.delete(key),
  clear: () => storage.clear(),
};

globalThis.window = {
  location: { origin: "http://localhost:4000" },
} as unknown as Window & typeof globalThis;
globalThis.localStorage = mockLocalStorage as unknown as Storage;

import { useAuthStore } from "@/stores/authStore";

describe("initAuth token gating", () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    storage.clear();
    useAuthStore.setState({
      accessToken: null,
      refreshToken: null,
      userId: null,
      user: null,
      isAuthenticated: false,
      isLoading: true,
    });
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it("sets isLoading: false and isAuthenticated: false when no tokens in localStorage", async () => {
    await useAuthStore.getState().initAuth();

    const state = useAuthStore.getState();
    expect(state.isLoading).toBe(false);
    expect(state.isAuthenticated).toBe(false);
    expect(state.accessToken).toBeNull();
  });

  it("gates with isLoading: true during refresh and sets fresh accessToken on success", async () => {
    storage.set("maintainflow_refresh_token", "existing-refresh-token");
    storage.set("maintainflow_user_id", "user-123");
    storage.set(
      "maintainflow_user",
      JSON.stringify({ id: "user-123", email: "qa@example.com", firstName: "QA", lastName: "Tester" })
    );

    globalThis.fetch = vi.fn().mockImplementation(async () => {
      // While fetch is ongoing, isLoading must still be true
      expect(useAuthStore.getState().isLoading).toBe(true);
      expect(useAuthStore.getState().accessToken).toBeNull();
      return {
        ok: true,
        json: async () => ({
          data: {
            accessToken: "new-access-token",
            refreshToken: "rotated-refresh-token",
          },
        }),
      };
    });

    await useAuthStore.getState().initAuth();

    const finalState = useAuthStore.getState();
    expect(finalState.isLoading).toBe(false);
    expect(finalState.isAuthenticated).toBe(true);
    expect(finalState.accessToken).toBe("new-access-token");
    expect(finalState.refreshToken).toBe("rotated-refresh-token");
    expect(storage.get("maintainflow_refresh_token")).toBe("rotated-refresh-token");
  });

  it("calls logout and marks unauthenticated when refresh fails", async () => {
    storage.set("maintainflow_refresh_token", "expired-token");
    storage.set("maintainflow_user_id", "user-123");

    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 401,
      json: async () => ({ error: { code: "UNAUTHORIZED", message: "Token expired" } }),
    });

    await useAuthStore.getState().initAuth();

    const finalState = useAuthStore.getState();
    expect(finalState.isLoading).toBe(false);
    expect(finalState.isAuthenticated).toBe(false);
    expect(finalState.accessToken).toBeNull();
    expect(storage.get("maintainflow_refresh_token")).toBeUndefined();
  });
});

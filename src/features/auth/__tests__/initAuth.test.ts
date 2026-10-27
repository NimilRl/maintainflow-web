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
import { isSessionReady } from "../sessionReady";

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

  // Merge note: Deep's branch made initAuth itself call /auth/refresh. On main the refresh is done
  // once, by ensureSession() in client.ts (see src/lib/api/__tests__/session.test.ts), so initAuth
  // only restores the stored refresh token. The two original refresh/failure tests were replaced
  // by the one below; refresh success + failure are covered in session.test.ts.
  it("restores the stored refresh token without a network call; page queries stay gated", async () => {
    storage.set("maintainflow_refresh_token", "existing-refresh-token");
    storage.set("maintainflow_user_id", "user-123");
    storage.set(
      "maintainflow_user",
      JSON.stringify({ id: "user-123", email: "qa@example.com", firstName: "QA", lastName: "Tester" })
    );
    const fetchSpy = vi.fn();
    globalThis.fetch = fetchSpy as unknown as typeof fetch;

    await useAuthStore.getState().initAuth();

    const state = useAuthStore.getState();
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(state.refreshToken).toBe("existing-refresh-token");
    expect(state.accessToken).toBeNull();
    expect(isSessionReady(state)).toBe(false);
  });
});

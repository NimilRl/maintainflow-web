/**
 * A13 / F1+F2: refresh is single-flight (+ Web Locks), and only 401/403 log the user out.
 * Network is mocked; the auth store is a small mutable fake (same pattern as session.test.ts).
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import type { Mock } from "vitest";

const auth = {
  accessToken: null as string | null,
  refreshToken: null as string | null,
  userId: null as string | null,
  isAuthenticated: false,
  isLoading: false,
  initAuth: vi.fn(),
  setTokens: vi.fn(),
  logout: vi.fn(),
};

vi.mock("@/stores/authStore", () => ({ useAuthStore: { getState: () => auth } }));
vi.mock("@/stores/siteStore", () => ({ useSiteStore: { getState: () => ({ activeSiteId: null }) } }));

import { refreshSingleFlight, customInstance } from "../client";

const ok = () =>
  new Response(JSON.stringify({ data: { accessToken: "at-new", refreshToken: "rt-2" } }), { status: 200 });
const status = (code: number, headers?: Record<string, string>) => new Response("{}", { status: code, headers });

let fetchMock: Mock;

beforeEach(() => {
  auth.accessToken = null;
  auth.refreshToken = "rt-1";
  auth.isAuthenticated = true;
  auth.isLoading = false;
  auth.setTokens.mockReset().mockImplementation((a: string, r: string) => {
    auth.accessToken = a;
    auth.refreshToken = r;
  });
  auth.logout.mockReset().mockImplementation(() => {
    auth.accessToken = null;
    auth.refreshToken = null;
    auth.isAuthenticated = false;
  });
  fetchMock = vi.fn();
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("single-flight refresh", () => {
  it("N concurrent callers make exactly ONE network call and all get the same token", async () => {
    fetchMock.mockImplementation(async () => ok());
    const results = await Promise.all(Array.from({ length: 8 }, () => refreshSingleFlight()));
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(results.every((t) => t === "at-new")).toBe(true);
  });

  it("serializes through navigator.locks when available", async () => {
    const request = vi.fn(async (_name: string, fn: () => Promise<unknown>) => fn());
    vi.stubGlobal("navigator", { locks: { request } });
    fetchMock.mockImplementation(async () => ok());
    await Promise.all([refreshSingleFlight(), refreshSingleFlight(), refreshSingleFlight()]);
    expect(request).toHaveBeenCalledTimes(1);
    expect(request.mock.calls[0][0]).toBe("maintainflow-refresh");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("falls back to the in-tab promise when navigator.locks is missing", async () => {
    vi.stubGlobal("navigator", {});
    fetchMock.mockImplementation(async () => ok());
    await expect(refreshSingleFlight()).resolves.toBe("at-new");
  });

  it("a failed refresh does not leave a stuck promise: the next call hits the network again", async () => {
    fetchMock.mockResolvedValueOnce(status(401));
    await expect(refreshSingleFlight()).resolves.toBeNull();
    auth.refreshToken = "rt-1";
    fetchMock.mockResolvedValueOnce(ok());
    await expect(refreshSingleFlight()).resolves.toBe("at-new");
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("a thrown lock error rejects once and the next call still works", async () => {
    vi.stubGlobal("navigator", { locks: { request: vi.fn().mockRejectedValueOnce(new Error("lock boom")) } });
    await expect(refreshSingleFlight()).rejects.toThrow("lock boom");
    vi.stubGlobal("navigator", {});
    fetchMock.mockResolvedValueOnce(ok());
    await expect(refreshSingleFlight()).resolves.toBe("at-new");
  });
});

describe("refresh failure handling: only 401/403 log out", () => {
  it("401 logs out", async () => {
    fetchMock.mockResolvedValue(status(401));
    await expect(refreshSingleFlight()).resolves.toBeNull();
    expect(auth.logout).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("403 logs out", async () => {
    fetchMock.mockResolvedValue(status(403));
    await expect(refreshSingleFlight()).resolves.toBeNull();
    expect(auth.logout).toHaveBeenCalledTimes(1);
  });

  it("429 then success: honours Retry-After, keeps the session", async () => {
    vi.useFakeTimers();
    fetchMock.mockResolvedValueOnce(status(429, { "Retry-After": "1" })).mockResolvedValueOnce(ok());
    const p = refreshSingleFlight();
    await vi.advanceTimersByTimeAsync(999);
    expect(fetchMock).toHaveBeenCalledTimes(1); // still waiting for Retry-After
    await vi.advanceTimersByTimeAsync(1);
    await expect(p).resolves.toBe("at-new");
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(auth.logout).not.toHaveBeenCalled();
  });

  it("500 then success: waits ~2s by default, keeps the session", async () => {
    vi.useFakeTimers();
    fetchMock.mockResolvedValueOnce(status(500)).mockResolvedValueOnce(ok());
    const p = refreshSingleFlight();
    await vi.advanceTimersByTimeAsync(2000);
    await expect(p).resolves.toBe("at-new");
    expect(auth.logout).not.toHaveBeenCalled();
  });

  it("network error then success: keeps the session", async () => {
    vi.useFakeTimers();
    fetchMock.mockRejectedValueOnce(new TypeError("Failed to fetch")).mockResolvedValueOnce(ok());
    const p = refreshSingleFlight();
    await vi.advanceTimersByTimeAsync(2000);
    await expect(p).resolves.toBe("at-new");
    expect(auth.logout).not.toHaveBeenCalled();
  });

  it("still failing after 3 tries: returns null, session kept, no logout", async () => {
    vi.useFakeTimers();
    fetchMock.mockResolvedValue(status(503));
    const p = refreshSingleFlight();
    await vi.advanceTimersByTimeAsync(10000);
    await expect(p).resolves.toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(auth.logout).not.toHaveBeenCalled();
    expect(auth.refreshToken).toBe("rt-1");
  });

  it("a request whose session restore fails transiently gets a 503 error, not a 401 / logout", async () => {
    vi.useFakeTimers();
    fetchMock.mockResolvedValue(status(500));
    const req = customInstance("/api/v1/notifications");
    const assertion = expect(req).rejects.toMatchObject({ status: 503 });
    await vi.advanceTimersByTimeAsync(10000);
    await assertion;
    expect(auth.logout).not.toHaveBeenCalled();
  });
});

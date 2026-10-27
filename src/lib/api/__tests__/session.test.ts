/**
 * AUTH-401 tests: single-flight refresh, "queries wait for auth ready", and one logout on a failed refresh.
 * The auth store is replaced by a small mutable fake whose setTokens/logout behave like the real store.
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
vi.mock("@/stores/siteStore", () => ({ useSiteStore: { getState: () => ({ activeSiteId: "site-1" }) } }));

import { customInstance, ensureSession, ApiError } from "../client";
import { shouldRetryQuery } from "../retryPolicy";
import { isSessionReady } from "@/features/auth/sessionReady";

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

let fetchMock: Mock;
const calls = () => fetchMock.mock.calls.map((c) => `${(c[1] as RequestInit).method ?? "GET"} ${String(c[0])}`);
const authHeaderOf = (i: number) => ((fetchMock.mock.calls[i][1] as RequestInit).headers as Record<string, string>).Authorization;

beforeEach(() => {
  auth.accessToken = null;
  auth.refreshToken = "rt-1";
  auth.userId = "u1";
  auth.isAuthenticated = true;
  auth.isLoading = false;
  auth.initAuth.mockReset();
  // Like the real store: setTokens installs the new tokens, logout clears everything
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
afterEach(() => vi.unstubAllGlobals());

describe("queries wait for auth ready", () => {
  it("restores the session BEFORE sending any data request: no unauthenticated request, no 401", async () => {
    fetchMock.mockImplementation(async (url: string) =>
      String(url).includes("/auth/refresh")
        ? json(200, { data: { accessToken: "at-new", refreshToken: "rt-2" }, request_id: "x" })
        : json(200, { data: [], request_id: "y" })
    );

    // A page mounts and fires four queries at once while only the refresh token is known
    await Promise.all([
      customInstance("/api/v1/notifications"),
      customInstance("/api/v1/work-orders"),
      customInstance("/api/v1/analytics/kpis"),
      customInstance("/api/v1/inventory/parts"),
    ]);

    const log = calls();
    expect(log[0]).toMatch(/^POST .*\/auth\/refresh/); // refresh goes first
    expect(log.filter((c) => c.includes("/auth/refresh"))).toHaveLength(1); // exactly one
    expect(log).toHaveLength(5);
    // every data request carried the refreshed token (index 0 is the refresh itself)
    for (let i = 1; i < 5; i += 1) expect(authHeaderOf(i)).toBe("Bearer at-new");
  });

  it("sends immediately, with no refresh, when the access token already exists", async () => {
    auth.accessToken = "at-live";
    fetchMock.mockResolvedValue(json(200, { data: [] }));
    await customInstance("/api/v1/work-orders");
    expect(calls()).toHaveLength(1);
    expect(authHeaderOf(0)).toBe("Bearer at-live");
  });

  it("reads localStorage first when a request fires before AuthGuard has restored the store", async () => {
    auth.refreshToken = null;
    auth.isAuthenticated = false;
    auth.isLoading = true;
    auth.initAuth.mockImplementation(() => {
      auth.refreshToken = "rt-from-storage";
      auth.isAuthenticated = true;
      auth.isLoading = false;
    });
    fetchMock.mockImplementation(async (url: string) =>
      String(url).includes("/auth/refresh")
        ? json(200, { data: { accessToken: "at-new", refreshToken: "rt-2" } })
        : json(200, { data: [] })
    );
    await customInstance("/api/v1/work-orders");
    expect(auth.initAuth).toHaveBeenCalled();
    expect(calls()[0]).toMatch(/auth\/refresh/);
    expect(authHeaderOf(1)).toBe("Bearer at-new");
  });

  it("does not wait for a session on public auth endpoints", async () => {
    fetchMock.mockResolvedValue(json(200, { data: { accessToken: "a", refreshToken: "b" } }));
    await customInstance("/api/v1/auth/login", { method: "POST", body: "{}" });
    expect(calls()).toEqual([expect.stringMatching(/^POST .*\/auth\/login/)]);
  });

  it("isSessionReady needs the restore finished AND an access token", () => {
    expect(isSessionReady({ isLoading: true, isAuthenticated: false, accessToken: null })).toBe(false);
    expect(isSessionReady({ isLoading: false, isAuthenticated: true, accessToken: null })).toBe(false);
    expect(isSessionReady({ isLoading: false, isAuthenticated: false, accessToken: "x" })).toBe(false);
    expect(isSessionReady({ isLoading: false, isAuthenticated: true, accessToken: "x" })).toBe(true);
  });
});

describe("single-flight refresh", () => {
  it("shares ONE refresh between the session restore and concurrent 401s", async () => {
    auth.accessToken = "at-old";
    let refreshes = 0;
    fetchMock.mockImplementation(async (url: string, init: RequestInit) => {
      if (String(url).includes("/auth/refresh")) {
        refreshes += 1;
        await new Promise((r) => setTimeout(r, 20));
        return json(200, { data: { accessToken: "at-new", refreshToken: "rt-2" } });
      }
      const bearer = (init.headers as Record<string, string>).Authorization;
      return bearer === "Bearer at-new" ? json(200, { data: [] }) : json(401, { message: "expired" });
    });

    await Promise.all(Array.from({ length: 8 }, (_, i) => customInstance(`/api/v1/work-orders/${i}`)));
    expect(refreshes).toBe(1);
  });

  it("a late 401 for an already-replaced token retries with the new token and does NOT refresh again", async () => {
    auth.accessToken = "at-old";
    fetchMock.mockImplementationOnce(async () => {
      // while this request is in flight another request completed a refresh
      auth.accessToken = "at-new";
      auth.refreshToken = "rt-2";
      return json(401, { message: "expired" });
    });
    fetchMock.mockResolvedValue(json(200, { data: [] }));

    await customInstance("/api/v1/parts");
    expect(calls().some((c) => c.includes("/auth/refresh"))).toBe(false);
    expect(authHeaderOf(1)).toBe("Bearer at-new");
  });

  it("ensureSession callers share the in-flight refresh", async () => {
    fetchMock.mockImplementation(async () => json(200, { data: { accessToken: "at-new", refreshToken: "rt-2" } }));
    const tokens = await Promise.all([ensureSession(), ensureSession(), ensureSession()]);
    expect(tokens).toEqual(["at-new", "at-new", "at-new"]);
    expect(calls()).toHaveLength(1);
  });
});

describe("failed refresh", () => {
  it("logs out ONCE, and later requests fail locally without any network call", async () => {
    fetchMock.mockImplementation(async () => json(401, { message: "refresh token revoked" }));

    const first = await Promise.allSettled([
      customInstance("/api/v1/notifications"),
      customInstance("/api/v1/work-orders"),
      customInstance("/api/v1/analytics/kpis"),
    ]);
    expect(first.every((r) => r.status === "rejected")).toBe(true);
    expect(auth.logout).toHaveBeenCalledTimes(1);
    expect(calls()).toHaveLength(1); // just the one refresh attempt

    fetchMock.mockClear();
    // After logout there is no session at all: the request is sent unauthenticated (backend answers 401),
    // it never triggers another refresh or logout.
    await expect(customInstance("/api/v1/parts")).rejects.toMatchObject({ status: 401 });
    expect(calls().some((c) => c.includes("/auth/refresh"))).toBe(false);
    expect(auth.logout).toHaveBeenCalledTimes(1);
  });

  it("a rejected restore throws a 401 ApiError (no loop)", async () => {
    fetchMock.mockResolvedValue(json(401, {}));
    await expect(customInstance("/api/v1/work-orders")).rejects.toMatchObject({ status: 401 });
    fetchMock.mockClear();
    // second request: refresh token is gone, so it fails locally; no network call at all
    await expect(customInstance("/api/v1/work-orders")).rejects.toBeInstanceOf(ApiError);
    expect(calls().some((c) => c.includes("/auth/refresh"))).toBe(false);
    expect(auth.logout).toHaveBeenCalledTimes(1);
  });
});

describe("shouldRetryQuery", () => {
  it("never retries 401/403/404", () => {
    for (const status of [401, 403, 404]) {
      expect(shouldRetryQuery(0, new ApiError(status, "x"))).toBe(false);
    }
  });
  it("retries other failures once", () => {
    expect(shouldRetryQuery(0, new ApiError(500, "x"))).toBe(true);
    expect(shouldRetryQuery(1, new ApiError(500, "x"))).toBe(false);
    expect(shouldRetryQuery(0, new Error("network"))).toBe(true);
  });
});

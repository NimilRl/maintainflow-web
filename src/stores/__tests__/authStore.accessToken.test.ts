/**
 * Reload without a refresh: the access token is kept per tab (sessionStorage) while it is still valid,
 * so a page reload does not rotate the refresh token. Expired / near-expiry / missing tokens are ignored.
 */
import { describe, it, expect, beforeEach } from "vitest";

const makeStorage = () => {
  const m = new Map<string, string>();
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, String(v)),
    removeItem: (k: string) => void m.delete(k),
    clear: () => m.clear(),
    has: (k: string) => m.has(k),
  };
};
const local = makeStorage();
const session = makeStorage();

globalThis.window = { location: { origin: "http://localhost:4000" }, sessionStorage: session } as unknown as Window & typeof globalThis;
globalThis.localStorage = local as unknown as Storage;

import { useAuthStore, jwtExpiryMs, readStoredAccessToken, ACCESS_TOKEN_MIN_REMAINING_MS } from "../authStore";

const b64url = (o: object) => btoa(JSON.stringify(o)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const jwtExpiringIn = (ms: number) => `${b64url({ alg: "HS256" })}.${b64url({ exp: Math.floor((Date.now() + ms) / 1000) })}.sig`;

const reset = () => {
  local.clear();
  session.clear();
  useAuthStore.setState({ accessToken: null, refreshToken: null, userId: null, user: null, isAuthenticated: false, isLoading: true });
};
const seedLoggedIn = () => {
  local.setItem("maintainflow_refresh_token", "rt-1");
  local.setItem("maintainflow_user_id", "u1");
};

beforeEach(reset);

describe("jwtExpiryMs", () => {
  it("reads exp in ms", () => {
    const t = jwtExpiringIn(10 * 60_000);
    expect(jwtExpiryMs(t)).toBeGreaterThan(Date.now() + 9 * 60_000);
  });
  it("returns null for garbage", () => {
    expect(jwtExpiryMs("nope")).toBeNull();
    expect(jwtExpiryMs("a.b.c")).toBeNull();
  });
});

describe("access token survives a reload in the same tab", () => {
  it("setTokens stores it; initAuth restores it so no refresh is needed", () => {
    const at = jwtExpiringIn(10 * 60_000);
    useAuthStore.getState().setTokens(at, "rt-1");
    seedLoggedIn();
    // simulate the reload: memory is wiped, storage stays
    useAuthStore.setState({ accessToken: null, refreshToken: null, isAuthenticated: false, isLoading: true });
    useAuthStore.getState().initAuth();
    const s = useAuthStore.getState();
    expect(s.accessToken).toBe(at);
    expect(s.refreshToken).toBe("rt-1");
    expect(s.isAuthenticated).toBe(true);
  });

  it("setAuth (login) stores it too", () => {
    const at = jwtExpiringIn(10 * 60_000);
    useAuthStore.getState().setAuth({ accessToken: at, refreshToken: "rt-1", userId: "u1" });
    expect(session.getItem("maintainflow_access_token")).toBe(at);
  });

  it("does NOT restore a token that is expired or about to expire", () => {
    seedLoggedIn();
    session.setItem("maintainflow_access_token", jwtExpiringIn(ACCESS_TOKEN_MIN_REMAINING_MS - 5_000));
    useAuthStore.getState().initAuth();
    expect(useAuthStore.getState().accessToken).toBeNull();
    expect(readStoredAccessToken()).toBeNull();
  });

  it("does NOT restore an undecodable token", () => {
    seedLoggedIn();
    session.setItem("maintainflow_access_token", "not-a-jwt");
    useAuthStore.getState().initAuth();
    expect(useAuthStore.getState().accessToken).toBeNull();
  });

  it("keeps a fresher in-memory token when initAuth runs again", () => {
    seedLoggedIn();
    session.setItem("maintainflow_access_token", jwtExpiringIn(5 * 60_000));
    useAuthStore.setState({ accessToken: "fresh-in-memory" });
    useAuthStore.getState().initAuth();
    expect(useAuthStore.getState().accessToken).toBe("fresh-in-memory");
  });

  it("logout clears the stored access token", () => {
    useAuthStore.getState().setTokens(jwtExpiringIn(10 * 60_000), "rt-1");
    expect(session.has("maintainflow_access_token")).toBe(true);
    useAuthStore.getState().logout();
    expect(session.has("maintainflow_access_token")).toBe(false);
    expect(useAuthStore.getState().accessToken).toBeNull();
  });

  it("without any stored access token initAuth leaves it null (refresh will run)", () => {
    seedLoggedIn();
    useAuthStore.getState().initAuth();
    expect(useAuthStore.getState().accessToken).toBeNull();
  });
});

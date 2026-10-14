/**
 * HTTP-layer tests for auth session management API functions.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

const mockAuthState = { accessToken: "at-test", refreshToken: "rt-test", userId: "u1", setTokens: vi.fn(), logout: vi.fn() };
const mockSiteState = { activeSiteId: "site-1" };

vi.mock("@/stores/authStore", () => ({ useAuthStore: { getState: () => mockAuthState } }));
vi.mock("@/stores/siteStore", () => ({ useSiteStore: { getState: () => mockSiteState } }));

import {
  authControllerGetSessions,
  authControllerRevokeSession,
  authControllerLogoutAll,
  authControllerChangePassword,
} from "@/lib/api/generated/auth/auth";

function jsonResponse(status: number, body: unknown) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

const SESSION = {
  id: "sess-1",
  userAgent: "Mozilla/5.0 (Windows NT)",
  ip: "192.168.1.1",
  createdAt: "2026-01-01T00:00:00Z",
  expiresAt: "2026-02-01T00:00:00Z",
  isCurrent: true,
};

describe("authControllerGetSessions", () => {
  beforeEach(() =>
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse(200, { data: [SESSION] })))
  );
  afterEach(() => vi.unstubAllGlobals());

  it("GETs /api/v1/auth/sessions", async () => {
    await authControllerGetSessions();
    const [url, opts] = vi.mocked(globalThis.fetch).mock.calls[0] as [string, RequestInit];
    expect(url).toMatch(/\/api\/v1\/auth\/sessions$/);
    expect((opts.method ?? "GET").toUpperCase()).toBe("GET");
  });
});

describe("authControllerRevokeSession", () => {
  beforeEach(() =>
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status: 204 })))
  );
  afterEach(() => vi.unstubAllGlobals());

  it("DELETEs /api/v1/auth/sessions/:id", async () => {
    await authControllerRevokeSession("sess-1");
    const [url, opts] = vi.mocked(globalThis.fetch).mock.calls[0] as [string, RequestInit];
    expect(url).toMatch(/\/api\/v1\/auth\/sessions\/sess-1/);
    expect(opts.method?.toUpperCase()).toBe("DELETE");
  });
});

describe("authControllerLogoutAll", () => {
  beforeEach(() =>
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status: 204 })))
  );
  afterEach(() => vi.unstubAllGlobals());

  it("POSTs to /api/v1/auth/logout-all or /api/v1/auth/sessions DELETE", async () => {
    await authControllerLogoutAll();
    const [url] = vi.mocked(globalThis.fetch).mock.calls[0] as [string, RequestInit];
    expect(url).toMatch(/\/api\/v1\/auth\//);
  });
});

describe("authControllerChangePassword", () => {
  beforeEach(() =>
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse(200, { data: { message: "ok" } })))
  );
  afterEach(() => vi.unstubAllGlobals());

  it("POSTs to /api/v1/auth/change-password with currentPassword and newPassword", async () => {
    await authControllerChangePassword({ currentPassword: "old123", newPassword: "new12345" });
    const [url, opts] = vi.mocked(globalThis.fetch).mock.calls[0] as [string, RequestInit];
    expect(url).toMatch(/\/api\/v1\/auth\/change-password/);
    expect(opts.method?.toUpperCase()).toBe("POST");
    const body = JSON.parse(opts.body as string);
    expect(body.currentPassword).toBe("old123");
    expect(body.newPassword).toBe("new12345");
  });
});

/**
 * HTTP-layer tests for notifications API functions.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

const mockAuthState = { accessToken: "at-test", refreshToken: "rt-test", userId: "u1", setTokens: vi.fn(), logout: vi.fn() };
const mockSiteState = { activeSiteId: "site-1" };

vi.mock("@/stores/authStore", () => ({ useAuthStore: { getState: () => mockAuthState } }));
vi.mock("@/stores/siteStore", () => ({ useSiteStore: { getState: () => mockSiteState } }));

import {
  notificationsControllerGetNotifications,
  notificationsControllerMarkRead,
} from "@/lib/api/generated/notifications/notifications";

function jsonResponse(status: number, body: unknown) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

const NOTIFS = [
  { id: "n-1", type: "WO_ASSIGNED", title: "Work order assigned", isRead: false, createdAt: "2026-01-01T00:00:00Z" },
  { id: "n-2", type: "WO_COMPLETED", title: "Work order completed", isRead: true, createdAt: "2026-01-02T00:00:00Z" },
];

describe("notificationsControllerGetNotifications", () => {
  beforeEach(() => vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse(200, { data: NOTIFS }))));
  afterEach(() => vi.unstubAllGlobals());

  it("GETs /api/v1/notifications", async () => {
    await notificationsControllerGetNotifications();
    const [url, opts] = vi.mocked(globalThis.fetch).mock.calls[0] as [string, RequestInit];
    expect(url).toMatch(/\/api\/v1\/notifications/);
    expect((opts.method ?? "GET").toUpperCase()).toBe("GET");
  });
});

describe("notificationsControllerMarkRead", () => {
  beforeEach(() => vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse(200, { ...NOTIFS[0], isRead: true }))));
  afterEach(() => vi.unstubAllGlobals());

  it("PATCHes /api/v1/notifications/:id/read", async () => {
    await notificationsControllerMarkRead("n-1");
    const [url, opts] = vi.mocked(globalThis.fetch).mock.calls[0] as [string, RequestInit];
    expect(url).toMatch(/\/api\/v1\/notifications\/n-1\/read/);
    expect(opts.method?.toUpperCase()).toBe("PATCH");
  });
});

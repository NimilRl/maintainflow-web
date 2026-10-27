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

// ─── FIX-CAP-3: unread badge is the server count, never the capped page ───
import { deriveUnreadCount } from "../notificationRules";

describe("deriveUnreadCount", () => {
  const page = (unread: number, read: number) => [
    ...Array.from({ length: unread }, () => ({ isRead: false })),
    ...Array.from({ length: read }, () => ({ isRead: true })),
  ];

  it("uses meta.total of the unreadOnly query, not the unread rows in a 20-row page", () => {
    const list = page(20, 0); // a capped page: 20 unread visible
    const result = deriveUnreadCount({ data: [{}], meta: { total: 57 } }, list, 20, 57);
    expect(result).toEqual({ kind: "exact", value: 57 });
  });

  it("returns exact zero when the server says zero", () => {
    expect(deriveUnreadCount({ data: [], meta: { total: 0 } }, page(0, 3), 20, 3)).toEqual({ kind: "exact", value: 0 });
  });

  it("falls back to the page count when the whole list is in hand", () => {
    expect(deriveUnreadCount(undefined, page(2, 3), 20, 5)).toEqual({ kind: "exact", value: 2 });
  });

  it("shows a lower bound (20+) when the server count is missing and the page is capped", () => {
    expect(deriveUnreadCount(undefined, page(20, 0), 20, 80)).toEqual({ kind: "atLeast", value: 20 });
  });

  it("shows a lower bound when no total is known and the page is full", () => {
    expect(deriveUnreadCount({ data: [] }, page(20, 0), 20, null)).toEqual({ kind: "atLeast", value: 20 });
  });
});

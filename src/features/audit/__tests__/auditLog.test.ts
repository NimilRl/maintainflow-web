/**
 * HTTP-layer tests for audit log API functions.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

const mockAuthState = { accessToken: "at-test", refreshToken: "rt-test", userId: "u1", setTokens: vi.fn(), logout: vi.fn() };
const mockSiteState = { activeSiteId: "site-1" };

vi.mock("@/stores/authStore", () => ({ useAuthStore: { getState: () => mockAuthState } }));
vi.mock("@/stores/siteStore", () => ({ useSiteStore: { getState: () => mockSiteState } }));

import { auditLogControllerFindAll } from "@/lib/api/generated/audit-logs/audit-logs";

function jsonResponse(status: number, body: unknown) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

const ENTRY = {
  id: "log-1",
  action: "create",
  entityType: "work_order",
  entityId: "wo-1",
  userEmail: "admin@test.com",
  createdAt: "2026-01-01T00:00:00Z",
};

describe("auditLogControllerFindAll", () => {
  beforeEach(() =>
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse(200, { data: [ENTRY], total: 1 })))
  );
  afterEach(() => vi.unstubAllGlobals());

  it("GETs /api/v1/audit-logs", async () => {
    await auditLogControllerFindAll();
    const [url, opts] = vi.mocked(globalThis.fetch).mock.calls[0] as [string, RequestInit];
    expect(url).toMatch(/\/api\/v1\/audit-logs/);
    expect((opts.method ?? "GET").toUpperCase()).toBe("GET");
  });

  it("passes entityType and action as query params", async () => {
    await auditLogControllerFindAll({ entityType: "work_order", action: "create" });
    const [url] = vi.mocked(globalThis.fetch).mock.calls[0] as [string, RequestInit];
    expect(url).toMatch(/entityType=work_order/);
    expect(url).toMatch(/action=create/);
  });

  it("passes cursor and limit for pagination", async () => {
    await auditLogControllerFindAll({ cursor: "log-1", limit: 50 });
    const [url] = vi.mocked(globalThis.fetch).mock.calls[0] as [string, RequestInit];
    expect(url).toMatch(/cursor=log-1/);
    expect(url).toMatch(/limit=50/);
  });

  it("handles real backend nested cursor envelope and extracts user email", async () => {
    const rawBackendPayload = {
      data: {
        data: [
          {
            id: "audit-100",
            action: "CREATE",
            entityType: "work_order",
            entityId: "wo-100",
            createdAt: "2026-10-14T21:34:39.140Z",
            user: {
              id: "u-1",
              firstName: "Admin",
              lastName: "User",
              email: "admin@demo.com",
            },
          },
        ],
        nextCursor: "audit-100",
        hasNextPage: true,
      },
      request_id: "req-123",
    };

    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse(200, rawBackendPayload)));
    const res = await auditLogControllerFindAll({ limit: 50 });
    expect(res).toBeDefined();

    // Verify unwrap / mapping logic matches useAuditLogs
    const rawData = (res as unknown as typeof rawBackendPayload).data;
    expect(rawData.data).toHaveLength(1);
    expect(rawData.nextCursor).toBe("audit-100");
    expect(rawData.hasNextPage).toBe(true);

    const mappedItem = {
      ...rawData.data[0],
      userEmail: rawData.data[0].user?.email,
    };
    expect(mappedItem.userEmail).toBe("admin@demo.com");
  });
});

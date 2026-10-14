/**
 * HTTP-layer tests for asset downtime API functions.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

const mockAuthState = { accessToken: "at-test", refreshToken: "rt-test", userId: "u1", setTokens: vi.fn(), logout: vi.fn() };
const mockSiteState = { activeSiteId: "site-1" };

vi.mock("@/stores/authStore", () => ({ useAuthStore: { getState: () => mockAuthState } }));
vi.mock("@/stores/siteStore", () => ({ useSiteStore: { getState: () => mockSiteState } }));

import {
  assetsControllerLogDowntime,
  assetsControllerEndDowntime,
} from "@/lib/api/generated/assets/assets";

function jsonResponse(status: number, body: unknown) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

const DOWNTIME_RECORD = {
  id: "dt-1",
  assetId: "asset-1",
  startedAt: "2026-01-01T00:00:00Z",
  endedAt: null,
  reason: "Bearing failure",
  notes: null,
  linkedWorkOrderId: null,
  createdAt: "2026-01-01T00:00:00Z",
  updatedAt: "2026-01-01T00:00:00Z",
};

describe("assetsControllerLogDowntime", () => {
  beforeEach(() =>
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse(201, { data: DOWNTIME_RECORD })))
  );
  afterEach(() => vi.unstubAllGlobals());

  it("POSTs to /api/v1/assets/:id/downtime", async () => {
    await assetsControllerLogDowntime("asset-1", { reason: "Bearing failure" });
    const [url, opts] = vi.mocked(globalThis.fetch).mock.calls[0] as [string, RequestInit];
    expect(url).toMatch(/\/api\/v1\/assets\/asset-1\/downtime$/);
    expect(opts.method?.toUpperCase()).toBe("POST");
    expect(JSON.parse(opts.body as string).reason).toBe("Bearing failure");
  });

  it("sends startedAt when provided", async () => {
    await assetsControllerLogDowntime("asset-1", { startedAt: "2026-01-01T08:00:00Z", reason: "Power outage" });
    const [, opts] = vi.mocked(globalThis.fetch).mock.calls[0] as [string, RequestInit];
    const body = JSON.parse(opts.body as string);
    expect(body.startedAt).toBe("2026-01-01T08:00:00Z");
    expect(body.reason).toBe("Power outage");
  });
});

describe("assetsControllerEndDowntime", () => {
  beforeEach(() =>
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        jsonResponse(200, { data: { ...DOWNTIME_RECORD, endedAt: "2026-01-01T02:00:00Z", durationMinutes: 120 } })
      )
    )
  );
  afterEach(() => vi.unstubAllGlobals());

  it("PATCHes /api/v1/assets/:id/downtime/:downtimeId", async () => {
    await assetsControllerEndDowntime("asset-1", "dt-1", { notes: "Fixed by replacing bearing" });
    const [url, opts] = vi.mocked(globalThis.fetch).mock.calls[0] as [string, RequestInit];
    expect(url).toMatch(/\/api\/v1\/assets\/asset-1\/downtime\/dt-1$/);
    expect(opts.method?.toUpperCase()).toBe("PATCH");
  });

  it("sends resolution notes and cost", async () => {
    await assetsControllerEndDowntime("asset-1", "dt-1", { notes: "Replaced part", downtimeCost: 450 });
    const [, opts] = vi.mocked(globalThis.fetch).mock.calls[0] as [string, RequestInit];
    const body = JSON.parse(opts.body as string);
    expect(body.notes).toBe("Replaced part");
    expect(body.downtimeCost).toBe(450);
  });
});

/**
 * HTTP-layer tests for reports API functions (KPIs, PM compliance, technician productivity, cost summary).
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

const mockAuthState = { accessToken: "at-test", refreshToken: "rt-test", userId: "u1", setTokens: vi.fn(), logout: vi.fn() };
const mockSiteState = { activeSiteId: "site-1" };

vi.mock("@/stores/authStore", () => ({ useAuthStore: { getState: () => mockAuthState } }));
vi.mock("@/stores/siteStore", () => ({ useSiteStore: { getState: () => mockSiteState } }));

import {
  reportsControllerGetKpis,
  reportsControllerGetPmCompliance,
  reportsControllerGetTechnicianProductivity,
  reportsControllerGetCostSummary,
} from "@/lib/api/generated/reports/reports";

function jsonResponse(status: number, body: unknown) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

describe("reportsControllerGetKpis", () => {
  beforeEach(() =>
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse(200, { data: { items: [], summary: {} } })))
  );
  afterEach(() => vi.unstubAllGlobals());

  it("GETs /api/v1/reports/kpis", async () => {
    await reportsControllerGetKpis();
    const [url, opts] = vi.mocked(globalThis.fetch).mock.calls[0] as [string, RequestInit];
    expect(url).toMatch(/\/api\/v1\/reports\/kpis/);
    expect((opts.method ?? "GET").toUpperCase()).toBe("GET");
  });

  it("passes siteId and date range params", async () => {
    await reportsControllerGetKpis({ siteId: "site-1", startDate: "2026-01-01", endDate: "2026-03-31" });
    const [url] = vi.mocked(globalThis.fetch).mock.calls[0] as [string, RequestInit];
    expect(url).toMatch(/siteId=site-1/);
    expect(url).toMatch(/startDate=2026-01-01/);
  });
});

describe("reportsControllerGetPmCompliance", () => {
  beforeEach(() =>
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse(200, {
      data: { summary: { scheduledCount: 10, completedCount: 8, completedOnTimeCount: 7, overdueCount: 1, complianceRate: 87.5 }, byPeriod: [], bySchedule: [] }
    })))
  );
  afterEach(() => vi.unstubAllGlobals());

  it("GETs /api/v1/reports/pm-compliance", async () => {
    await reportsControllerGetPmCompliance();
    const [url, opts] = vi.mocked(globalThis.fetch).mock.calls[0] as [string, RequestInit];
    expect(url).toMatch(/\/api\/v1\/reports\/pm-compliance/);
    expect((opts.method ?? "GET").toUpperCase()).toBe("GET");
  });
});

describe("reportsControllerGetTechnicianProductivity", () => {
  beforeEach(() =>
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse(200, {
      data: { summary: { totalTechnicians: 3, totalHoursLogged: 120, totalWorkOrdersCompleted: 15, fleetAvgCompletionHours: 8, fleetOnTimeRate: 93.3 }, technicians: [] }
    })))
  );
  afterEach(() => vi.unstubAllGlobals());

  it("GETs /api/v1/reports/technician-productivity", async () => {
    await reportsControllerGetTechnicianProductivity();
    const [url, opts] = vi.mocked(globalThis.fetch).mock.calls[0] as [string, RequestInit];
    expect(url).toMatch(/\/api\/v1\/reports\/technician-productivity/);
    expect((opts.method ?? "GET").toUpperCase()).toBe("GET");
  });
});

describe("reportsControllerGetCostSummary", () => {
  beforeEach(() =>
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse(200, {
      data: { summary: { totalLaborCost: 5000, totalPartsCost: 2000, totalOtherCost: 500, totalDowntimeCost: 1000, grandTotalCost: 8500 }, items: [] }
    })))
  );
  afterEach(() => vi.unstubAllGlobals());

  it("GETs /api/v1/reports/cost-summary", async () => {
    await reportsControllerGetCostSummary();
    const [url, opts] = vi.mocked(globalThis.fetch).mock.calls[0] as [string, RequestInit];
    expect(url).toMatch(/\/api\/v1\/reports\/cost-summary/);
    expect((opts.method ?? "GET").toUpperCase()).toBe("GET");
  });
});

/**
 * HTTP-layer tests for meters API functions.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

const mockAuthState = { accessToken: "at-test", refreshToken: "rt-test", userId: "u1", setTokens: vi.fn(), logout: vi.fn() };
const mockSiteState = { activeSiteId: "site-1" };

vi.mock("@/stores/authStore", () => ({ useAuthStore: { getState: () => mockAuthState } }));
vi.mock("@/stores/siteStore", () => ({ useSiteStore: { getState: () => mockSiteState } }));

import {
  metersControllerCreate,
  metersControllerUpdate,
  metersControllerRemove,
  metersControllerSubmitReading,
} from "@/lib/api/generated/meters/meters";

function jsonResponse(status: number, body: unknown) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

const METER = {
  id: "meter-1",
  name: "Compressor Hours",
  unitOfMeasure: "hours",
  type: "MANUAL",
  siteId: "site-1",
  assetId: "asset-100",
  isCumulative: true,
  triggerEnabled: true,
  triggerThreshold: 500,
  triggerCondition: "every_n_units",
  pmTitle: "500-Hour Compressor Inspection",
  pmPriority: "high",
  createdAt: "2026-01-01T00:00:00Z",
};

describe("metersControllerCreate", () => {
  beforeEach(() => vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse(201, { data: METER }))));
  afterEach(() => vi.unstubAllGlobals());

  it("POSTs to /api/v1/meters with correct payload", async () => {
    await metersControllerCreate({
      name: "Compressor Hours",
      unitOfMeasure: "hours",
      type: "MANUAL",
      siteId: "site-1",
      assetId: "asset-100",
      triggerEnabled: true,
      triggerThreshold: 500,
      triggerCondition: "every_n_units",
      pmTitle: "500-Hour Compressor Inspection",
      pmPriority: "high",
    });
    const [url, opts] = vi.mocked(globalThis.fetch).mock.calls[0] as [string, RequestInit];
    expect(url).toMatch(/\/api\/v1\/meters$/);
    expect(opts.method?.toUpperCase()).toBe("POST");
    const body = JSON.parse(opts.body as string);
    expect(body.name).toBe("Compressor Hours");
    expect(body.unitOfMeasure).toBe("hours");
    expect(body.type).toBe("MANUAL");
    expect(body.assetId).toBe("asset-100");
    expect(body.triggerEnabled).toBe(true);
    expect(body.triggerThreshold).toBe(500);
    expect(body.triggerCondition).toBe("every_n_units");
    expect(body.pmTitle).toBe("500-Hour Compressor Inspection");
    expect(body.pmPriority).toBe("high");
  });
});

describe("metersControllerUpdate", () => {
  beforeEach(() =>
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        jsonResponse(200, {
          data: {
            ...METER,
            assetId: "asset-200",
            pmTitle: "Updated PM Title",
          },
        })
      )
    )
  );
  afterEach(() => vi.unstubAllGlobals());

  it("PATCHes to /api/v1/meters/:id with updated asset and PM trigger configuration", async () => {
    await metersControllerUpdate("meter-1", {
      assetId: "asset-200",
      triggerEnabled: true,
      triggerThreshold: 750,
      triggerCondition: "greater_than",
      pmTitle: "Updated PM Title",
    });
    const [url, opts] = vi.mocked(globalThis.fetch).mock.calls[0] as [string, RequestInit];
    expect(url).toMatch(/\/api\/v1\/meters\/meter-1$/);
    expect(opts.method?.toUpperCase()).toBe("PATCH");
    const body = JSON.parse(opts.body as string);
    expect(body.assetId).toBe("asset-200");
    expect(body.triggerThreshold).toBe(750);
    expect(body.triggerCondition).toBe("greater_than");
    expect(body.pmTitle).toBe("Updated PM Title");
  });

  it("PATCHes to unlink asset when assetId is null", async () => {
    await metersControllerUpdate("meter-1", {
      assetId: null,
    });
    const [url, opts] = vi.mocked(globalThis.fetch).mock.calls[0] as [string, RequestInit];
    expect(url).toMatch(/\/api\/v1\/meters\/meter-1$/);
    expect(opts.method?.toUpperCase()).toBe("PATCH");
    const body = JSON.parse(opts.body as string);
    expect(body.assetId).toBeNull();
  });
});

describe("metersControllerRemove", () => {
  beforeEach(() =>
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(jsonResponse(200, { success: true }))
    )
  );
  afterEach(() => vi.unstubAllGlobals());

  it("DELETEs to /api/v1/meters/:id", async () => {
    await metersControllerRemove("meter-1");
    const [url, opts] = vi.mocked(globalThis.fetch).mock.calls[0] as [string, RequestInit];
    expect(url).toMatch(/\/api\/v1\/meters\/meter-1$/);
    expect(opts.method?.toUpperCase()).toBe("DELETE");
  });
});

describe("metersControllerSubmitReading", () => {
  beforeEach(() =>
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        jsonResponse(201, {
          data: {
            id: "reading-1",
            meterId: "meter-1",
            value: 1500,
            triggeredWorkOrder: {
              id: "wo-101",
              woNumber: "WO-00042",
              title: "500-Hour Compressor Inspection",
            },
          },
        })
      )
    )
  );
  afterEach(() => vi.unstubAllGlobals());

  it("POSTs reading to /api/v1/meters/:id/readings and handles triggeredWorkOrder", async () => {
    const res = await metersControllerSubmitReading("meter-1", { value: 1500, source: "MANUAL" });
    const [url, opts] = vi.mocked(globalThis.fetch).mock.calls[0] as [string, RequestInit];
    expect(url).toMatch(/\/api\/v1\/meters\/meter-1\/readings$/);
    expect(opts.method?.toUpperCase()).toBe("POST");
    expect(JSON.parse(opts.body as string).value).toBe(1500);

    const data = res.data as { triggeredWorkOrder?: { woNumber: string } };
    expect(data.triggeredWorkOrder?.woNumber).toBe("WO-00042");
  });

  it("sends source field when provided", async () => {
    await metersControllerSubmitReading("meter-1", { value: 100, source: "API" });
    const [, opts] = vi.mocked(globalThis.fetch).mock.calls[0] as [string, RequestInit];
    expect(JSON.parse(opts.body as string).source).toBe("API");
  });
});

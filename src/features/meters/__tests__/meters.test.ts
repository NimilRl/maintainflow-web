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
  isCumulative: true,
  createdAt: "2026-01-01T00:00:00Z",
};

describe("metersControllerCreate", () => {
  beforeEach(() => vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse(201, { data: METER }))));
  afterEach(() => vi.unstubAllGlobals());

  it("POSTs to /api/v1/meters with correct payload", async () => {
    await metersControllerCreate({ name: "Compressor Hours", unitOfMeasure: "hours", type: "MANUAL", siteId: "site-1" });
    const [url, opts] = vi.mocked(globalThis.fetch).mock.calls[0] as [string, RequestInit];
    expect(url).toMatch(/\/api\/v1\/meters$/);
    expect(opts.method?.toUpperCase()).toBe("POST");
    const body = JSON.parse(opts.body as string);
    expect(body.name).toBe("Compressor Hours");
    expect(body.unitOfMeasure).toBe("hours");
    expect(body.type).toBe("MANUAL");
  });
});

describe("metersControllerSubmitReading", () => {
  beforeEach(() =>
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(
      jsonResponse(201, { data: { id: "reading-1", meterId: "meter-1", value: 1425.5 } })
    ))
  );
  afterEach(() => vi.unstubAllGlobals());

  it("POSTs reading to /api/v1/meters/:id/readings", async () => {
    await metersControllerSubmitReading("meter-1", { value: 1425.5, source: "MANUAL" });
    const [url, opts] = vi.mocked(globalThis.fetch).mock.calls[0] as [string, RequestInit];
    expect(url).toMatch(/\/api\/v1\/meters\/meter-1\/readings$/);
    expect(opts.method?.toUpperCase()).toBe("POST");
    expect(JSON.parse(opts.body as string).value).toBe(1425.5);
  });

  it("sends source field when provided", async () => {
    await metersControllerSubmitReading("meter-1", { value: 100, source: "API" });
    const [, opts] = vi.mocked(globalThis.fetch).mock.calls[0] as [string, RequestInit];
    expect(JSON.parse(opts.body as string).source).toBe("API");
  });
});

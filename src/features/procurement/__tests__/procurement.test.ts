/**
 * HTTP-layer tests for procurement (purchase order) API functions.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

const mockAuthState = { accessToken: "at-test", refreshToken: "rt-test", userId: "u1", setTokens: vi.fn(), logout: vi.fn() };
const mockSiteState = { activeSiteId: "site-1" };

vi.mock("@/stores/authStore", () => ({ useAuthStore: { getState: () => mockAuthState } }));
vi.mock("@/stores/siteStore", () => ({ useSiteStore: { getState: () => mockSiteState } }));

import {
  procurementControllerCreate,
  procurementControllerFindAll,
  procurementControllerSubmit,
  procurementControllerApprove,
  procurementControllerReceive,
} from "@/lib/api/generated/procurement/procurement";

function jsonResponse(status: number, body: unknown) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

const PO = {
  id: "po-1",
  poNumber: "PO-2026-001",
  status: "draft",
  vendorId: "vendor-1",
  items: [{ id: "item-1", partId: "part-1", quantityOrdered: 10, unitCost: 5.99 }],
  createdAt: "2026-01-01T00:00:00Z",
};

describe("procurementControllerFindAll", () => {
  beforeEach(() => vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse(200, { data: [PO], total: 1 }))));
  afterEach(() => vi.unstubAllGlobals());

  it("GETs /api/v1/procurement/purchase-orders", async () => {
    await procurementControllerFindAll();
    const [url, opts] = vi.mocked(globalThis.fetch).mock.calls[0] as [string, RequestInit];
    expect(url).toMatch(/\/api\/v1\/procurement\/purchase-orders/);
    expect((opts.method ?? "GET").toUpperCase()).toBe("GET");
  });
});

describe("procurementControllerCreate", () => {
  beforeEach(() => vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse(201, { data: PO }))));
  afterEach(() => vi.unstubAllGlobals());

  it("POSTs to /api/v1/procurement/purchase-orders with vendorId and items", async () => {
    await procurementControllerCreate({
      vendorId: "vendor-1",
      items: [{ partId: "part-1", quantityOrdered: 10, unitCost: 5.99 }],
    });
    const [url, opts] = vi.mocked(globalThis.fetch).mock.calls[0] as [string, RequestInit];
    expect(url).toMatch(/\/api\/v1\/procurement\/purchase-orders$/);
    expect(opts.method?.toUpperCase()).toBe("POST");
    const body = JSON.parse(opts.body as string);
    expect(body.vendorId).toBe("vendor-1");
    expect(body.items).toHaveLength(1);
  });
});

describe("procurementControllerSubmit", () => {
  beforeEach(() =>
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse(200, { data: { ...PO, status: "pending_approval" } })))
  );
  afterEach(() => vi.unstubAllGlobals());

  it("POSTs to /api/v1/procurement/purchase-orders/:id/submit", async () => {
    await procurementControllerSubmit("po-1");
    const [url, opts] = vi.mocked(globalThis.fetch).mock.calls[0] as [string, RequestInit];
    expect(url).toMatch(/\/api\/v1\/procurement\/purchase-orders\/po-1\/submit/);
    expect(opts.method?.toUpperCase()).toBe("POST");
  });
});

describe("procurementControllerApprove", () => {
  beforeEach(() =>
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse(200, { data: { ...PO, status: "approved" } })))
  );
  afterEach(() => vi.unstubAllGlobals());

  it("POSTs to /api/v1/procurement/purchase-orders/:id/approve", async () => {
    await procurementControllerApprove("po-1");
    const [url, opts] = vi.mocked(globalThis.fetch).mock.calls[0] as [string, RequestInit];
    expect(url).toMatch(/\/api\/v1\/procurement\/purchase-orders\/po-1\/approve/);
    expect(opts.method?.toUpperCase()).toBe("POST");
  });
});

describe("procurementControllerReceive", () => {
  beforeEach(() =>
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse(200, { data: { ...PO, status: "received" } })))
  );
  afterEach(() => vi.unstubAllGlobals());

  it("POSTs to /api/v1/procurement/purchase-orders/:id/receive with locationId and items", async () => {
    await procurementControllerReceive("po-1", {
      locationId: "loc-1",
      items: [{ itemId: "item-1", quantityReceived: 10 }],
    });
    const [url, opts] = vi.mocked(globalThis.fetch).mock.calls[0] as [string, RequestInit];
    expect(url).toMatch(/\/api\/v1\/procurement\/purchase-orders\/po-1\/receive/);
    expect(opts.method?.toUpperCase()).toBe("POST");
    const body = JSON.parse(opts.body as string);
    expect(body.locationId).toBe("loc-1");
    expect(body.items[0].quantityReceived).toBe(10);
  });
});

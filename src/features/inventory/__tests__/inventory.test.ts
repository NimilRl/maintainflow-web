/**
 * HTTP-layer tests for inventory transactions, transfer, and restock adjustment API functions.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

const mockAuthState = { accessToken: "at-test", refreshToken: "rt-test", userId: "u1", setTokens: vi.fn(), logout: vi.fn() };
const mockSiteState = { activeSiteId: "site-1" };

vi.mock("@/stores/authStore", () => ({ useAuthStore: { getState: () => mockAuthState } }));
vi.mock("@/stores/siteStore", () => ({ useSiteStore: { getState: () => mockSiteState } }));

import {
  inventoryControllerGetTransactions,
  inventoryControllerTransfer,
  inventoryControllerAdjustInventory,
} from "@/lib/api/generated/inventory/inventory";

function jsonResponse(status: number, body: unknown) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

const TX = [
  { id: "tx-1", type: "TRANSFER", quantity: 5, partId: "part-1", createdAt: "2026-01-01T00:00:00Z" },
];

describe("inventoryControllerGetTransactions", () => {
  beforeEach(() => vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse(200, { data: TX }))));
  afterEach(() => vi.unstubAllGlobals());

  it("GETs /api/v1/inventory/transactions", async () => {
    await inventoryControllerGetTransactions();
    const [url, opts] = vi.mocked(globalThis.fetch).mock.calls[0] as [string, RequestInit];
    expect(url).toMatch(/\/api\/v1\/inventory\/transactions/);
    expect((opts.method ?? "GET").toUpperCase()).toBe("GET");
  });
});

describe("inventoryControllerTransfer", () => {
  beforeEach(() =>
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse(201, { data: TX[0] })))
  );
  afterEach(() => vi.unstubAllGlobals());

  it("POSTs to /api/v1/inventory/transfer", async () => {
    await inventoryControllerTransfer({
      partId: "part-1",
      fromLocationId: "loc-a",
      toLocationId: "loc-b",
      quantity: 5,
    });
    const [url, opts] = vi.mocked(globalThis.fetch).mock.calls[0] as [string, RequestInit];
    expect(url).toMatch(/\/api\/v1\/inventory\/transfer/);
    expect(opts.method?.toUpperCase()).toBe("POST");
    const body = JSON.parse(opts.body as string);
    expect(body.quantity).toBe(5);
    expect(body.fromLocationId).toBe("loc-a");
  });
});

describe("inventoryControllerAdjustInventory", () => {
  beforeEach(() =>
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse(200, { data: { ...TX[0], quantity: 10 } })))
  );
  afterEach(() => vi.unstubAllGlobals());

  it("POSTs to /api/v1/inventory/:id/adjust", async () => {
    await inventoryControllerAdjustInventory("part-1", { locationId: "loc-a", quantity: 10 });
    const [url, opts] = vi.mocked(globalThis.fetch).mock.calls[0] as [string, RequestInit];
    expect(url).toMatch(/\/api\/v1\/inventory\/parts\/part-1\/adjust/);
    expect(opts.method?.toUpperCase()).toBe("POST");
    expect(JSON.parse(opts.body as string).quantity).toBe(10);
  });

  it("POSTs to /api/v1/inventory/:id/adjust with restock receipt, unitCost and referenceId", async () => {
    await inventoryControllerAdjustInventory("part-1", {
      locationId: "loc-a",
      quantity: 25,
      type: "receipt",
      unitCost: 14.5,
      referenceId: "PO-2026-089",
      notes: "Received shipment",
    });
    const [url, opts] = vi.mocked(globalThis.fetch).mock.calls[0] as [string, RequestInit];
    expect(url).toMatch(/\/api\/v1\/inventory\/parts\/part-1\/adjust/);
    expect(opts.method?.toUpperCase()).toBe("POST");
    const body = JSON.parse(opts.body as string);
    expect(body.quantity).toBe(25);
    expect(body.type).toBe("receipt");
    expect(body.unitCost).toBe(14.5);
    expect(body.referenceId).toBe("PO-2026-089");
  });
});

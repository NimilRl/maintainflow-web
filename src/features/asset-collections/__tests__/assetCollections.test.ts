/**
 * HTTP-layer tests for asset-collections API functions.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

const mockAuthState = { accessToken: "at-test", refreshToken: "rt-test", userId: "u1", setTokens: vi.fn(), logout: vi.fn() };
const mockSiteState = { activeSiteId: "site-1" };

vi.mock("@/stores/authStore", () => ({ useAuthStore: { getState: () => mockAuthState } }));
vi.mock("@/stores/siteStore", () => ({ useSiteStore: { getState: () => mockSiteState } }));

import {
  assetCollectionsControllerFindAll,
  assetCollectionsControllerCreate,
  assetCollectionsControllerUpdate,
  assetCollectionsControllerRemove,
  assetCollectionsControllerAddItem,
  assetCollectionsControllerRemoveItem,
} from "@/lib/api/generated/asset-collections/asset-collections";

function jsonResponse(status: number, body: unknown) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

const COLLECTION = { id: "col-1", name: "HVAC Units", tenantId: "t1", items: [] };

describe("assetCollectionsControllerFindAll", () => {
  beforeEach(() =>
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse(200, { data: [COLLECTION] })))
  );
  afterEach(() => vi.unstubAllGlobals());

  it("GETs /api/v1/asset-collections", async () => {
    await assetCollectionsControllerFindAll();
    const [url, opts] = vi.mocked(globalThis.fetch).mock.calls[0] as [string, RequestInit];
    expect(url).toMatch(/\/api\/v1\/asset-collections$/);
    expect((opts.method ?? "GET").toUpperCase()).toBe("GET");
  });
});

describe("assetCollectionsControllerCreate", () => {
  beforeEach(() =>
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse(201, { data: COLLECTION })))
  );
  afterEach(() => vi.unstubAllGlobals());

  it("POSTs to /api/v1/asset-collections with name", async () => {
    await assetCollectionsControllerCreate({ name: "HVAC Units" });
    const [url, opts] = vi.mocked(globalThis.fetch).mock.calls[0] as [string, RequestInit];
    expect(url).toMatch(/\/api\/v1\/asset-collections$/);
    expect(opts.method?.toUpperCase()).toBe("POST");
    expect(JSON.parse(opts.body as string).name).toBe("HVAC Units");
  });
});

describe("assetCollectionsControllerUpdate", () => {
  beforeEach(() =>
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse(200, { data: { ...COLLECTION, name: "Updated" } })))
  );
  afterEach(() => vi.unstubAllGlobals());

  it("PATCHes /api/v1/asset-collections/:id", async () => {
    await assetCollectionsControllerUpdate("col-1", { name: "Updated" });
    const [url, opts] = vi.mocked(globalThis.fetch).mock.calls[0] as [string, RequestInit];
    expect(url).toMatch(/\/api\/v1\/asset-collections\/col-1/);
    expect(opts.method?.toUpperCase()).toBe("PATCH");
  });
});

describe("assetCollectionsControllerRemove", () => {
  beforeEach(() =>
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status: 204 })))
  );
  afterEach(() => vi.unstubAllGlobals());

  it("DELETEs /api/v1/asset-collections/:id", async () => {
    await assetCollectionsControllerRemove("col-1");
    const [url, opts] = vi.mocked(globalThis.fetch).mock.calls[0] as [string, RequestInit];
    expect(url).toMatch(/\/api\/v1\/asset-collections\/col-1/);
    expect(opts.method?.toUpperCase()).toBe("DELETE");
  });
});

describe("assetCollectionsControllerAddItem", () => {
  beforeEach(() =>
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse(201, { data: { ...COLLECTION, items: [{ assetId: "asset-1" }] } })))
  );
  afterEach(() => vi.unstubAllGlobals());

  it("POSTs to /api/v1/asset-collections/:id/items with assetId", async () => {
    await assetCollectionsControllerAddItem("col-1", { assetId: "asset-1" });
    const [url, opts] = vi.mocked(globalThis.fetch).mock.calls[0] as [string, RequestInit];
    expect(url).toMatch(/\/api\/v1\/asset-collections\/col-1\/items/);
    expect(opts.method?.toUpperCase()).toBe("POST");
    expect(JSON.parse(opts.body as string).assetId).toBe("asset-1");
  });
});

describe("assetCollectionsControllerRemoveItem", () => {
  beforeEach(() =>
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status: 204 })))
  );
  afterEach(() => vi.unstubAllGlobals());

  it("DELETEs /api/v1/asset-collections/:id/items/:assetId", async () => {
    await assetCollectionsControllerRemoveItem("col-1", "asset-1");
    const [url, opts] = vi.mocked(globalThis.fetch).mock.calls[0] as [string, RequestInit];
    expect(url).toMatch(/\/api\/v1\/asset-collections\/col-1\/items\/asset-1/);
    expect(opts.method?.toUpperCase()).toBe("DELETE");
  });
});

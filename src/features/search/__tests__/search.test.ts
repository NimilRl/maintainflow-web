/**
 * HTTP-layer tests for global search API function.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

const mockAuthState = { accessToken: "at-test", refreshToken: "rt-test", userId: "u1", setTokens: vi.fn(), logout: vi.fn() };
const mockSiteState = { activeSiteId: "site-1" };

vi.mock("@/stores/authStore", () => ({ useAuthStore: { getState: () => mockAuthState } }));
vi.mock("@/stores/siteStore", () => ({ useSiteStore: { getState: () => mockSiteState } }));

import { searchControllerSearch } from "@/lib/api/generated/search/search";

function jsonResponse(status: number, body: unknown) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

const SEARCH_RESPONSE = {
  query: "pump",
  page: 1,
  limit: 20,
  totalHits: 2,
  totalPages: 1,
  countsByType: { asset: 1, work_order: 1 },
  results: [
    { id: "a-1", type: "asset", title: "Pump A", subtitle: "ASSET-001", score: 0.9 },
    { id: "wo-1", type: "work_order", title: "Inspect Pump A", subtitle: "WO-2026-001", score: 0.7 },
  ],
};

describe("searchControllerSearch", () => {
  beforeEach(() =>
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse(200, { data: SEARCH_RESPONSE })))
  );
  afterEach(() => vi.unstubAllGlobals());

  it("GETs /api/v1/search with q param", async () => {
    await searchControllerSearch({ q: "pump" });
    const [url, opts] = vi.mocked(globalThis.fetch).mock.calls[0] as [string, RequestInit];
    expect(url).toMatch(/\/api\/v1\/search/);
    expect(url).toMatch(/q=pump/);
    expect((opts.method ?? "GET").toUpperCase()).toBe("GET");
  });

  it("passes type and siteId filters", async () => {
    await searchControllerSearch({ q: "pump", type: "asset", siteId: "site-1" });
    const [url] = vi.mocked(globalThis.fetch).mock.calls[0] as [string, RequestInit];
    expect(url).toMatch(/type=asset/);
    expect(url).toMatch(/siteId=site-1/);
  });

  it("passes page and limit params", async () => {
    await searchControllerSearch({ q: "pump", page: 2, limit: 10 });
    const [url] = vi.mocked(globalThis.fetch).mock.calls[0] as [string, RequestInit];
    expect(url).toMatch(/page=2/);
    expect(url).toMatch(/limit=10/);
  });
});

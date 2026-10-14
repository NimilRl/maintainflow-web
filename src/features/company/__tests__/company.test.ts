/**
 * HTTP-layer tests for company profile API functions.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

const mockAuthState = { accessToken: "at-test", refreshToken: "rt-test", userId: "u1", setTokens: vi.fn(), logout: vi.fn() };
const mockSiteState = { activeSiteId: "site-1" };

vi.mock("@/stores/authStore", () => ({ useAuthStore: { getState: () => mockAuthState } }));
vi.mock("@/stores/siteStore", () => ({ useSiteStore: { getState: () => mockSiteState } }));

import {
  companyControllerGetProfile,
  companyControllerUpdateProfile,
} from "@/lib/api/generated/company/company";

function jsonResponse(status: number, body: unknown) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

const PROFILE = {
  id: "tenant-1",
  name: "Acme Facilities",
  slug: "acme",
  plan: "pro",
  defaultTimezone: "America/New_York",
  defaultLocale: "en-US",
};

describe("companyControllerGetProfile", () => {
  beforeEach(() =>
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse(200, { data: PROFILE })))
  );
  afterEach(() => vi.unstubAllGlobals());

  it("GETs /api/v1/company", async () => {
    await companyControllerGetProfile();
    const [url, opts] = vi.mocked(globalThis.fetch).mock.calls[0] as [string, RequestInit];
    expect(url).toMatch(/\/api\/v1\/company$/);
    expect((opts.method ?? "GET").toUpperCase()).toBe("GET");
  });
});

describe("companyControllerUpdateProfile", () => {
  beforeEach(() =>
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse(200, { data: { ...PROFILE, name: "Updated Corp" } })))
  );
  afterEach(() => vi.unstubAllGlobals());

  it("PATCHes /api/v1/company with updated fields", async () => {
    await companyControllerUpdateProfile({ name: "Updated Corp", brandColor: "#336699" });
    const [url, opts] = vi.mocked(globalThis.fetch).mock.calls[0] as [string, RequestInit];
    expect(url).toMatch(/\/api\/v1\/company$/);
    expect(opts.method?.toUpperCase()).toBe("PATCH");
    const body = JSON.parse(opts.body as string);
    expect(body.name).toBe("Updated Corp");
    expect(body.brandColor).toBe("#336699");
  });
});

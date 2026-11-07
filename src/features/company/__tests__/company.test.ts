/**
 * @file company.test.ts
 * @description HTTP-layer and schema unit tests for company profile and settings.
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
import {
  companySchema,
  TIMEZONE_OPTIONS,
  LOCALE_OPTIONS,
  INDUSTRIAL_COLOR_PRESETS,
} from "../types";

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

describe("companySchema validation", () => {
  it("accepts valid company form data", () => {
    const valid = {
      name: "MaintainFlow Heavy Industries",
      logoUrl: "https://cdn.example.com/logo.png",
      brandColor: "#2563EB",
      defaultTimezone: "America/Chicago",
      defaultLocale: "en-US",
    };
    const result = companySchema.safeParse(valid);
    expect(result.success).toBe(true);
  });

  it("accepts empty optional logoUrl and brandColor", () => {
    const valid = {
      name: "Acme Corp",
      logoUrl: "",
      brandColor: "",
      defaultTimezone: "UTC",
      defaultLocale: "en-US",
    };
    const result = companySchema.safeParse(valid);
    expect(result.success).toBe(true);
  });

  it("rejects invalid brand color format", () => {
    const invalid = {
      name: "Acme Corp",
      brandColor: "not-a-color",
      defaultTimezone: "UTC",
      defaultLocale: "en-US",
    };
    const result = companySchema.safeParse(invalid);
    expect(result.success).toBe(false);
  });

  it("rejects empty organization name", () => {
    const invalid = {
      name: "",
      defaultTimezone: "UTC",
      defaultLocale: "en-US",
    };
    const result = companySchema.safeParse(invalid);
    expect(result.success).toBe(false);
  });
});

describe("Company Presets", () => {
  it("provides timezone options with UTC offsets", () => {
    expect(TIMEZONE_OPTIONS.length).toBeGreaterThan(10);
    const ny = TIMEZONE_OPTIONS.find((t) => t.value === "America/New_York");
    expect(ny).toBeDefined();
    expect(ny?.offset).toBe("UTC-05:00");
  });

  it("provides supported locale options", () => {
    expect(LOCALE_OPTIONS.length).toBeGreaterThan(5);
    const enUs = LOCALE_OPTIONS.find((l) => l.value === "en-US");
    expect(enUs).toBeDefined();
    expect(enUs?.flag).toBe("🇺🇸");
  });

  it("provides industrial color presets with MaintainFlow Blue", () => {
    expect(INDUSTRIAL_COLOR_PRESETS.length).toBeGreaterThan(5);
    const blue = INDUSTRIAL_COLOR_PRESETS.find((c) => c.hex === "#2563EB");
    expect(blue).toBeDefined();
    expect(blue?.name).toBe("MaintainFlow Blue");
  });
});

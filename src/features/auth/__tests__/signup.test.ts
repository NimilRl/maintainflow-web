/**
 * HTTP-layer tests for auth signup API functions.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

const mockAuthState = {
  accessToken: "at-test",
  refreshToken: "rt-test",
  userId: "u1",
  setTokens: vi.fn(),
  setAuth: vi.fn(),
  logout: vi.fn(),
};
const mockSiteState = { activeSiteId: "site-1", setSites: vi.fn() };

vi.mock("@/stores/authStore", () => ({
  useAuthStore: { getState: () => mockAuthState },
}));
vi.mock("@/stores/siteStore", () => ({
  useSiteStore: { getState: () => mockSiteState },
}));

import { authControllerSignup } from "@/lib/api/generated/auth/auth";

function jsonResponse(status: number, body: unknown) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

const SIGNUP_RESPONSE = {
  user: {
    id: "usr-admin-1",
    email: "admin@acme.com",
    firstName: "Alice",
    lastName: "Smith",
    status: "active",
    avatarUrl: null,
    phone: null,
  },
  company: {
    id: "comp-1",
    name: "Acme Industrial",
    slug: "acme-industrial",
  },
  defaultSite: {
    id: "site-default-1",
    name: "Main Facility",
    timezone: "America/Detroit",
  },
  accessToken: "new-access-token",
  refreshToken: "new-refresh-token",
};

describe("authControllerSignup", () => {
  beforeEach(() => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(jsonResponse(201, { data: SIGNUP_RESPONSE }))
    );
  });
  afterEach(() => vi.unstubAllGlobals());

  it("POSTs to /api/v1/auth/signup with SignupDto", async () => {
    await authControllerSignup({
      email: "admin@acme.com",
      password: "securepassword123",
      firstName: "Alice",
      lastName: "Smith",
      companyName: "Acme Industrial",
      siteName: "Main Facility",
      timezone: "America/Detroit",
    });

    const [url, opts] = vi.mocked(globalThis.fetch).mock.calls[0] as [
      string,
      RequestInit,
    ];
    expect(url).toMatch(/\/api\/v1\/auth\/signup$/);
    expect((opts.method ?? "GET").toUpperCase()).toBe("POST");

    const body = JSON.parse(opts.body as string);
    expect(body.email).toBe("admin@acme.com");
    expect(body.companyName).toBe("Acme Industrial");
    expect(body.firstName).toBe("Alice");
    expect(body.lastName).toBe("Smith");
    expect(body.siteName).toBe("Main Facility");
    expect(body.timezone).toBe("America/Detroit");
  });

  it("sends public request without requiring existing Authorization header", async () => {
    await authControllerSignup({
      email: "newuser@corp.com",
      password: "password12345",
      firstName: "Bob",
      lastName: "Builder",
      companyName: "Builder Corp",
    });

    const [, opts] = vi.mocked(globalThis.fetch).mock.calls[0] as [
      string,
      RequestInit,
    ];
    const headers = opts.headers as Record<string, string>;
    expect(headers["Content-Type"]).toBe("application/json");
  });
});

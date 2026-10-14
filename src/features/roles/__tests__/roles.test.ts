/**
 * HTTP-layer tests for roles API functions.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

const mockAuthState = { accessToken: "at-test", refreshToken: "rt-test", userId: "u1", setTokens: vi.fn(), logout: vi.fn() };
const mockSiteState = { activeSiteId: "site-1" };

vi.mock("@/stores/authStore", () => ({ useAuthStore: { getState: () => mockAuthState } }));
vi.mock("@/stores/siteStore", () => ({ useSiteStore: { getState: () => mockSiteState } }));

import {
  rolesControllerGetRoles,
  rolesControllerCreateRole,
  rolesControllerUpdateRole,
  rolesControllerDeleteRole,
} from "@/lib/api/generated/roles/roles";

function jsonResponse(status: number, body: unknown) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

const ROLE = { id: "role-1", name: "Field Supervisor", isSystemRole: false, rolePermissions: [] };

describe("rolesControllerGetRoles", () => {
  beforeEach(() =>
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse(200, { data: [ROLE] })))
  );
  afterEach(() => vi.unstubAllGlobals());

  it("GETs /api/v1/roles", async () => {
    await rolesControllerGetRoles();
    const [url, opts] = vi.mocked(globalThis.fetch).mock.calls[0] as [string, RequestInit];
    expect(url).toMatch(/\/api\/v1\/roles$/);
    expect((opts.method ?? "GET").toUpperCase()).toBe("GET");
  });
});

describe("rolesControllerCreateRole", () => {
  beforeEach(() =>
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse(201, { data: ROLE })))
  );
  afterEach(() => vi.unstubAllGlobals());

  it("POSTs to /api/v1/roles with name", async () => {
    await rolesControllerCreateRole({ name: "Field Supervisor" });
    const [url, opts] = vi.mocked(globalThis.fetch).mock.calls[0] as [string, RequestInit];
    expect(url).toMatch(/\/api\/v1\/roles$/);
    expect(opts.method?.toUpperCase()).toBe("POST");
    expect(JSON.parse(opts.body as string).name).toBe("Field Supervisor");
  });
});

describe("rolesControllerUpdateRole", () => {
  beforeEach(() =>
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse(200, { data: { ...ROLE, name: "Updated" } })))
  );
  afterEach(() => vi.unstubAllGlobals());

  it("PATCHes /api/v1/roles/:id", async () => {
    await rolesControllerUpdateRole("role-1", { name: "Updated" });
    const [url, opts] = vi.mocked(globalThis.fetch).mock.calls[0] as [string, RequestInit];
    expect(url).toMatch(/\/api\/v1\/roles\/role-1/);
    expect(opts.method?.toUpperCase()).toBe("PATCH");
  });
});

describe("rolesControllerDeleteRole", () => {
  beforeEach(() =>
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status: 204 })))
  );
  afterEach(() => vi.unstubAllGlobals());

  it("DELETEs /api/v1/roles/:id", async () => {
    await rolesControllerDeleteRole("role-1");
    const [url, opts] = vi.mocked(globalThis.fetch).mock.calls[0] as [string, RequestInit];
    expect(url).toMatch(/\/api\/v1\/roles\/role-1/);
    expect(opts.method?.toUpperCase()).toBe("DELETE");
  });
});

/**
 * HTTP-layer tests for teams API functions.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

const mockAuthState = { accessToken: "at-test", refreshToken: "rt-test", userId: "u1", setTokens: vi.fn(), logout: vi.fn() };
const mockSiteState = { activeSiteId: "site-1" };

vi.mock("@/stores/authStore", () => ({ useAuthStore: { getState: () => mockAuthState } }));
vi.mock("@/stores/siteStore", () => ({ useSiteStore: { getState: () => mockSiteState } }));

import {
  teamsControllerCreate,
  teamsControllerUpdate,
  teamsControllerRemove,
} from "@/lib/api/generated/teams/teams";

function jsonResponse(status: number, body: unknown) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

const TEAM = { id: "team-1", name: "Electricals", members: [], createdAt: "2026-01-01T00:00:00Z" };

describe("teamsControllerCreate", () => {
  beforeEach(() => vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse(201, TEAM))));
  afterEach(() => vi.unstubAllGlobals());

  it("POSTs to /api/v1/teams with name", async () => {
    await teamsControllerCreate({ name: "Electricals" });
    const fetchMock = vi.mocked(globalThis.fetch);
    const [url, opts] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toMatch(/\/api\/v1\/teams$/);
    expect(opts.method?.toUpperCase()).toBe("POST");
    expect(JSON.parse(opts.body as string).name).toBe("Electricals");
  });
});

describe("teamsControllerUpdate", () => {
  beforeEach(() => vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse(200, { ...TEAM, name: "Electrical Crew" }))));
  afterEach(() => vi.unstubAllGlobals());

  it("PATCHes /api/v1/teams/:id", async () => {
    await teamsControllerUpdate("team-1", { name: "Electrical Crew" });
    const [url, opts] = vi.mocked(globalThis.fetch).mock.calls[0] as [string, RequestInit];
    expect(url).toMatch(/\/api\/v1\/teams\/team-1/);
    expect(opts.method?.toUpperCase()).toBe("PATCH");
  });
});

describe("teamsControllerRemove", () => {
  beforeEach(() => vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status: 204 }))));
  afterEach(() => vi.unstubAllGlobals());

  it("DELETEs /api/v1/teams/:id", async () => {
    await teamsControllerRemove("team-1");
    const [url, opts] = vi.mocked(globalThis.fetch).mock.calls[0] as [string, RequestInit];
    expect(url).toMatch(/\/api\/v1\/teams\/team-1/);
    expect(opts.method?.toUpperCase()).toBe("DELETE");
  });
});

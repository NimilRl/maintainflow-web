/**
 * Unit tests for the users module API calls.
 * Mocks at the HTTP layer (globalThis.fetch) using example responses from the spec.
 * Covers: invite, suspend, reactivate, deleteUser, resendInvite, cancelInvite.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

// ─── Store mocks ──────────────────────────────────────────────────────────────
const mockAuthState = {
  accessToken: "at-test",
  refreshToken: "rt-test",
  userId: "user-me",
  setTokens: vi.fn(),
  logout: vi.fn(),
};

const mockSiteState = { activeSiteId: "site-abc" };

vi.mock("@/stores/authStore", () => ({
  useAuthStore: { getState: () => mockAuthState },
}));

vi.mock("@/stores/siteStore", () => ({
  useSiteStore: { getState: () => mockSiteState },
}));

import {
  usersControllerInvite,
  usersControllerSuspend,
  usersControllerReactivate,
  usersControllerDeleteUser,
  usersControllerResendInvite,
  usersControllerDeleteInvite,
} from "@/lib/api/generated/users/users";

// ─── Helpers ──────────────────────────────────────────────────────────────────

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

const INVITE_RESPONSE = {
  id: "user-new",
  email: "alice@example.com",
  firstName: "Alice",
  lastName: "Smith",
  status: "invited",
  createdAt: "2025-01-01T00:00:00Z",
};

const ACTION_RESPONSE = { message: "Action completed successfully" };

// ─── invite ───────────────────────────────────────────────────────────────────

describe("usersControllerInvite", () => {
  beforeEach(() =>
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse(201, INVITE_RESPONSE)))
  );
  afterEach(() => vi.unstubAllGlobals());

  it("POSTs to /api/v1/users/invite and returns the new user", async () => {
    const result = await usersControllerInvite({
      email: "alice@example.com",
      firstName: "Alice",
      lastName: "Smith",
      roleId: "role-1",
      siteId: "site-abc",
    });

    const fetchMock = vi.mocked(globalThis.fetch);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toContain("/api/v1/users/invite");
    expect(init.method).toBe("POST");
    expect(JSON.parse(init.body as string)).toMatchObject({
      email: "alice@example.com",
      siteId: "site-abc",
    });
    expect((result as unknown as typeof INVITE_RESPONSE).email).toBe("alice@example.com");
  });

  it("sends siteId as a single string (not an array)", async () => {
    await usersControllerInvite({
      email: "bob@example.com",
      firstName: "Bob",
      lastName: "Jones",
      roleId: "role-1",
      siteId: "site-xyz",
    });
    const body = JSON.parse(
      (vi.mocked(globalThis.fetch).mock.calls[0] as [string, RequestInit])[1]
        .body as string
    );
    expect(typeof body.siteId).toBe("string");
    expect(Array.isArray(body.siteId)).toBe(false);
  });
});

// ─── suspend ──────────────────────────────────────────────────────────────────

describe("usersControllerSuspend", () => {
  beforeEach(() =>
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse(200, ACTION_RESPONSE)))
  );
  afterEach(() => vi.unstubAllGlobals());

  it("POSTs to /api/v1/users/:id/suspend", async () => {
    await usersControllerSuspend("user-42");
    const [url, init] = (vi.mocked(globalThis.fetch).mock.calls[0] as [string, RequestInit]);
    expect(url).toContain("/users/user-42/suspend");
    expect(init.method).toBe("POST");
  });
});

// ─── reactivate ───────────────────────────────────────────────────────────────

describe("usersControllerReactivate", () => {
  beforeEach(() =>
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse(200, ACTION_RESPONSE)))
  );
  afterEach(() => vi.unstubAllGlobals());

  it("POSTs to /api/v1/users/:id/reactivate", async () => {
    await usersControllerReactivate("user-42");
    const [url, init] = (vi.mocked(globalThis.fetch).mock.calls[0] as [string, RequestInit]);
    expect(url).toContain("/users/user-42/reactivate");
    expect(init.method).toBe("POST");
  });
});

// ─── deleteUser ───────────────────────────────────────────────────────────────

describe("usersControllerDeleteUser", () => {
  beforeEach(() =>
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status: 204 })))
  );
  afterEach(() => vi.unstubAllGlobals());

  it("DELETEs /api/v1/users/:id", async () => {
    await usersControllerDeleteUser("user-42");
    const [url, init] = (vi.mocked(globalThis.fetch).mock.calls[0] as [string, RequestInit]);
    expect(url).toContain("/users/user-42");
    expect(init.method).toBe("DELETE");
  });
});

// ─── resendInvite ─────────────────────────────────────────────────────────────

describe("usersControllerResendInvite", () => {
  beforeEach(() =>
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse(200, ACTION_RESPONSE)))
  );
  afterEach(() => vi.unstubAllGlobals());

  it("POSTs to /api/v1/users/invitations/:id/resend", async () => {
    await usersControllerResendInvite("inv-7");
    const [url, init] = (vi.mocked(globalThis.fetch).mock.calls[0] as [string, RequestInit]);
    expect(url).toContain("inv-7");
    expect(url).toContain("resend");
    expect(init.method).toBe("POST");
  });
});

// ─── cancelInvite ─────────────────────────────────────────────────────────────

describe("usersControllerDeleteInvite", () => {
  beforeEach(() =>
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status: 204 })))
  );
  afterEach(() => vi.unstubAllGlobals());

  it("DELETEs /api/v1/users/invitations/:id", async () => {
    await usersControllerDeleteInvite("inv-7");
    const [url, init] = (vi.mocked(globalThis.fetch).mock.calls[0] as [string, RequestInit]);
    expect(url).toContain("inv-7");
    expect(init.method).toBe("DELETE");
  });
});

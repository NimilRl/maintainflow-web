/**
 * @file meFetchStub.ts
 * @description Test helper: replaces global fetch so GET /auth/me answers from a per-facility map and every
 * other request is recorded (and answered 500). Nothing here touches the real API.
 */
import { vi } from "vitest";
import { useAuthStore } from "@/stores/authStore";
import { useSiteStore } from "@/stores/siteStore";

export type MeReply =
  | { status: 200; activePermissions?: unknown }
  | { status: number }
  | "pending";

export interface FetchRecord {
  url: string;
  siteId: string | null;
}

export function baseMe(extra: Record<string, unknown> = {}) {
  return {
    id: "u1",
    tenantId: "t1",
    email: "tech@example.com",
    firstName: "Tess",
    lastName: "Tech",
    status: "active",
    createdAt: "2026-01-01T00:00:00Z",
    siteAccess: [],
    ...extra,
  };
}

/** Installs the stub. `replies` maps X-Site-Id -> reply for /auth/me. Returns the call log. */
export function installMeFetch(replies: Record<string, MeReply>) {
  const calls: FetchRecord[] = [];
  const impl = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    const headers = (init?.headers ?? {}) as Record<string, string>;
    const siteId = headers["X-Site-Id"] ?? null;
    calls.push({ url, siteId });
    if (url.includes("/auth/me")) {
      const reply = replies[siteId ?? ""] ?? { status: 200 };
      if (reply === "pending") return new Promise<Response>(() => {});
      if (reply.status !== 200) {
        return Promise.resolve(new Response(JSON.stringify({ message: "boom" }), { status: reply.status }));
      }
      const perms = "activePermissions" in reply ? { activePermissions: reply.activePermissions } : {};
      return Promise.resolve(
        new Response(JSON.stringify({ data: baseMe(perms), request_id: "r" }), { status: 200 })
      );
    }
    return Promise.resolve(new Response(JSON.stringify({ message: "unexpected" }), { status: 500 }));
  });
  vi.stubGlobal("fetch", impl);
  return { calls, meCalls: () => calls.filter((c) => c.url.includes("/auth/me")), otherCalls: () => calls.filter((c) => !c.url.includes("/auth/me")) };
}

/** Logged-in session with an access token already in memory (no refresh round trip). */
export function signIn(role: "technician" | "admin" = "technician", siteId: string | null = "site-a") {
  useAuthStore.setState({
    accessToken: "token",
    refreshToken: "refresh",
    userId: "u1",
    isAuthenticated: true,
    isLoading: false,
    user: {
      id: "u1",
      email: "tech@example.com",
      firstName: "Tess",
      lastName: "Tech",
      tenantId: "t1",
      role,
      accountType: "Full User",
    },
  });
  useSiteStore.setState({ activeSiteId: siteId, sites: [] });
}

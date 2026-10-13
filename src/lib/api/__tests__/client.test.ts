/**
 * Unit tests for client.ts — refresh serialisation, token replacement,
 * error parser, and 204 handling.
 *
 * Strategy: mock the Zustand store getState() calls and globalThis.fetch so we
 * can test the HTTP layer in isolation without a browser or Next.js runtime.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import type { Mock } from "vitest";

// ─── Store mocks ──────────────────────────────────────────────────────────────

const mockAuthState = {
  accessToken: "at-initial",
  refreshToken: "rt-initial",
  userId: null as string | null,
  setTokens: vi.fn(),
  logout: vi.fn(),
};

const mockSiteState = {
  activeSiteId: "site-123",
};

vi.mock("@/stores/authStore", () => ({
  useAuthStore: {
    getState: () => mockAuthState,
  },
}));

vi.mock("@/stores/siteStore", () => ({
  useSiteStore: {
    getState: () => mockSiteState,
  },
}));

// Import after mocks so the module picks up our stubs
import { customInstance, ApiError, parseErrorResponse, ERROR_MESSAGES, getErrorMessage } from "../client";

// Helper: expose parseErrorResponse for tests (it's exported from client.ts)

// ─── Helpers ──────────────────────────────────────────────────────────────────

function makeResponse(
  status: number,
  body: unknown,
  headers: Record<string, string> = {}
): Response {
  const text = typeof body === "string" ? body : JSON.stringify(body);
  return new Response(text, {
    status,
    headers: { "Content-Type": "application/json", ...headers },
  });
}

// ─── 204 No Content ───────────────────────────────────────────────────────────

describe("204 No Content", () => {
  beforeEach(() => {
    // Node's Response constructor rejects status 204 with a body; use null
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status: 204 })));
  });
  afterEach(() => vi.unstubAllGlobals());

  it("returns undefined for 204 without trying to parse a body", async () => {
    const result = await customInstance("/api/v1/work-orders/1", { method: "DELETE" });
    expect(result).toBeUndefined();
  });
});

// ─── Error parser ──────────────────────────────────────────────────────────────

describe("parseErrorResponse", () => {
  it("extracts code and message from spec-shaped error body", () => {
    const body = JSON.stringify({
      error: {
        code: "INVALID_STATE_TRANSITION",
        message: "Cannot transition from open to cancelled",
      },
      request_id: "req-abc",
    });
    const err = parseErrorResponse(409, body);
    expect(err.code).toBe("INVALID_STATE_TRANSITION");
    expect(err.requestId).toBe("req-abc");
    // message should be from ERROR_MESSAGES dict, not raw server message
    expect(err.message).toBe(ERROR_MESSAGES.INVALID_STATE_TRANSITION);
  });

  it("falls back to NestJS { message } shape", () => {
    const body = JSON.stringify({ message: "Not found", statusCode: 404 });
    const err = parseErrorResponse(404, body);
    expect(err.status).toBe(404);
    expect(err.message).toBe("Not found");
    expect(err.code).toBeNull();
  });

  it("handles non-JSON body gracefully", () => {
    const err = parseErrorResponse(503, "Service Unavailable");
    expect(err.status).toBe(503);
    expect(err.message).toBe("Service Unavailable");
  });

  it("handles HTML error pages (e.g. nginx 502)", () => {
    const err = parseErrorResponse(502, "<html><body>Bad Gateway</body></html>");
    expect(err.status).toBe(502);
    expect(err.message).toBe("Server error (502)");
  });
});

// ─── getErrorMessage ──────────────────────────────────────────────────────────

describe("getErrorMessage", () => {
  it("returns dictionary message for known code", () => {
    const err = new ApiError(409, "raw msg", "PROCEDURE_INCOMPLETE");
    expect(getErrorMessage(err)).toBe(ERROR_MESSAGES.PROCEDURE_INCOMPLETE);
  });

  it("falls back to error.message for unknown code", () => {
    const err = new ApiError(500, "something blew up", null);
    expect(getErrorMessage(err)).toBe("something blew up");
  });
});

// ─── Refresh serialisation ────────────────────────────────────────────────────

describe("refresh serialisation", () => {
  let fetchMock: Mock;

  beforeEach(() => {
    mockAuthState.accessToken = "at-old";
    mockAuthState.refreshToken = "rt-old";
    mockAuthState.setTokens.mockReset();
    mockAuthState.logout.mockReset();

    fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
  });
  afterEach(() => vi.unstubAllGlobals());

  it("makes only ONE refresh call for 10 concurrent 401 responses", async () => {
    // All 10 protected requests return 401 on first try, then 200 after refresh
    let refreshCallCount = 0;

    fetchMock.mockImplementation((url: string) => {
      if (String(url).includes("/auth/refresh")) {
        refreshCallCount++;
        // Simulate a slow refresh (50ms) so all retries pile up
        return new Promise((resolve) =>
          setTimeout(
            () =>
              resolve(
                makeResponse(200, { accessToken: "at-new", refreshToken: "rt-new" })
              ),
            50
          )
        );
      }
      if (String(url).includes("/auth/login")) {
        return Promise.resolve(makeResponse(200, { ok: true }));
      }
      // First call per request → 401, second → 200 (after refresh)
      const callCount = fetchMock.mock.calls.filter(
        (c: unknown[]) => c[0] === url
      ).length;
      if (callCount === 1) {
        return Promise.resolve(makeResponse(401, { message: "Unauthorized" }));
      }
      return Promise.resolve(makeResponse(200, { id: "item" }));
    });

    // Fire 10 requests in parallel
    const requests = Array.from({ length: 10 }, (_, i) =>
      customInstance(`/api/v1/work-orders/${i}`, { method: "GET" })
    );

    await Promise.all(requests);

    expect(refreshCallCount).toBe(1);
    expect(mockAuthState.setTokens).toHaveBeenCalledWith("at-new", "rt-new");
  });

  it("replaces BOTH tokens after a successful refresh", async () => {
    fetchMock.mockImplementation((url: string) => {
      if (String(url).includes("/auth/refresh")) {
        return Promise.resolve(
          makeResponse(200, {
            accessToken: "at-rotated",
            refreshToken: "rt-rotated",
          })
        );
      }
      const callsToThisUrl = fetchMock.mock.calls.filter(
        (c: unknown[]) => c[0] === url
      ).length;
      return callsToThisUrl === 1
        ? Promise.resolve(makeResponse(401, {}))
        : Promise.resolve(makeResponse(200, { ok: true }));
    });

    await customInstance("/api/v1/work-orders", { method: "GET" });

    expect(mockAuthState.setTokens).toHaveBeenCalledWith(
      "at-rotated",
      "rt-rotated"
    );
  });
});

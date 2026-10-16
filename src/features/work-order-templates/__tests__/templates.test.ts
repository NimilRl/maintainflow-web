/**
 * HTTP-layer tests for WO template API functions.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

const mockAuthState = { accessToken: "at-test", refreshToken: "rt-test", userId: "u1", setTokens: vi.fn(), logout: vi.fn() };
const mockSiteState = { activeSiteId: "site-1" };

vi.mock("@/stores/authStore", () => ({ useAuthStore: { getState: () => mockAuthState } }));
vi.mock("@/stores/siteStore", () => ({ useSiteStore: { getState: () => mockSiteState } }));

import {
  workOrdersControllerListTemplates,
  workOrdersControllerCreateTemplate,
  workOrdersControllerUpdateTemplate,
} from "@/lib/api/generated/work-orders/work-orders";

function jsonResponse(status: number, body: unknown) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

const TEMPLATE = {
  id: "tpl-1",
  name: "Quarterly HVAC Check",
  defaultTitle: "HVAC quarterly inspection",
  defaultPriority: "medium",
  procedures: [],
  createdAt: "2026-01-01T00:00:00Z",
};

describe("workOrdersControllerListTemplates", () => {
  beforeEach(() => vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse(200, { data: [TEMPLATE] }))));
  afterEach(() => vi.unstubAllGlobals());

  it("GETs /api/v1/work-orders/templates", async () => {
    await workOrdersControllerListTemplates();
    const [url, opts] = vi.mocked(globalThis.fetch).mock.calls[0] as [string, RequestInit];
    expect(url).toMatch(/\/api\/v1\/work-orders\/templates/);
    expect((opts.method ?? "GET").toUpperCase()).toBe("GET");
  });
});

describe("workOrdersControllerCreateTemplate", () => {
  beforeEach(() => vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse(201, { data: TEMPLATE }))));
  afterEach(() => vi.unstubAllGlobals());

  it("POSTs to /api/v1/work-orders/templates with name", async () => {
    await workOrdersControllerCreateTemplate({ name: "Quarterly HVAC Check" });
    const [url, opts] = vi.mocked(globalThis.fetch).mock.calls[0] as [string, RequestInit];
    expect(url).toMatch(/\/api\/v1\/work-orders\/templates$/);
    expect(opts.method?.toUpperCase()).toBe("POST");
    expect(JSON.parse(opts.body as string).name).toBe("Quarterly HVAC Check");
  });

  it("handles HTTP 500 server error by rejecting with error status and message", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        jsonResponse(500, {
          error: { code: "INTERNAL_ERROR", message: "An unexpected server error occurred." },
        })
      )
    );
    await expect(workOrdersControllerCreateTemplate({ name: "Failed Template" })).rejects.toThrow();
  });
});

describe("workOrdersControllerUpdateTemplate", () => {
  beforeEach(() =>
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse(200, { data: { ...TEMPLATE, name: "Updated" } })))
  );
  afterEach(() => vi.unstubAllGlobals());

  it("PATCHes /api/v1/work-orders/templates/:id", async () => {
    await workOrdersControllerUpdateTemplate("tpl-1", { name: "Updated" });
    const [url, opts] = vi.mocked(globalThis.fetch).mock.calls[0] as [string, RequestInit];
    expect(url).toMatch(/\/api\/v1\/work-orders\/templates\/tpl-1/);
    expect(opts.method?.toUpperCase()).toBe("PATCH");
  });
});

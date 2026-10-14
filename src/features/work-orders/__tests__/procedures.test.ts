/**
 * HTTP-layer tests for WO procedure checklist and sign endpoints.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

const mockAuthState = { accessToken: "at-test", refreshToken: "rt-test", userId: "u1", setTokens: vi.fn(), logout: vi.fn() };
const mockSiteState = { activeSiteId: "site-1" };

vi.mock("@/stores/authStore", () => ({ useAuthStore: { getState: () => mockAuthState } }));
vi.mock("@/stores/siteStore", () => ({ useSiteStore: { getState: () => mockSiteState } }));

import {
  workOrdersControllerPatchProcedureItem,
  workOrdersControllerSign,
} from "@/lib/api/generated/work-orders/work-orders";

function jsonResponse(status: number, body: unknown) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

const PATCH_RESPONSE = {
  id: "item-1",
  procedureId: "proc-1",
  name: "Check oil level",
  isChecked: true,
  inspectionResult: "pass",
  checkedAt: "2026-01-01T00:00:00Z",
};

const SIGN_RESPONSE = {
  id: "sig-1",
  workOrderId: "wo-1",
  signatureImageUrl: "https://cdn.example.com/sig.png",
  signedByName: "Jane Tech",
  role: "technician",
  createdAt: "2026-01-01T00:00:00Z",
};

describe("workOrdersControllerPatchProcedureItem", () => {
  beforeEach(() =>
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse(200, PATCH_RESPONSE)))
  );
  afterEach(() => vi.unstubAllGlobals());

  it("PATCHes /api/v1/work-orders/:id/procedures/items/:itemId", async () => {
    const res = await workOrdersControllerPatchProcedureItem("wo-1", "item-1", {
      isChecked: true,
      result: "pass",
    });

    const fetchMock = vi.mocked(globalThis.fetch);
    expect(fetchMock).toHaveBeenCalledOnce();
    const [url, opts] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toMatch(/\/api\/v1\/work-orders\/wo-1\/procedures\/items\/item-1/);
    expect(opts.method?.toUpperCase()).toBe("PATCH");
    const body = JSON.parse(opts.body as string);
    expect(body.isChecked).toBe(true);
    expect(body.result).toBe("pass");
    expect(res).toBeDefined();
  });

  it("sends only the changed fields (partial update)", async () => {
    await workOrdersControllerPatchProcedureItem("wo-1", "item-2", { notes: "Oil looks low" });
    const [, opts] = vi.mocked(globalThis.fetch).mock.calls[0] as [string, RequestInit];
    const body = JSON.parse(opts.body as string);
    expect(body.notes).toBe("Oil looks low");
    expect(body.isChecked).toBeUndefined();
  });
});

describe("workOrdersControllerSign", () => {
  beforeEach(() =>
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse(201, SIGN_RESPONSE)))
  );
  afterEach(() => vi.unstubAllGlobals());

  it("POSTs to /api/v1/work-orders/:id/sign with signatureImageUrl", async () => {
    const res = await workOrdersControllerSign("wo-1", {
      signatureImageUrl: "https://cdn.example.com/sig.png",
      signedByName: "Jane Tech",
      role: "technician",
    });

    const fetchMock = vi.mocked(globalThis.fetch);
    expect(fetchMock).toHaveBeenCalledOnce();
    const [url, opts] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toMatch(/\/api\/v1\/work-orders\/wo-1\/sign/);
    expect(opts.method?.toUpperCase()).toBe("POST");
    const body = JSON.parse(opts.body as string);
    expect(body.signatureImageUrl).toBe("https://cdn.example.com/sig.png");
    expect(body.role).toBe("technician");
    expect(res).toBeDefined();
  });
});

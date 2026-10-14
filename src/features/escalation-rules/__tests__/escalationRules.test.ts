/**
 * HTTP-layer tests for escalation-rules API functions.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

const mockAuthState = { accessToken: "at-test", refreshToken: "rt-test", userId: "u1", setTokens: vi.fn(), logout: vi.fn() };
const mockSiteState = { activeSiteId: "site-1" };

vi.mock("@/stores/authStore", () => ({ useAuthStore: { getState: () => mockAuthState } }));
vi.mock("@/stores/siteStore", () => ({ useSiteStore: { getState: () => mockSiteState } }));

import {
  escalationRulesControllerFindAll,
  escalationRulesControllerCreate,
  escalationRulesControllerUpdate,
  escalationRulesControllerRemove,
} from "@/lib/api/generated/escalation-rules/escalation-rules";
import type { EscalationConditionDtoValue } from "@/lib/api/generated/model";

function jsonResponse(status: number, body: unknown) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

const RULE = {
  id: "rule-1",
  tenantId: "t1",
  appliesTo: "work_order",
  condition: [{ field: "priority", op: "eq", value: "high" }],
  escalateToUserId: null,
  escalateToRoleId: "role-1",
  isActive: true,
  createdAt: "2024-01-01T00:00:00Z",
  updatedAt: "2024-01-01T00:00:00Z",
};

describe("escalationRulesControllerFindAll", () => {
  beforeEach(() =>
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse(200, { data: [RULE] })))
  );
  afterEach(() => vi.unstubAllGlobals());

  it("GETs /api/v1/escalation-rules", async () => {
    await escalationRulesControllerFindAll();
    const [url, opts] = vi.mocked(globalThis.fetch).mock.calls[0] as [string, RequestInit];
    expect(url).toMatch(/\/api\/v1\/escalation-rules$/);
    expect((opts.method ?? "GET").toUpperCase()).toBe("GET");
  });
});

describe("escalationRulesControllerCreate", () => {
  beforeEach(() =>
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse(201, { data: RULE })))
  );
  afterEach(() => vi.unstubAllGlobals());

  it("POSTs to /api/v1/escalation-rules with appliesTo and condition", async () => {
    await escalationRulesControllerCreate({
      appliesTo: "work_order",
      condition: [{ field: "priority", op: "eq", value: "high" as unknown as EscalationConditionDtoValue }],
      escalateToRoleId: "role-1",
    });
    const [url, opts] = vi.mocked(globalThis.fetch).mock.calls[0] as [string, RequestInit];
    expect(url).toMatch(/\/api\/v1\/escalation-rules$/);
    expect(opts.method?.toUpperCase()).toBe("POST");
    const body = JSON.parse(opts.body as string);
    expect(body.appliesTo).toBe("work_order");
  });
});

describe("escalationRulesControllerUpdate", () => {
  beforeEach(() =>
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse(200, { data: { ...RULE, isActive: false } })))
  );
  afterEach(() => vi.unstubAllGlobals());

  it("PATCHes /api/v1/escalation-rules/:id", async () => {
    await escalationRulesControllerUpdate("rule-1", { isActive: false });
    const [url, opts] = vi.mocked(globalThis.fetch).mock.calls[0] as [string, RequestInit];
    expect(url).toMatch(/\/api\/v1\/escalation-rules\/rule-1/);
    expect(opts.method?.toUpperCase()).toBe("PATCH");
    expect(JSON.parse(opts.body as string).isActive).toBe(false);
  });
});

describe("escalationRulesControllerRemove", () => {
  beforeEach(() =>
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status: 204 })))
  );
  afterEach(() => vi.unstubAllGlobals());

  it("DELETEs /api/v1/escalation-rules/:id", async () => {
    await escalationRulesControllerRemove("rule-1");
    const [url, opts] = vi.mocked(globalThis.fetch).mock.calls[0] as [string, RequestInit];
    expect(url).toMatch(/\/api\/v1\/escalation-rules\/rule-1/);
    expect(opts.method?.toUpperCase()).toBe("DELETE");
  });
});

import { ruleSchema } from "../types";

describe("ruleSchema", () => {
  it("validates a valid escalation rule with user notification", () => {
    const valid = {
      appliesTo: "work_order",
      conditions: [{ field: "priority", op: "eq", value: "high" }],
      escalateToUserId: "user-123",
      isActive: true,
    };
    const res = ruleSchema.safeParse(valid);
    expect(res.success).toBe(true);
  });

  it("validates a valid escalation rule with role notification", () => {
    const valid = {
      appliesTo: "purchase_order",
      conditions: [{ field: "status", op: "eq", value: "pending" }],
      escalateToRoleId: "role-456",
      isActive: false,
    };
    const res = ruleSchema.safeParse(valid);
    expect(res.success).toBe(true);
  });

  it("fails if both escalateToUserId and escalateToRoleId are omitted", () => {
    const invalid = {
      appliesTo: "work_order",
      conditions: [{ field: "priority", op: "eq", value: "high" }],
      isActive: true,
    };
    const res = ruleSchema.safeParse(invalid);
    expect(res.success).toBe(false);
  });

  it("fails if conditions array is empty", () => {
    const invalid = {
      appliesTo: "work_order",
      conditions: [],
      escalateToUserId: "user-123",
      isActive: true,
    };
    const res = ruleSchema.safeParse(invalid);
    expect(res.success).toBe(false);
  });
});


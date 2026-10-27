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


// ─── JOB 3: searchable user/role pickers replace raw id inputs ───
import { buildUserOptions, buildRoleOptions, targetLabel } from "../targetOptions";
describe("escalation target options", () => {
  const users = [
    { id: "u-1", firstName: "Ada", lastName: "Lovelace", email: "ada@example.com" },
    { id: "u-2", firstName: "", lastName: "", email: "no.name@example.com" },
  ];

  it("labels users by full name with the email as subtitle", () => {
    const [ada] = buildUserOptions(users);
    expect(ada).toMatchObject({ id: "u-1", name: "Ada Lovelace", subtitle: "ada@example.com" });
  });

  it("falls back to the email when a user has no name, without repeating it as a subtitle", () => {
    const [, nameless] = buildUserOptions(users);
    expect(nameless.name).toBe("no.name@example.com");
    expect(nameless.subtitle).toBeUndefined();
  });

  it("keeps a saved target that is not in the loaded list as an Unavailable option", () => {
    const options = buildUserOptions(users, "gone-user-id-123");
    expect(options[0]).toMatchObject({ id: "gone-user-id-123", name: "Unavailable user" });
    expect(options).toHaveLength(3);
  });

  it("does not add a fallback for a target that is loaded, or for an empty value", () => {
    expect(buildUserOptions(users, "u-1")).toHaveLength(2);
    expect(buildUserOptions(users, "")).toHaveLength(2);
  });

  it("builds role options and resolves labels", () => {
    const roles = buildRoleOptions([{ id: "r-1", name: "Maintenance lead" }], "r-9");
    expect(roles.map((r) => r.name)).toEqual(["Unavailable role", "Maintenance lead"]);
    expect(targetLabel(roles, "r-1")).toBe("Maintenance lead");
    expect(targetLabel(roles, "abcdef123456")).toBe("abcdef12");
    expect(targetLabel(roles, undefined)).toBe("");
  });

  it("still requires a user or a role, with plain wording", () => {
    const result = ruleSchema.safeParse({
      appliesTo: "work_order",
      conditions: [{ field: "priority", op: "eq", value: "high" }],
      escalateToUserId: "",
      escalateToRoleId: "",
      isActive: true,
    });
    expect(result.success).toBe(false);
    if (!result.success) expect(result.error.issues[0].message).toBe("Choose a user or a role to notify");
  });
});

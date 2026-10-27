/**
 * Roles list parsing against the REAL envelope: { data: [...], request_id } with no `status` field.
 * Regression: extractRoles used to require `status === 200`, so every role list came back empty.
 */
import { describe, it, expect } from "vitest";
import { extractRoles, splitRoles } from "../rolesRules";
import { buildRoleOptions } from "@/features/escalation-rules/targetOptions";

const LIVE_ENVELOPE = {
  data: [
    { id: "r-owner", name: "Owner", isSystemRole: true, tenantId: null, rolePermissions: [{ permission: "work_orders.read" }] },
    { id: "r-tech", name: "Technician", isSystemRole: true, tenantId: null, rolePermissions: [] },
    { id: "r-lead", name: "Field supervisor", isSystemRole: false, tenantId: "t-1", rolePermissions: [] },
  ],
  request_id: "9f1c2b7e-0000-4000-8000-000000000000",
};

describe("extractRoles", () => {
  it("reads the live { data, request_id } envelope", () => {
    expect(extractRoles(LIVE_ENVELOPE).map((r) => r.name)).toEqual(["Owner", "Technician", "Field supervisor"]);
  });

  it("returns system AND custom roles", () => {
    const { systemRoles, customRoles } = splitRoles(extractRoles(LIVE_ENVELOPE));
    expect(systemRoles).toHaveLength(2);
    expect(customRoles.map((r) => r.name)).toEqual(["Field supervisor"]);
  });

  it("still accepts a bare array and degrades to [] for empty or missing bodies", () => {
    expect(extractRoles(LIVE_ENVELOPE.data)).toHaveLength(3);
    expect(extractRoles(undefined)).toEqual([]);
    expect(extractRoles({ data: [], request_id: "x" })).toEqual([]);
  });
});

describe("escalation role picker options", () => {
  it("lists every role from the live envelope, labelled System or Custom", () => {
    const options = buildRoleOptions(extractRoles(LIVE_ENVELOPE));
    expect(options.map((o) => `${o.name}:${o.subtitle}`)).toEqual([
      "Owner:System",
      "Technician:System",
      "Field supervisor:Custom",
    ]);
  });
});

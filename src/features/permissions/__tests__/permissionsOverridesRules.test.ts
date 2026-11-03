/** CONTRACT v1 pure rules: canonical replacements, semantic diffs, and safe error copy. */
import { describe, expect, it } from "vitest";
import { buildOverridesPayload, countCustomOverrides, cycleOverride, diffOverrides, groupOverridesByModule, mapOverrideError } from "../permissionsOverridesRules";
import { canEditOwnRow } from "../permissionsPeopleRules";
import { readOverrideSnapshot, readRoleSnapshot } from "../permissionsHistoryRules";
import en from "@/i18n/messages/en.json";
import es from "@/i18n/messages/es.json";
import fr from "@/i18n/messages/fr.json";
describe("permission override rules", () => {
  it("cycles inherit, allow, deny, inherit", () => {
    expect(cycleOverride("inherit")).toBe("allow"); expect(cycleOverride("allow")).toBe("deny"); expect(cycleOverride("deny")).toBe("inherit");
  });
  it("groups and sorts via the shared catalogue rules", () => {
    const groups = groupOverridesByModule(["work_orders.create", "assets.read", "work_orders.read"]);
    expect(groups.map((group) => group.module)).toEqual(["assets", "work_orders"]);
    expect(groups[1].permissions.map((item) => item.key)).toEqual(["work_orders.create", "work_orders.read"]);
  });
  it("sends the complete non-inherit sorted set, deduplicates, trims, limits reasons", () => {
    expect(buildOverridesPayload([
      { permissionKey: "z.read", effect: "deny", reason: " "+"x".repeat(205) },
      { permissionKey: "a.read", effect: "allow", reason: "   " },
      { permissionKey: "b.read", effect: "inherit" },
      { permissionKey: "a.read", effect: "deny", reason: "  safety  " },
    ])).toEqual({ overrides: [{ permissionKey: "a.read", effect: "deny", reason: "safety" }, { permissionKey: "z.read", effect: "deny", reason: "x".repeat(200) }] });
    expect(buildOverridesPayload([{ permissionKey: "a.read", effect: "inherit" }])).toEqual({ overrides: [] });
    expect(buildOverridesPayload([{ permissionKey: "a.read", effect: "allow", reason: null }])).toEqual({ overrides: [{ permissionKey: "a.read", effect: "allow" }] });
    expect(countCustomOverrides([{ permissionKey: "a", effect: "inherit" }, { permissionKey: "b", effect: "allow" }])).toBe(1);
  });
  it("diffs additions, effect/reason changes and removals; ignores order/null/whitespace", () => {
    const before = [{ permissionKey: "a", effect: "allow" as const }, { permissionKey: "b", effect: "deny" as const }, { permissionKey: "r", effect: "allow" as const, reason: "old" }];
    const diff = diffOverrides(before, [{ permissionKey: "a", effect: "deny" }, { permissionKey: "c", effect: "allow" }, { permissionKey: "r", effect: "allow", reason: "new" }]);
    expect(diff.added.map((item) => item.permissionKey)).toEqual(["c"]);
    expect(diff.removed.map((item) => item.permissionKey)).toEqual(["b"]);
    expect(diff.changed.map((item) => item.after.permissionKey)).toEqual(["a", "r"]);
    expect(diff.hasChanges).toBe(true);
    expect(diffOverrides(before, [...before].reverse()).hasChanges).toBe(false);
    expect(diffOverrides([{ permissionKey: "a", effect: "allow", reason: null }], [{ permissionKey: "a", effect: "allow", reason: " " }]).hasChanges).toBe(false);
    expect(diffOverrides([], []).hasChanges).toBe(false);
  });
  it.each([
    ["ERR_UNKNOWN_PERMISSION", "unknownPermission"], ["ERR_PERMISSION_GRANT_FORBIDDEN", "grantForbidden"],
    ["ERR_CANNOT_EDIT_OWN_OVERRIDES", "ownForbidden"], ["ERR_OVERRIDE_TARGET_FORBIDDEN", "targetForbidden"], ["ERR_LAST_ROLE_MANAGER", "lastManager"],
  ])("maps %s to translated friendly copy", (code, key) => {
    expect(mapOverrideError(code)).toBe(en.permissionAccess.errors[key as keyof typeof en.permissionAccess.errors]);
    expect(mapOverrideError({ code, status: 403 })).toBe(en.permissionAccess.errors[key as keyof typeof en.permissionAccess.errors]);
    for (const locale of [en, es, fr]) expect(locale.permissionAccess.errors[key as keyof typeof en.permissionAccess.errors]).not.toContain("ERR_");
  });
  it.each([[403, "forbidden"], [409, "conflict"], [404, "unavailable"], [500, "saveFailed"], [400, "saveFailed"]])("maps status %s without leaking server text", (status, key) => {
    expect(mapOverrideError({ status, message: "secret ERR_INTERNAL" })).toBe(en.permissionAccess.errors[key as keyof typeof en.permissionAccess.errors]);
    expect(mapOverrideError("UNRECOGNIZED", status)).toBe(en.permissionAccess.errors[key as keyof typeof en.permissionAccess.errors]);
  });
  it("handles missing errors and checks own/suspended rows", () => {
    expect(mapOverrideError(null)).toBe(en.permissionAccess.errors.saveFailed);
    expect(mapOverrideError(undefined)).toBe(en.permissionAccess.errors.saveFailed);
    expect(canEditOwnRow("me", "me", "", "", "active", "overrides").allowed).toBe(false);
    expect(canEditOwnRow("me", "other", "s", "s", "active", "overrides").allowed).toBe(true);
    expect(canEditOwnRow("me", "other", "s", "s", "suspended", "overrides").allowed).toBe(false);
  });
  it("decodes incomplete audit snapshots safely", () => {
    expect(readOverrideSnapshot(undefined)).toEqual([]);
    expect(readOverrideSnapshot({ overrides: [null, {}, { permissionKey: "a", effect: "bogus" }, { permissionKey: "a", effect: "deny", reason: "safety" }] })).toEqual([{ permissionKey: "a", effect: "deny", reason: "safety" }]);
    expect(readOverrideSnapshot([{ permissionKey: "a", effect: "allow" }])).toEqual([{ permissionKey: "a", effect: "allow", reason: null }]);
    expect(readRoleSnapshot({ permissionKeys: ["a"] })).toEqual(["a"]);
    expect(readRoleSnapshot({ permissions: [{ key: "a" }] })).toEqual(["a"]);
    expect(readRoleSnapshot({ rolePermissions: [{ permission: { key: "a" } }] })).toEqual(["a"]);
    expect(readRoleSnapshot([{}, null, 1])).toEqual([]);
    expect(readRoleSnapshot(undefined)).toEqual([]);
    expect(readRoleSnapshot({})).toEqual([]);
  });
  it("keeps the complete new translation tree consistent in all locales", () => {
    const paths = (value: object): string[] => Object.entries(value).flatMap(([key, item]) => typeof item === "object" ? paths(item).map((child) => `${key}.${child}`) : [key]).sort();
    expect(paths(es.permissionAccess)).toEqual(paths(en.permissionAccess));
    expect(paths(fr.permissionAccess)).toEqual(paths(en.permissionAccess));
  });
});

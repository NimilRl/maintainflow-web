/** Decode audit snapshots defensively: older records may omit override details. */
import type { OverrideDraft } from "./permissionsOverridesRules";
export function readOverrideSnapshot(value: unknown): OverrideDraft[] {
  if (value && typeof value === "object" && "overrides" in value) return readOverrideSnapshot(value.overrides);
  if (!Array.isArray(value)) return [];
  return value.flatMap((item: unknown) => {
    if (!item || typeof item !== "object" || !("permissionKey" in item) || !("effect" in item)) return [];
    if (typeof item.permissionKey !== "string" || (item.effect !== "allow" && item.effect !== "deny")) return [];
    return [{ permissionKey: item.permissionKey, effect: item.effect, reason: "reason" in item && typeof item.reason === "string" ? item.reason : null }];
  });
}

/** Role audit versions use permissionKeys, permissions, or rolePermissions. */
export function readRoleSnapshot(value: unknown): string[] {
  if (!value || typeof value !== "object") return [];
  if ("permissionKeys" in value) return readRoleSnapshot(value.permissionKeys);
  if ("permissions" in value) return readRoleSnapshot(value.permissions);
  if ("rolePermissions" in value) return readRoleSnapshot(value.rolePermissions);
  if (!Array.isArray(value)) return [];
  return value.flatMap((item: unknown) => {
    if (typeof item === "string") return [item];
    if (item && typeof item === "object") {
      if ("key" in item && typeof item.key === "string") return [item.key];
      if ("permission" in item) return readRoleSnapshot([item.permission]);
    }
    return [];
  });
}

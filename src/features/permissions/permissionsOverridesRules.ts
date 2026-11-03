/** Pure full-replace override rules, independent of React and server state. */
import english from "@/i18n/messages/en.json";
import type { OverrideEffect, OverrideInput } from "./api/overridesApi";
import { groupPermissionsByModule } from "./permissionsRules";

export type OverrideState = "inherit" | OverrideEffect;
export interface OverrideDraft { permissionKey: string; effect: OverrideState; reason?: string | null }
export type OverrideDiff = ReturnType<typeof diffOverrides>;
export const groupOverridesByModule = groupPermissionsByModule;
export function cycleOverride(state: OverrideState): OverrideState {
  return state === "inherit" ? "allow" : state === "allow" ? "deny" : "inherit";
}
export function buildOverridesPayload(draft: readonly OverrideDraft[]): { overrides: OverrideInput[] } {
  const unique = new Map(draft.map((item) => [item.permissionKey, item]));
  return { overrides: [...unique.values()]
    .filter((item): item is OverrideDraft & { effect: OverrideEffect } => item.effect !== "inherit")
    .sort((a, b) => a.permissionKey.localeCompare(b.permissionKey))
    .map(({ permissionKey, effect, reason }) => ({ permissionKey, effect, ...(reason?.trim() ? { reason: reason.trim().slice(0, 200) } : {}) })) };
}
export function countCustomOverrides(draft: readonly OverrideDraft[]): number {
  return buildOverridesPayload(draft).overrides.length;
}
export function diffOverrides(server: readonly OverrideDraft[], draft: readonly OverrideDraft[]) {
  const before = buildOverridesPayload(server).overrides;
  const after = buildOverridesPayload(draft).overrides;
  const old = new Map(before.map((item) => [item.permissionKey, item]));
  const next = new Map(after.map((item) => [item.permissionKey, item]));
  const added = after.filter((item) => !old.has(item.permissionKey));
  const removed = before.filter((item) => !next.has(item.permissionKey));
  const changed = after.filter((item) => {
    const previous = old.get(item.permissionKey);
    return previous && (previous.effect !== item.effect || previous.reason !== item.reason);
  }).map((item) => ({ before: old.get(item.permissionKey)!, after: item }));
  return { added, removed, changed, hasChanges: Boolean(added.length + removed.length + changed.length) };
}
/** Friendly English by default; the UI supplies its locale translator. Never echo server text. */
export function mapOverrideError(errorOrCode: unknown, status?: number, translate: (key: keyof typeof english.permissionAccess.errors) => string = (key) => english.permissionAccess.errors[key]): string {
  const record = typeof errorOrCode === "object" && errorOrCode !== null ? errorOrCode as { code?: string; status?: number } : undefined;
  const code = typeof errorOrCode === "string" ? errorOrCode : record?.code;
  const httpStatus = status ?? record?.status;
  switch (code) {
    case "ERR_UNKNOWN_PERMISSION": return translate("unknownPermission");
    case "ERR_PERMISSION_GRANT_FORBIDDEN": return translate("grantForbidden");
    case "ERR_CANNOT_EDIT_OWN_OVERRIDES": return translate("ownForbidden");
    case "ERR_OVERRIDE_TARGET_FORBIDDEN": return translate("targetForbidden");
    case "ERR_LAST_ROLE_MANAGER": return translate("lastManager");
    default: return translate(httpStatus === 403 ? "forbidden" : httpStatus === 409 ? "conflict" : httpStatus === 404 ? "unavailable" : "saveFailed");
  }
}

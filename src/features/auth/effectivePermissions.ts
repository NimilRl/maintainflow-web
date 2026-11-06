/**
 * @file effectivePermissions.ts
 * @description Pure helpers for the effective-permission list that GET /api/v1/auth/me returns as
 * `activePermissions` (permission keys for the facility sent in X-Site-Id, including per-person overrides).
 * Kept free of React so the query key and the parser are shared by the hook, the self-heal and the tests.
 * The server stays the authority; this list only drives cosmetic show/hide in the UI.
 */

/** Prefix of every "current user" query key. Invalidating this prefix refetches every facility's copy. */
export const AUTH_ME_KEY = ["auth", "me"] as const;

/**
 * Window event fired when the server says this user lost a permission while the page is open (the Messages
 * socket was kicked). Listeners refetch /auth/me so the nav and the route gates follow. It never logs out.
 */
export const PERMISSIONS_CHANGED_EVENT = "maintainflow:permissions-changed";

/**
 * "Current user" query key, scoped to the active facility. /auth/me answers per X-Site-Id, so the
 * permission list is only valid for the facility it was fetched for: switching facility changes the key.
 */
export function authMeKey(activeSiteId: string | null): readonly ["auth", "me", string | null] {
  return ["auth", "me", activeSiteId];
}

/**
 * Reads `activePermissions` defensively. Returns the keys only when the server sent an array made of
 * strings; anything else (missing, null, object, array with a non-string) is UNKNOWN and returns null.
 */
export function parseActivePermissions(me: unknown): ReadonlySet<string> | null {
  if (typeof me !== "object" || me === null) return null;
  const raw = (me as { activePermissions?: unknown }).activePermissions;
  if (!Array.isArray(raw)) return null;
  if (!raw.every((k): k is string => typeof k === "string")) return null;
  return new Set(raw);
}

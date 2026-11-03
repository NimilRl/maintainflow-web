/**
 * @file permissionSelfHeal.ts
 * @description When a request fails because the server denied a permission the UI still believed the user
 * had (an admin changed it after /auth/me was fetched), refetch /auth/me so the UI catches up. Silent: no
 * toast. Throttled so a burst of denied requests causes at most one invalidation per window.
 */
import { ApiError } from "./client";

/** Server wording for a missing permission (403 only). */
const DENIED_PREFIXES = ["Missing required permission", "You do not have access"];

/** Minimum gap between two invalidations. */
export const SELF_HEAL_WINDOW_MS = 30_000;

/** Message texts to inspect: the (possibly code-mapped) ApiError message plus the server's own wording. */
function candidateMessages(err: ApiError): string[] {
  const out = [err.message];
  const raw = err.rawData;
  if (typeof raw === "string") out.push(raw);
  else if (typeof raw === "object" && raw !== null) {
    const rec = raw as Record<string, unknown>;
    const inner = typeof rec.error === "object" && rec.error !== null ? (rec.error as Record<string, unknown>) : rec;
    const m = inner.message;
    if (typeof m === "string") out.push(m);
    else if (Array.isArray(m)) out.push(...m.filter((x): x is string => typeof x === "string"));
  }
  return out;
}

/** True for a 403 whose message says a permission or access is missing. */
export function isPermissionDenied(error: unknown): boolean {
  if (!(error instanceof ApiError) || error.status !== 403) return false;
  return candidateMessages(error).some((m) => DENIED_PREFIXES.some((p) => m.trimStart().startsWith(p)));
}

/**
 * Returns a handler to call with every query/mutation error. `invalidate` refetches ["auth","me"].
 * `now` is injectable for tests.
 */
export function createPermissionSelfHeal(invalidate: () => void, now: () => number = Date.now) {
  let lastRun: number | null = null;
  return function onError(error: unknown): void {
    if (!isPermissionDenied(error)) return;
    const t = now();
    if (lastRun !== null && t - lastRun < SELF_HEAL_WINDOW_MS) return;
    lastRun = t;
    invalidate();
  };
}

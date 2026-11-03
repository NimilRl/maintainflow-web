/**
 * @file useCan.ts
 * @description Reads the effective permission list for the active facility from GET /auth/me.
 *
 * Rule that every caller relies on: UNKNOWN never hides or disables anything. The list is unknown while
 * loading, after an error, when no facility is selected, and when the server did not send it (backend
 * not deployed yet). Callers then fall back to the existing role checks, so nothing changes until the
 * backend sends activePermissions. UI gating is cosmetic; the server enforces.
 */
"use client";

import { useMemo } from "react";
import { useSiteStore } from "@/stores/siteStore";
import { parseActivePermissions } from "../effectivePermissions";
import { useCurrentUser } from "./useAuth";

export interface EffectivePermissions {
  /** The permission keys held in the active facility, or null when UNKNOWN. */
  keys: ReadonlySet<string> | null;
  /** True once the /auth/me request has settled (success or error); false while it is still loading. */
  ready: boolean;
}

export function useEffectivePermissions(): EffectivePermissions {
  const activeSiteId = useSiteStore((s) => s.activeSiteId);
  const { data, isPending } = useCurrentUser();

  const keys = useMemo(
    // Permissions are per facility: with no facility selected the list cannot be trusted.
    () => (activeSiteId ? parseActivePermissions(data) : null),
    [activeSiteId, data]
  );

  return { keys, ready: !isPending };
}

/**
 * true / false when the permission list is known, undefined when unknown.
 * Hide or disable only on `=== false`; treat `undefined` like "no information" and keep the role check.
 */
export function useCan(permissionKey: string): boolean | undefined {
  const { keys } = useEffectivePermissions();
  return keys ? keys.has(permissionKey) : undefined;
}

/**
 * @file useSitesAccess.ts
 * @description GET /sites needs sites.read (technicians get 403). Fetch the tenant site list only when the
 * effective permissions include it; otherwise callers use the active site from the site store.
 */
"use client";

import { useSiteStore } from "@/stores/siteStore";
import { useEffectivePermissions } from "@/features/auth/hooks/useCan";

/**
 * - list known: fetch only if it has sites.read
 * - list still loading: wait (never fire a request that may 403)
 * - list unknown after /auth/me settled (backend not sending it): keep the old behaviour and fetch
 */
export function shouldFetchSites(keys: ReadonlySet<string> | null, ready: boolean): boolean {
  if (keys) return keys.has("sites.read");
  return ready;
}

/** The active site only, as the fallback when the user cannot list sites. */
export function activeSiteOnly<T extends { id: string }>(
  sites: ReadonlyArray<T>,
  activeSiteId: string | null
): T[] {
  return activeSiteId ? sites.filter((s) => s.id === activeSiteId) : [];
}

export function useCanFetchSites(): boolean {
  const { keys, ready } = useEffectivePermissions();
  return shouldFetchSites(keys, ready);
}

export function useActiveSiteOnly() {
  const sites = useSiteStore((s) => s.sites);
  const activeSiteId = useSiteStore((s) => s.activeSiteId);
  return activeSiteOnly(sites, activeSiteId);
}

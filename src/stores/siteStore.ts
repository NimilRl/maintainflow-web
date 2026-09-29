/**
 * @file siteStore.ts
 * @description Zustand store for active facility / site scope.
 * Per rules.md §3 and architecture.md §State: active_site_id lives in client
 * session state, NEVER in the JWT.
 */
import { create } from "zustand";
import { unwrapArray } from "@/lib/api/unwrap";

export interface Site {
  id: string;
  name: string;
  isDefault?: boolean;
}

export interface SiteState {
  activeSiteId: string | null;
  sites: Site[];
  setActiveSiteId: (siteId: string) => void;
  setSites: (sites: Site[]) => void;
  clearSites: () => void;
}

export const useSiteStore = create<SiteState>((set) => ({
  activeSiteId: null,
  sites: [],

  setActiveSiteId: (siteId: string) =>
    set({
      activeSiteId: siteId,
    }),

  setSites: (sites: Site[]) => {
    const safeSites = unwrapArray<Site>(sites);
    set({
      sites: safeSites,
      activeSiteId: safeSites.length > 0 ? (safeSites.find((s) => s.isDefault)?.id || safeSites[0].id) : null,
    });
  },

  clearSites: () =>
    set({
      activeSiteId: null,
      sites: [],
    }),
}));

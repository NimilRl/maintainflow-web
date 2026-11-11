/**
 * @file siteStore.ts
 * @description Zustand store for active facility / site scope.
 * Per rules.md §3 and architecture.md §State: active_site_id lives in client
 * session state, NEVER in the JWT.
 */
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { unwrapArray } from "@/lib/api/unwrap";

export interface Site {
  id: string;
  name: string;
  timezone?: string;
  isDefault?: boolean;
}

export interface SiteState {
  activeSiteId: string | null;
  sites: Site[];
  setActiveSiteId: (siteId: string) => void;
  setSites: (sites: Site[]) => void;
  addSite: (site: Site) => void;
  clearSites: () => void;
  getActiveSiteTimezone: () => string;
}

export const useSiteStore = create<SiteState>()(
  persist(
    (set, get) => ({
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
          activeSiteId:
            safeSites.length > 0
              ? safeSites.find((s) => s.isDefault)?.id || safeSites[0].id
              : null,
        });
      },

      addSite: (site: Site) =>
        set((state) => {
          const safeSites = unwrapArray<Site>(state.sites);
          const exists = safeSites.some((s) => s.id === site.id);
          const updated = exists
            ? safeSites.map((s) => (s.id === site.id ? site : s))
            : [...safeSites, site];
          return {
            sites: updated,
            activeSiteId: site.id,
          };
        }),

      clearSites: () =>
        set({
          activeSiteId: null,
          sites: [],
        }),

      getActiveSiteTimezone: () => {
        const { sites, activeSiteId } = get();
        const active = sites.find((s) => s.id === activeSiteId);
        return active?.timezone || "America/Detroit";
      },
    }),
    {
      name: "maintainflow_site_storage",
    }
  )
);

import { describe, it, expect, beforeEach, vi } from "vitest";
import { useSiteStore } from "@/stores/siteStore";

function createStorageMock() {
  let store: Record<string, string> = {};
  return {
    getItem: (key: string) => store[key] ?? null,
    setItem: (key: string, value: string) => {
      store[key] = value;
    },
    removeItem: (key: string) => {
      delete store[key];
    },
    clear: () => {
      store = {};
    },
    key: (index: number) => Object.keys(store)[index] ?? null,
    get length() {
      return Object.keys(store).length;
    },
  };
}

describe("Sites & Facility Management", () => {
  beforeEach(() => {
    const storageMock = createStorageMock();
    vi.stubGlobal("window", { localStorage: storageMock });
    vi.stubGlobal("localStorage", storageMock);
    useSiteStore.getState().clearSites();
  });

  it("stores active site and appends new sites with addSite", () => {
    const store = useSiteStore.getState();
    expect(store.sites.length).toBe(0);
    expect(store.activeSiteId).toBeNull();

    // 1. Initial sites
    store.setSites([
      { id: "site-1", name: "Main Facility Brampton", timezone: "America/Toronto", isDefault: true },
    ]);

    expect(useSiteStore.getState().sites.length).toBe(1);
    expect(useSiteStore.getState().activeSiteId).toBe("site-1");
    expect(useSiteStore.getState().getActiveSiteTimezone()).toBe("America/Toronto");

    // 2. Add new facility via addSite
    useSiteStore.getState().addSite({
      id: "site-2",
      name: "West Coast Assembly",
      timezone: "America/Vancouver",
    });

    const updated = useSiteStore.getState();
    expect(updated.sites.length).toBe(2);
    // Newly added site is automatically set as active
    expect(updated.activeSiteId).toBe("site-2");
    expect(updated.getActiveSiteTimezone()).toBe("America/Vancouver");

    // 3. Switch back to site-1
    updated.setActiveSiteId("site-1");
    expect(useSiteStore.getState().activeSiteId).toBe("site-1");
    expect(useSiteStore.getState().getActiveSiteTimezone()).toBe("America/Toronto");
  });

  it("updates existing site properties if addSite called with existing id", () => {
    const store = useSiteStore.getState();
    store.setSites([
      { id: "site-alpha", name: "Alpha Plant", timezone: "America/Chicago" },
    ]);

    store.addSite({
      id: "site-alpha",
      name: "Alpha Plant - Renamed",
      timezone: "America/Denver",
    });

    const current = useSiteStore.getState();
    expect(current.sites.length).toBe(1);
    expect(current.sites[0].name).toBe("Alpha Plant - Renamed");
    expect(current.sites[0].timezone).toBe("America/Denver");
    expect(current.activeSiteId).toBe("site-alpha");
  });
});

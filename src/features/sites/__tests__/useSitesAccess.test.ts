/** F4: /sites is only fetched when the user has sites.read; otherwise the active site only. */
import { describe, it, expect } from "vitest";
import { shouldFetchSites, activeSiteOnly } from "../hooks/useSitesAccess";

describe("shouldFetchSites", () => {
  it("fetches when sites.read is held", () => {
    expect(shouldFetchSites(new Set(["sites.read", "work_orders.read"]), true)).toBe(true);
  });
  it("does NOT fetch for a technician without sites.read (no 403)", () => {
    expect(shouldFetchSites(new Set(["work_orders.read", "plans.read"]), true)).toBe(false);
  });
  it("waits while the permission list is still loading", () => {
    expect(shouldFetchSites(null, false)).toBe(false);
  });
  it("keeps the old behaviour when the backend sends no list once /auth/me settled", () => {
    expect(shouldFetchSites(null, true)).toBe(true);
  });
});

describe("activeSiteOnly", () => {
  const sites = [{ id: "a", name: "A" }, { id: "b", name: "B" }];
  it("returns just the active site", () => {
    expect(activeSiteOnly(sites, "b")).toEqual([{ id: "b", name: "B" }]);
  });
  it("returns nothing when no site is active", () => {
    expect(activeSiteOnly(sites, null)).toEqual([]);
  });
});

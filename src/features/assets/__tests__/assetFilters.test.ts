/**
 * Tests for the Assets list server-side filters (JOB 4): values are validated, and the hook forwards them
 * to GET /assets as query params instead of filtering one page client-side.
 */
import { describe, it, expect } from "vitest";
import { parseAssetStatus, parseAssetCriticality } from "../assetFilters";
import { getAssetsControllerFindAllUrl } from "@/lib/api/generated/assets/assets";

describe("parseAssetStatus", () => {
  it.each(["online", "offline_planned", "offline_unplanned", "decommissioned"])("accepts %s", (v) => {
    expect(parseAssetStatus(v)).toBe(v);
  });
  it.each(["all", "", "ONLINE", "broken", null, undefined])("drops %s", (v) => {
    expect(parseAssetStatus(v)).toBeUndefined();
  });
});

describe("parseAssetCriticality", () => {
  it.each(["low", "medium", "high"])("accepts %s", (v) => expect(parseAssetCriticality(v)).toBe(v));
  it.each(["all", "critical", "", null, undefined])("drops %s", (v) => {
    expect(parseAssetCriticality(v)).toBeUndefined();
  });
});

describe("GET /assets URL", () => {
  it("carries status and criticality as server-side params", () => {
    const url = getAssetsControllerFindAllUrl({
      status: "offline_unplanned",
      criticality: "high",
      page: 2,
      pageSize: 25,
    });
    expect(url).toContain("status=offline_unplanned");
    expect(url).toContain("criticality=high");
    expect(url).toContain("page=2");
  });

  it("omits filters that are not set", () => {
    const url = getAssetsControllerFindAllUrl({ page: 1, pageSize: 25, status: undefined });
    expect(url).not.toContain("status=");
    expect(url).not.toContain("criticality=");
  });
});

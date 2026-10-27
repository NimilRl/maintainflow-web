/**
 * Tests for the honest-count helpers (FIX-CAP-3): totals come from meta.total, never from a capped page.
 */
import { describe, it, expect } from "vitest";
import { readMetaTotal, countFromPage, formatHonestCount, formatBadgeCount } from "../counts";

describe("readMetaTotal", () => {
  it("reads meta.total", () => expect(readMetaTotal({ data: [], meta: { total: 43 } })).toBe(43));
  it("accepts zero", () => expect(readMetaTotal({ data: [], meta: { total: 0 } })).toBe(0));
  it.each([null, undefined, [], { data: [] }, { meta: {} }, { meta: { total: "5" } }, { meta: { total: -1 } }])(
    "returns null for %j",
    (input) => expect(readMetaTotal(input)).toBeNull()
  );
});

describe("countFromPage", () => {
  it("uses meta.total even when the page holds fewer rows (pageSize=1 count query)", () => {
    expect(countFromPage({ data: [{}], meta: { total: 119 } }, 1, 1, 1)).toEqual({ kind: "exact", value: 119 });
  });
  it("is exact on a short first page without meta", () => {
    expect(countFromPage([1, 2, 3], 3, 1, 25)).toEqual({ kind: "exact", value: 3 });
  });
  it("is a lower bound on a full page without meta", () => {
    expect(countFromPage([], 20, 1, 20)).toEqual({ kind: "atLeast", value: 20 });
  });
  it("is a lower bound on a later page without meta", () => {
    expect(countFromPage([], 5, 3, 20)).toEqual({ kind: "atLeast", value: 45 });
  });
});

describe("formatting", () => {
  it("formats exact and lower-bound counts", () => {
    expect(formatHonestCount({ kind: "exact", value: 7 })).toBe("7");
    expect(formatHonestCount({ kind: "atLeast", value: 20 })).toBe("20+");
  });
  it("caps badge text but keeps lower bounds honest", () => {
    expect(formatBadgeCount({ kind: "exact", value: 250 })).toBe("99+");
    expect(formatBadgeCount({ kind: "exact", value: 12 })).toBe("12");
    expect(formatBadgeCount({ kind: "atLeast", value: 20 })).toBe("20+");
  });
});

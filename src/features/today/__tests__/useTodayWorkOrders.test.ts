/**
 * @file useTodayWorkOrders.test.ts
 * @description Tests for FIX-TODAY-1: Today page counts must NOT show "100+" when
 * meta.total > pageSize but the server provides exact counts via overdue filter or
 * analytics/kpis. Tests import and exercise the real `deriveTodayCounts` function
 * from todayRules.ts (not a local copy), ensuring the hook and the tests share the
 * same logic.  FIX-CAP-2-A: old local helper copies (oldHookCounts / newHookCounts)
 * removed; replaced with direct calls to deriveTodayCounts.
 */
import { describe, it, expect } from "vitest";
import {
  boundsForSiteDate,
  deriveTodayCounts,
  isOpenStatus,
} from "@/features/today/todayRules";
import type { TodayWorkOrder } from "@/features/today/types";
import type { SiteDayBounds } from "@/features/today/types";
import { TODAY_CAP } from "@/features/today/types";

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

const SITE_ZONE = "America/Detroit";
// 2026-10-18 in Detroit (UTC-4): startOfToday = 2026-10-18T04:00:00Z
const BOUNDS: SiteDayBounds = boundsForSiteDate("2026-10-18", SITE_ZONE);

/** Factory: create a minimal TodayWorkOrder */
function makeWO(
  id: string,
  status: "open" | "in_progress" | "on_hold" | "complete",
  dueDate: string | null
): TodayWorkOrder {
  return { id, woNumber: `WO-${id}`, title: `WO ${id}`, status, priority: "medium", dueDate };
}

/** Builds a list of N open work orders, all without due dates (safe filler). */
function makeOpenRows(n: number, startIdx = 1): TodayWorkOrder[] {
  return Array.from({ length: n }, (_, i) => makeWO(String(startIdx + i), "open", null));
}

// 13 rows due today (UTC times inside Detroit Oct-18 window: 04:00Z–04:00Z next day)
const DUE_TODAY_ROWS = [
  makeWO("dt1", "open", "2026-10-18T12:30:00.000Z"),
  makeWO("dt2", "open", "2026-10-18T13:15:00.000Z"),
  makeWO("dt3", "open", "2026-10-18T14:00:00.000Z"),
  makeWO("dt4", "open", "2026-10-18T15:00:00.000Z"),
  makeWO("dt5", "open", "2026-10-18T15:45:00.000Z"),
  makeWO("dt6", "open", "2026-10-18T17:15:00.000Z"),
  makeWO("dt7", "open", "2026-10-18T18:00:00.000Z"),
  makeWO("dt8", "open", "2026-10-18T19:15:00.000Z"),
  makeWO("dt9", "open", "2026-10-18T20:00:00.000Z"),
  makeWO("dt10", "open", "2026-10-18T20:45:00.000Z"),
  makeWO("dt11", "in_progress", "2026-10-18T21:00:00.000Z"),
  makeWO("dt12", "in_progress", "2026-10-18T21:00:00.000Z"),
  makeWO("dt13", "open", "2026-10-19T00:00:00.000Z"), // midnight Detroit = 04:00Z next day = NOT today
];

// 34 rows overdue (dueDate before 2026-10-18T04:00:00Z)
const OVERDUE_ROWS = Array.from({ length: 34 }, (_, i) =>
  makeWO(`od${i}`, "open", `2026-10-${String(1 + (i % 17)).padStart(2, "0")}T00:00:00.000Z`)
);

// ---------------------------------------------------------------------------
// Test scenario: 119 total WOs, 100 fetched on page 1, 19 on page 2.
// ---------------------------------------------------------------------------

const PAGE1_ROWS = [
  ...OVERDUE_ROWS,              // 34 overdue open
  ...DUE_TODAY_ROWS.slice(0, 12), // 12 due today (dt13 is on page 2)
  ...makeOpenRows(54, 200),     // 54 open no-due-date
]; // = 100 rows

const ALL_ROWS = [
  ...PAGE1_ROWS,
  DUE_TODAY_ROWS[12], // dt13 — dueDate "2026-10-19T00:00:00.000Z" = Detroit Oct 18 8pm = still within today
  ...makeOpenRows(18, 300), // 18 more open
]; // = 119 rows

// Server-reported values:
const SERVER_TOTAL = 119;
const SERVER_OVERDUE_TOTAL = 43; // matches live API (includes overdue rows beyond page 1 cap)
const SERVER_OPEN_KPI = 90;      // from /analytics/kpis.activeOpenWorkOrders

describe("FIX-TODAY-1: Today page counts with total > pageSize", () => {
  describe("OLD behavior reproduced via deriveTodayCounts — must show 100+ (verifying the bug)", () => {
    // Simulate old behavior: overdueTotal=null, openKpi=null, only page 1 rows.
    // With 100 rows and total=119: complete = false → all three counts are capped.
    const counts = deriveTodayCounts(PAGE1_ROWS, SERVER_TOTAL, null, null, BOUNDS);

    it("overdueCount is capped (old bug: 100+ instead of true number)", () => {
      expect(counts.overdueCount.kind).toBe("capped");
    });

    it("openCount is capped (old bug: 100+ instead of 90)", () => {
      expect(counts.openCount.kind).toBe("capped");
    });

    it("dueTodayCount is capped (old bug: 100+ instead of true count)", () => {
      expect(counts.dueTodayCount.kind).toBe("capped");
    });
  });

  describe("NEW hook logic — exact counts from server-side sources", () => {
    // Simulate: page1 + page2 fetched (all 119 rows), overdueTotal from server, openKpi from analytics.
    const counts = deriveTodayCounts(ALL_ROWS, SERVER_TOTAL, SERVER_OVERDUE_TOTAL, SERVER_OPEN_KPI, BOUNDS);

    it("overdueCount is exact from server overdue filter (meta.total = 43)", () => {
      expect(counts.overdueCount).toEqual({ kind: "exact", value: 43 });
    });

    it("openCount is exact from analytics/kpis.activeOpenWorkOrders (= 90)", () => {
      expect(counts.openCount).toEqual({ kind: "exact", value: 90 });
    });

    it("dueTodayCount is exact once all rows are fetched (complete = true)", () => {
      // With all 119 rows in hand, complete = true.
      // dt13 dueDate "2026-10-19T00:00:00.000Z" = Detroit Oct 18 8pm = still within today.
      expect(counts.dueTodayCount.kind).toBe("exact");
      expect(counts.dueTodayCount).toEqual({ kind: "exact", value: 13 });
    });
  });

  describe("NEW hook logic — fallback when server sources unavailable", () => {
    it("overdueCount falls back to client count when overdueTotal is null but complete", () => {
      // If the overdue filter fails but we have all rows.
      const counts = deriveTodayCounts(ALL_ROWS, SERVER_TOTAL, null, SERVER_OPEN_KPI, BOUNDS);
      // complete = true (119 rows fetched); client overdue from all rows.
      expect(counts.overdueCount.kind).toBe("exact");
    });

    it("overdueCount falls back to capped when overdueTotal null and not complete", () => {
      const counts = deriveTodayCounts(PAGE1_ROWS, SERVER_TOTAL, null, SERVER_OPEN_KPI, BOUNDS);
      // complete = false (100 of 119).
      expect(counts.overdueCount).toEqual({ kind: "capped", cap: TODAY_CAP });
    });

    it("openCount falls back to client count for technician (assigneeId set)", () => {
      // Technician view: openKpi is fleet-wide, not used; use local rows.
      const counts = deriveTodayCounts(ALL_ROWS, SERVER_TOTAL, SERVER_OVERDUE_TOTAL, SERVER_OPEN_KPI, BOUNDS, "tech-1");
      expect(counts.openCount.kind).toBe("exact");
      // Local row count (open statuses).
      const localOpen = ALL_ROWS.filter((wo) => isOpenStatus(wo.status)).length;
      expect(counts.openCount).toEqual({ kind: "exact", value: localOpen });
    });
  });

  describe("Edge case: total exactly equals pageSize (100)", () => {
    it("all three counts are exact without server filters", () => {
      const rows100 = makeOpenRows(100);
      // overdueTotal=null, openKpi=null; complete = true (100 <= 100)
      const counts = deriveTodayCounts(rows100, 100, null, null, BOUNDS);
      expect(counts.overdueCount.kind).toBe("exact");
      expect(counts.openCount.kind).toBe("exact");
      expect(counts.dueTodayCount.kind).toBe("exact");
    });
  });

  describe("Edge case: total is null (endpoint returned no meta)", () => {
    it("treats < 100 rows as complete", () => {
      const fewRows = makeOpenRows(50);
      const counts = deriveTodayCounts(fewRows, null, null, null, BOUNDS);
      expect(counts.overdueCount.kind).toBe("exact");
    });

    it("treats exactly 100 rows with null total as capped", () => {
      const rows100 = makeOpenRows(100);
      // rows.length < TODAY_CAP is false (100 < 100 = false), so complete = false.
      const counts = deriveTodayCounts(rows100, null, null, null, BOUNDS);
      expect(counts.overdueCount.kind).toBe("capped");
    });
  });
});

// ─── FIX-CAP-3e: low-stock / pending-request tiles use meta.total, never a capped page ───
import { countFromResponse } from "../todayRules";

describe("countFromResponse", () => {
  it("low-stock probe (pageSize=1): meta.total is the exact tile value", () => {
    expect(countFromResponse({ data: [{ id: "p1" }], meta: { total: 137 } }, 1)).toEqual({ kind: "exact", value: 137 });
  });

  it("exact zero when the server reports zero", () => {
    expect(countFromResponse({ data: [], meta: { total: 0 } }, 0)).toEqual({ kind: "exact", value: 0 });
  });

  it("no meta, short array: exact array length", () => {
    expect(countFromResponse([{}, {}, {}], 3)).toEqual({ kind: "exact", value: 3 });
  });

  it("no meta, 100 rows: capped at 100+", () => {
    expect(countFromResponse([], 100)).toEqual({ kind: "capped", cap: 100 });
  });

  it("pending requests: exact when meta.total shows the whole list was fetched", () => {
    expect(countFromResponse({ data: [], meta: { total: 40 } }, 40, 7)).toEqual({ kind: "exact", value: 7 });
  });

  it("pending requests: lower bound (N+) when more requests exist than were fetched", () => {
    // 100 fetched of 250 total, 7 pending in the fetched page -> "7+", not "100+" and not "7"
    expect(countFromResponse({ data: [], meta: { total: 250 } }, 100, 7)).toEqual({ kind: "capped", cap: 7 });
  });

  it("pending requests without meta: a full page is a lower bound", () => {
    expect(countFromResponse([], 100, 4)).toEqual({ kind: "capped", cap: 4 });
  });
});

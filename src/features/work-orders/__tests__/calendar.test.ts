/**
 * Tests for the work order month calendar (JOB 5): grid, month navigation, site-zone day grouping,
 * and the page loader that must never silently drop rows.
 */
import { describe, it, expect } from "vitest";
import { monthGrid, shiftMonth, parseMonth, groupByDueDay } from "../calendarRules";
import { fetchCalendarPages, CALENDAR_PAGE_SIZE } from "../hooks/useWorkOrdersCalendar";

describe("monthGrid", () => {
  it("covers October 2026 (starts Thursday) in 5 Sunday-first weeks", () => {
    const weeks = monthGrid("2026-10");
    expect(weeks).toHaveLength(5);
    expect(weeks[0][0]).toEqual({ date: "2026-09-27", inMonth: false });
    expect(weeks[0][4]).toEqual({ date: "2026-10-01", inMonth: true });
    expect(weeks[4][6]).toEqual({ date: "2026-10-31", inMonth: true });
  });

  it("uses 6 weeks when the month needs them (August 2026) and 4 for a Sunday-start February (2026 is not)", () => {
    expect(monthGrid("2026-08")).toHaveLength(6);
    expect(monthGrid("2026-02")).toHaveLength(4);
  });

  it("marks exactly the days of the month as inMonth", () => {
    expect(monthGrid("2028-02").flat().filter((c) => c.inMonth)).toHaveLength(29);
  });
});

describe("month navigation", () => {
  it("shifts across year boundaries", () => {
    expect(shiftMonth("2026-12", 1)).toBe("2027-01");
    expect(shiftMonth("2026-01", -1)).toBe("2025-12");
  });
  it("falls back to the current month for bad URL input", () => {
    expect(parseMonth("2026-13", "2026-10-27")).toBe("2026-10");
    expect(parseMonth("nope", "2026-10-27")).toBe("2026-10");
    expect(parseMonth(null, "2026-10-27")).toBe("2026-10");
    expect(parseMonth("2026-03", "2026-10-27")).toBe("2026-03");
  });
});

describe("groupByDueDay", () => {
  it("groups by the SITE day, not the UTC day", () => {
    // 2026-10-28T03:30Z is still Oct 27, 23:30 in America/Detroit (EDT, UTC-4)
    const { byDay } = groupByDueDay([{ dueDate: "2026-10-28T03:30:00.000Z" }], "America/Detroit");
    expect([...byDay.keys()]).toEqual(["2026-10-27"]);
  });

  it("counts work orders without a due date instead of dropping them silently", () => {
    const { byDay, undated } = groupByDueDay(
      [{ dueDate: null }, { dueDate: "2026-10-05T12:00:00.000Z" }, { dueDate: "2026-10-05T15:00:00.000Z" }],
      "UTC"
    );
    expect(undated).toBe(1);
    expect(byDay.get("2026-10-05")).toHaveLength(2);
  });
});

describe("fetchCalendarPages", () => {
  const rows = (n: number, from = 0) => Array.from({ length: n }, (_, i) => ({ id: `wo-${from + i}`, dueDate: null }));

  it("loads every page until meta.total is reached", async () => {
    const pages = [rows(100, 0), rows(100, 100), rows(19, 200)];
    const result = await fetchCalendarPages(async (p) => ({ data: pages[p - 1], meta: { total: 219 } }));
    expect(result.workOrders).toHaveLength(219);
    expect(result.truncated).toBe(false);
  });

  it("stops at the page cap and reports truncation with the real total", async () => {
    const result = await fetchCalendarPages(async (p) => ({ data: rows(CALENDAR_PAGE_SIZE, (p - 1) * 100), meta: { total: 5000 } }), 3);
    expect(result.workOrders).toHaveLength(300);
    expect(result.total).toBe(5000);
    expect(result.truncated).toBe(true);
  });

  it("without meta, a short page ends the load", async () => {
    const result = await fetchCalendarPages(async () => rows(7));
    expect(result).toMatchObject({ total: 7, truncated: false });
  });
});

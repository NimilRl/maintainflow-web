/**
 * @file calendarUtils.test.ts
 * @description Unit tests for Calendar utility functions: date parsing, interval generation,
 * overdue detection, grouping, and date navigation.
 */
import { describe, it, expect } from "vitest";
import {
  parseAnchorDate,
  formatDateKey,
  getMonthDays,
  getWeekDays,
  isWorkOrderOverdue,
  groupWorkOrdersByDate,
  navigateDate,
  formatCalendarTitle,
  getPriorityStyles,
} from "../calendarUtils";
import type { WorkOrderSummary } from "../../../types";

describe("calendarUtils", () => {
  describe("parseAnchorDate", () => {
    it("parses valid YYYY-MM-DD correctly without timezone shifts", () => {
      const date = parseAnchorDate("2026-10-15");
      expect(date.getFullYear()).toBe(2026);
      expect(date.getMonth()).toBe(9); // 0-indexed October
      expect(date.getDate()).toBe(15);
    });

    it("falls back to today if input is null or undefined", () => {
      const date = parseAnchorDate(null);
      const now = new Date();
      expect(date.getFullYear()).toBe(now.getFullYear());
      expect(date.getMonth()).toBe(now.getMonth());
      expect(date.getDate()).toBe(now.getDate());
    });
  });

  describe("formatDateKey", () => {
    it("formats a Date to yyyy-MM-dd", () => {
      const date = new Date(2026, 9, 15);
      expect(formatDateKey(date)).toBe("2026-10-15");
    });
  });

  describe("getMonthDays", () => {
    it("returns a grid of days starting on Sunday and ending on Saturday", () => {
      const anchor = new Date(2026, 9, 15); // October 2026
      const days = getMonthDays(anchor);

      // October 2026 starts on Thursday, Oct 1.
      // Grid starts on Sunday, Sep 27, 2026.
      expect(days[0].getDay()).toBe(0); // Sunday
      expect(days[days.length - 1].getDay()).toBe(6); // Saturday
      expect(days.length % 7).toBe(0); // Full weeks
      expect(days.length).toBeGreaterThanOrEqual(28);
      expect(days.length).toBeLessThanOrEqual(42);
    });
  });

  describe("getWeekDays", () => {
    it("returns exactly 7 days starting Sunday to Saturday", () => {
      const anchor = new Date(2026, 9, 15); // Thursday Oct 15
      const days = getWeekDays(anchor);

      expect(days).toHaveLength(7);
      expect(days[0].getDay()).toBe(0);
      expect(days[6].getDay()).toBe(6);
    });
  });

  describe("isWorkOrderOverdue", () => {
    it("flags past dates as overdue for open work orders", () => {
      const pastWo = {
        dueDate: "2020-01-01T12:00:00Z",
        status: "open",
      };
      expect(isWorkOrderOverdue(pastWo)).toBe(true);
    });

    it("does NOT flag complete or cancelled work orders as overdue", () => {
      expect(
        isWorkOrderOverdue({
          dueDate: "2020-01-01T12:00:00Z",
          status: "complete",
        })
      ).toBe(false);

      expect(
        isWorkOrderOverdue({
          dueDate: "2020-01-01T12:00:00Z",
          status: "cancelled",
        })
      ).toBe(false);
    });

    it("does NOT flag future dates as overdue", () => {
      expect(
        isWorkOrderOverdue({
          dueDate: "2099-01-01T12:00:00Z",
          status: "open",
        })
      ).toBe(false);
    });

    it("returns false if dueDate is missing", () => {
      expect(
        isWorkOrderOverdue({
          dueDate: null,
          status: "open",
        })
      ).toBe(false);
    });
  });

  describe("groupWorkOrdersByDate", () => {
    it("groups work orders by yyyy-MM-dd and sorts by priority", () => {
      const sampleWos = [
        {
          id: "wo-1",
          title: "Low Priority Maintenance",
          dueDate: "2026-10-15T10:00:00Z",
          priority: "low",
          status: "open",
        },
        {
          id: "wo-2",
          title: "Critical Emergency Pump",
          dueDate: "2026-10-15T09:00:00Z",
          priority: "high",
          status: "in_progress",
        },
        {
          id: "wo-3",
          title: "Next Day Task",
          dueDate: "2026-10-16T14:00:00Z",
          priority: "medium",
          status: "open",
        },
      ] as unknown as WorkOrderSummary[];

      const grouped = groupWorkOrdersByDate(sampleWos);

      expect(Object.keys(grouped)).toContain("2026-10-15");
      expect(Object.keys(grouped)).toContain("2026-10-16");
      expect(grouped["2026-10-15"]).toHaveLength(2);

      // High priority should be first
      expect(grouped["2026-10-15"][0].id).toBe("wo-2");
      expect(grouped["2026-10-15"][1].id).toBe("wo-1");
    });
  });

  describe("navigateDate", () => {
    it("navigates next month in month mode", () => {
      const start = new Date(2026, 9, 15);
      const next = navigateDate(start, "month", "next");
      expect(next.getMonth()).toBe(10); // November
    });

    it("navigates prev month in month mode", () => {
      const start = new Date(2026, 9, 15);
      const prev = navigateDate(start, "month", "prev");
      expect(prev.getMonth()).toBe(8); // September
    });

    it("navigates today", () => {
      const start = new Date(2020, 0, 1);
      const today = navigateDate(start, "month", "today");
      const now = new Date();
      expect(today.getDate()).toBe(now.getDate());
      expect(today.getMonth()).toBe(now.getMonth());
      expect(today.getFullYear()).toBe(now.getFullYear());
    });
  });

  describe("formatCalendarTitle", () => {
    it("formats title correctly for month mode", () => {
      const d = new Date(2026, 9, 15);
      expect(formatCalendarTitle(d, "month")).toBe("October 2026");
    });

    it("formats title correctly for day mode", () => {
      const d = new Date(2026, 9, 15); // Thursday Oct 15 2026
      expect(formatCalendarTitle(d, "day")).toBe("Thursday, October 15, 2026");
    });
  });

  describe("getPriorityStyles", () => {
    it("returns correct design tokens for high priority", () => {
      const styles = getPriorityStyles("high");
      expect(styles.badgeText).toBe("text-danger");
      expect(styles.dotBg).toBe("bg-danger");
    });

    it("returns correct design tokens for medium priority", () => {
      const styles = getPriorityStyles("medium");
      expect(styles.badgeText).toBe("text-warning");
      expect(styles.dotBg).toBe("bg-warning");
    });
  });
});

/**
 * @file workloadUtils.test.ts
 * @description Unit tests for Workload utility functions: capacity calculations,
 * aggregation matrix, row and column totals, and navigation.
 */
import { describe, it, expect } from "vitest";
import {
  getUtilizationStatus,
  getWorkloadColumns,
  getWorkOrderHours,
  computeWorkloadMatrix,
  navigateWorkloadDate,
  formatWorkloadTitle,
  getUtilizationStyles,
} from "../workloadUtils";
import type { WorkOrderSummary } from "../../../types";

describe("workloadUtils", () => {
  describe("getUtilizationStatus", () => {
    it("flags under capacity when below 75%", () => {
      expect(getUtilizationStatus(5, 8)).toBe("under");
      expect(getUtilizationStatus(25, 40)).toBe("under");
    });

    it("flags optimal capacity between 75% and 100%", () => {
      expect(getUtilizationStatus(6, 8)).toBe("optimal"); // 75%
      expect(getUtilizationStatus(8, 8)).toBe("optimal"); // 100%
      expect(getUtilizationStatus(35, 40)).toBe("optimal");
    });

    it("flags over capacity when greater than 100%", () => {
      expect(getUtilizationStatus(9, 8)).toBe("over"); // 112.5%
      expect(getUtilizationStatus(45, 40)).toBe("over");
    });
  });

  describe("getWorkloadColumns", () => {
    it("returns 7 day columns for week period", () => {
      const anchor = new Date(2026, 9, 15);
      const cols = getWorkloadColumns("week", anchor);
      expect(cols).toHaveLength(7);
      expect(cols[0].label).toBe("Sun");
      expect(cols[6].label).toBe("Sat");
    });

    it("returns weekly columns for month period", () => {
      const anchor = new Date(2026, 9, 15); // October 2026
      const cols = getWorkloadColumns("month", anchor);
      expect(cols.length).toBeGreaterThanOrEqual(4);
      expect(cols[0].label).toBe("Week 1");
    });
  });

  describe("getWorkOrderHours", () => {
    it("computes hours from estimatedHours and estimatedMinutes", () => {
      const wo = {
        estimatedHours: 3,
        estimatedMinutes: 30,
      } as WorkOrderSummary;
      expect(getWorkOrderHours(wo)).toBe(3.5);
    });

    it("defaults to 1 hour if no estimates provided", () => {
      const wo = {
        estimatedHours: null,
        estimatedMinutes: null,
      } as WorkOrderSummary;
      expect(getWorkOrderHours(wo)).toBe(1);
    });
  });

  describe("computeWorkloadMatrix", () => {
    const mockWos: WorkOrderSummary[] = [
      {
        id: "wo-1",
        title: "Assigned to Alice",
        dueDate: "2026-10-14T10:00:00Z", // Wednesday
        estimatedHours: 4,
        assignees: [
          {
            userId: "user-1",
            user: { id: "user-1", firstName: "Alice", lastName: "Smith" },
          },
        ],
      } as unknown as WorkOrderSummary,
      {
        id: "wo-2",
        title: "Assigned to Alice (Heavy)",
        dueDate: "2026-10-14T14:00:00Z",
        estimatedHours: 5,
        assignees: [
          {
            userId: "user-1",
            user: { id: "user-1", firstName: "Alice", lastName: "Smith" },
          },
        ],
      } as unknown as WorkOrderSummary,
      {
        id: "wo-3",
        title: "Assigned to Bob",
        dueDate: "2026-10-15T09:00:00Z", // Thursday
        estimatedHours: 6,
        assignees: [
          {
            userId: "user-2",
            user: { id: "user-2", firstName: "Bob", lastName: "Jones" },
          },
        ],
      } as unknown as WorkOrderSummary,
      {
        id: "wo-4",
        title: "Unassigned Maintenance",
        dueDate: "2026-10-15T11:00:00Z",
        estimatedHours: 2,
        assignees: [],
      } as unknown as WorkOrderSummary,
    ];

    it("aggregates matrix with technician rows and an Unassigned row", () => {
      const anchor = new Date(2026, 9, 15);
      const matrix = computeWorkloadMatrix(mockWos, [], "week", anchor);

      // Should have Alice, Bob, and Unassigned
      const techNames = matrix.rows.map((r) => r.name);
      expect(techNames).toContain("Alice Smith");
      expect(techNames).toContain("Bob Jones");
      expect(techNames).toContain("Unassigned");

      // Check Alice's total hours: 4h + 5h = 9h
      const aliceRow = matrix.rows.find((r) => r.userId === "user-1");
      expect(aliceRow).toBeDefined();
      expect(aliceRow!.totalHours).toBe(9);
      expect(aliceRow!.totalWorkOrders).toBe(2);

      // Check Wednesday cell for Alice: 9h in an 8h day = over capacity!
      const wedCell = aliceRow!.cells.find((c) => c.label === "Wed");
      expect(wedCell).toBeDefined();
      expect(wedCell!.hours).toBe(9);
      expect(wedCell!.status).toBe("over");

      // Check Bob: 6h on Thursday = optimal capacity (75%)
      const bobRow = matrix.rows.find((r) => r.userId === "user-2");
      expect(bobRow).toBeDefined();
      expect(bobRow!.totalHours).toBe(6);
      const thuCell = bobRow!.cells.find((c) => c.label === "Thu");
      expect(thuCell!.status).toBe("optimal");

      // Check Unassigned row
      const unassignedRow = matrix.rows.find((r) => r.userId === "unassigned");
      expect(unassignedRow).toBeDefined();
      expect(unassignedRow!.totalHours).toBe(2);
      expect(unassignedRow!.totalWorkOrders).toBe(1);

      // Check Grand Total: 9h + 6h + 2h = 17h
      expect(matrix.grandTotalHours).toBe(17);
      expect(matrix.grandTotalWorkOrders).toBe(4);
    });
  });

  describe("navigateWorkloadDate", () => {
    it("navigates forward by week in week mode", () => {
      const start = new Date(2026, 9, 15);
      const next = navigateWorkloadDate(start, "week", "next");
      expect(next.getDate()).toBe(22);
    });

    it("navigates forward by month in month mode", () => {
      const start = new Date(2026, 9, 15);
      const next = navigateWorkloadDate(start, "month", "next");
      expect(next.getMonth()).toBe(10);
    });
  });

  describe("formatWorkloadTitle", () => {
    it("formats week range title properly", () => {
      const d = new Date(2026, 9, 15);
      const title = formatWorkloadTitle(d, "week");
      expect(title).toMatch(/Oct \d+ – \d+, 2026/);
    });

    it("formats month title properly", () => {
      const d = new Date(2026, 9, 15);
      const title = formatWorkloadTitle(d, "month");
      expect(title).toBe("October 2026");
    });
  });

  describe("getUtilizationStyles", () => {
    it("returns correct design tokens for over capacity", () => {
      const styles = getUtilizationStyles("over", 10);
      expect(styles.text).toContain("text-danger");
      expect(styles.bg).toContain("bg-danger/10");
    });

    it("returns correct design tokens for optimal capacity", () => {
      const styles = getUtilizationStyles("optimal", 7);
      expect(styles.text).toContain("text-success");
      expect(styles.bg).toContain("bg-success/10");
    });
  });
});

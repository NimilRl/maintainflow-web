/**
 * @file workloadUtils.ts
 * @description Pure utility functions for Workload view capacity aggregation,
 * technician assignment matrix calculations, utilization metrics, and styling.
 */
import {
  startOfWeek,
  endOfWeek,
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  eachWeekOfInterval,
  format,
  parseISO,
  isValid,
  isSameDay,
  isWithinInterval,
  addWeeks,
  subWeeks,
  addMonths,
  subMonths,
} from "date-fns";
import type { WorkOrderSummary } from "../../types";

export type WorkloadPeriod = "week" | "month";
export type UtilizationStatus = "under" | "optimal" | "over";

export interface WorkloadColumnDef {
  key: string;
  label: string;
  subLabel: string;
  dateStart: Date;
  dateEnd: Date;
}

export interface WorkloadCellData {
  key: string;
  label: string;
  hours: number;
  workOrderCount: number;
  workOrders: WorkOrderSummary[];
  capacity: number;
  utilization: number; // 0 - 100+ %
  status: UtilizationStatus;
}

export interface WorkloadRowData {
  userId: string; // user UUID or "unassigned"
  name: string;
  email?: string;
  roleName?: string;
  avatarUrl?: string | null;
  cells: WorkloadCellData[];
  totalHours: number;
  totalWorkOrders: number;
  totalCapacity: number;
  totalUtilization: number;
  status: UtilizationStatus;
}

export interface WorkloadColumnTotal {
  key: string;
  label: string;
  hours: number;
  workOrderCount: number;
  capacity: number;
  utilization: number;
  status: UtilizationStatus;
}

export interface WorkloadMatrix {
  columns: WorkloadColumnDef[];
  rows: WorkloadRowData[];
  columnTotals: WorkloadColumnTotal[];
  grandTotalHours: number;
  grandTotalWorkOrders: number;
  grandTotalCapacity: number;
  grandTotalUtilization: number;
}

/** Standard working capacities: 8h/day, 40h/week */
export const DAILY_CAPACITY_HOURS = 8;
export const WEEKLY_CAPACITY_HOURS = 40;

/**
 * Determine utilization status based on assigned hours vs capacity.
 * Under: < 75% capacity
 * Optimal: 75% - 100% capacity
 * Over: > 100% capacity
 */
export function getUtilizationStatus(hours: number, capacity: number): UtilizationStatus {
  if (capacity <= 0) return hours > 0 ? "over" : "under";
  const ratio = hours / capacity;
  if (ratio > 1.0) return "over";
  if (ratio >= 0.75) return "optimal";
  return "under";
}

/**
 * Return semantic design tokens and classes for utilization badges & cell backgrounds.
 */
export function getUtilizationStyles(status: UtilizationStatus, hours: number = 0): {
  bg: string;
  text: string;
  border: string;
  indicator: string;
} {
  if (hours === 0) {
    return {
      bg: "bg-muted/15",
      text: "text-muted-foreground",
      border: "border-border/60",
      indicator: "bg-muted-foreground/30",
    };
  }

  switch (status) {
    case "over":
      return {
        bg: "bg-danger/10",
        text: "text-danger font-semibold",
        border: "border-danger/30",
        indicator: "bg-danger",
      };
    case "optimal":
      return {
        bg: "bg-success/10",
        text: "text-success font-semibold",
        border: "border-success/30",
        indicator: "bg-success",
      };
    case "under":
    default:
      return {
        bg: "bg-muted/40",
        text: "text-foreground",
        border: "border-border",
        indicator: "bg-info",
      };
  }
}

/**
 * Generate columns for the workload grid based on period (week = 7 days, month = 4-5 weeks).
 */
export function getWorkloadColumns(period: WorkloadPeriod, anchorDate: Date): WorkloadColumnDef[] {
  if (period === "week") {
    const weekStart = startOfWeek(anchorDate, { weekStartsOn: 0 });
    const weekEnd = endOfWeek(anchorDate, { weekStartsOn: 0 });
    const days = eachDayOfInterval({ start: weekStart, end: weekEnd });

    return days.map((day) => ({
      key: format(day, "yyyy-MM-dd"),
      label: format(day, "EEE"),
      subLabel: format(day, "MMM d"),
      dateStart: day,
      dateEnd: day,
    }));
  }

  // Month period: group by calendar weeks in the month
  const mStart = startOfMonth(anchorDate);
  const mEnd = endOfMonth(anchorDate);
  const weeks = eachWeekOfInterval({ start: mStart, end: mEnd }, { weekStartsOn: 0 });

  return weeks.map((wStart, idx) => {
    const wEnd = endOfWeek(wStart, { weekStartsOn: 0 });
    return {
      key: `W${idx + 1}-${format(wStart, "yyyy-MM-dd")}`,
      label: `Week ${idx + 1}`,
      subLabel: `${format(wStart, "MMM d")} - ${format(wEnd, "d")}`,
      dateStart: wStart,
      dateEnd: wEnd,
    };
  });
}

/**
 * Helper to get the effective hours of a work order (estimatedHours + estimatedMinutes / 60, fallback 1h if 0).
 */
export function getWorkOrderHours(wo: WorkOrderSummary): number {
  const h = wo.estimatedHours || 0;
  const m = wo.estimatedMinutes || 0;
  const total = h + m / 60;
  // If no estimate is specified, default to 1 estimated hour so workload can still count it
  return total > 0 ? Number(total.toFixed(2)) : 1;
}

/**
 * Check if a work order falls into a column's interval.
 */
export function isWorkOrderInColumn(wo: WorkOrderSummary, col: WorkloadColumnDef): boolean {
  const dateStr = wo.dueDate || wo.startDate;
  if (!dateStr) return false;

  try {
    const d = parseISO(dateStr);
    if (!isValid(d)) return false;

    if (isSameDay(col.dateStart, col.dateEnd)) {
      return isSameDay(d, col.dateStart);
    }
    return isWithinInterval(d, { start: col.dateStart, end: col.dateEnd });
  } catch {
    return false;
  }
}

export interface KnownTechnician {
  id: string;
  name: string;
  email?: string;
  avatarUrl?: string | null;
  roleName?: string;
}

/**
 * Aggregate work orders into a comprehensive WorkloadMatrix per technician and period.
 */
export function computeWorkloadMatrix(
  workOrders: WorkOrderSummary[],
  knownUsers: KnownTechnician[] = [],
  period: WorkloadPeriod = "week",
  anchorDate: Date = new Date()
): WorkloadMatrix {
  const columns = getWorkloadColumns(period, anchorDate);
  const cellCapacity = period === "week" ? DAILY_CAPACITY_HOURS : WEEKLY_CAPACITY_HOURS;

  // Build a distinct map of all technicians (from knownUsers + assignees found on work orders)
  const techMap = new Map<string, KnownTechnician>();

  for (const u of knownUsers) {
    if (u.id && u.name) {
      techMap.set(u.id, u);
    }
  }

  for (const wo of workOrders) {
    if (wo.assignees && Array.isArray(wo.assignees)) {
      for (const a of wo.assignees) {
        if (a.userId && a.user && !techMap.has(a.userId)) {
          techMap.set(a.userId, {
            id: a.userId,
            name: `${a.user.firstName || ""} ${a.user.lastName || ""}`.trim() || a.user.email || "Technician",
            email: a.user.email,
          });
        }
      }
    }
  }

  // Create row records for all technicians + 1 Unassigned row
  const technicianList = Array.from(techMap.values()).sort((a, b) => a.name.localeCompare(b.name));

  const allRowsToProcess: Array<{ id: string; name: string; email?: string; avatarUrl?: string | null }> = [
    ...technicianList,
    { id: "unassigned", name: "Unassigned", email: "" },
  ];

  const rows: WorkloadRowData[] = [];

  for (const tech of allRowsToProcess) {
    const isUnassignedRow = tech.id === "unassigned";

    // Find all work orders for this technician
    const techWos = workOrders.filter((wo) => {
      const hasAssignees = wo.assignees && Array.isArray(wo.assignees) && wo.assignees.length > 0;
      if (isUnassignedRow) {
        return !hasAssignees;
      }
      return hasAssignees && wo.assignees!.some((a) => a.userId === tech.id);
    });

    const cells: WorkloadCellData[] = [];
    let rowTotalHours = 0;
    let rowTotalWos = 0;

    for (const col of columns) {
      const cellWos = techWos.filter((wo) => isWorkOrderInColumn(wo, col));
      const hours = cellWos.reduce((sum, wo) => sum + getWorkOrderHours(wo), 0);
      const roundedHours = Number(hours.toFixed(1));
      const capacity = isUnassignedRow ? 0 : cellCapacity;
      const utilization = capacity > 0 ? Math.round((roundedHours / capacity) * 100) : 0;
      const status = isUnassignedRow
        ? (roundedHours > 0 ? "over" : "under")
        : getUtilizationStatus(roundedHours, capacity);

      cells.push({
        key: col.key,
        label: col.label,
        hours: roundedHours,
        workOrderCount: cellWos.length,
        workOrders: cellWos,
        capacity,
        utilization,
        status,
      });

      rowTotalHours += roundedHours;
      rowTotalWos += cellWos.length;
    }

    const roundedRowTotalHours = Number(rowTotalHours.toFixed(1));
    const totalRowCapacity = isUnassignedRow ? 0 : cellCapacity * columns.length;
    const totalRowUtilization = totalRowCapacity > 0
      ? Math.round((roundedRowTotalHours / totalRowCapacity) * 100)
      : 0;
    const rowStatus = isUnassignedRow
      ? (roundedRowTotalHours > 0 ? "over" : "under")
      : getUtilizationStatus(roundedRowTotalHours, totalRowCapacity);

    rows.push({
      userId: tech.id,
      name: tech.name,
      email: tech.email,
      avatarUrl: tech.avatarUrl,
      cells,
      totalHours: roundedRowTotalHours,
      totalWorkOrders: rowTotalWos,
      totalCapacity: totalRowCapacity,
      totalUtilization: totalRowUtilization,
      status: rowStatus,
    });
  }

  // Compute column totals across all technicians (excluding unassigned for capacity)
  const columnTotals: WorkloadColumnTotal[] = columns.map((col, colIdx) => {
    let colHours = 0;
    let colWos = 0;
    let colCapacity = 0;

    for (const row of rows) {
      const cell = row.cells[colIdx];
      colHours += cell.hours;
      colWos += cell.workOrderCount;
      if (row.userId !== "unassigned") {
        colCapacity += cell.capacity;
      }
    }

    const roundedColHours = Number(colHours.toFixed(1));
    const colUtilization = colCapacity > 0 ? Math.round((roundedColHours / colCapacity) * 100) : 0;
    const colStatus = getUtilizationStatus(roundedColHours, colCapacity);

    return {
      key: col.key,
      label: col.label,
      hours: roundedColHours,
      workOrderCount: colWos,
      capacity: colCapacity,
      utilization: colUtilization,
      status: colStatus,
    };
  });

  const grandTotalHours = Number(columnTotals.reduce((sum, c) => sum + c.hours, 0).toFixed(1));
  const grandTotalWorkOrders = columnTotals.reduce((sum, c) => sum + c.workOrderCount, 0);
  const grandTotalCapacity = columnTotals.reduce((sum, c) => sum + c.capacity, 0);
  const grandTotalUtilization = grandTotalCapacity > 0
    ? Math.round((grandTotalHours / grandTotalCapacity) * 100)
    : 0;

  return {
    columns,
    rows,
    columnTotals,
    grandTotalHours,
    grandTotalWorkOrders,
    grandTotalCapacity,
    grandTotalUtilization,
  };
}

/**
 * Navigate anchor date for workload view.
 */
export function navigateWorkloadDate(
  currentDate: Date,
  period: WorkloadPeriod,
  direction: "prev" | "next" | "today"
): Date {
  if (direction === "today") return new Date();

  if (period === "week") {
    return direction === "next" ? addWeeks(currentDate, 1) : subWeeks(currentDate, 1);
  }
  return direction === "next" ? addMonths(currentDate, 1) : subMonths(currentDate, 1);
}

/**
 * Format title for Workload toolbar.
 */
export function formatWorkloadTitle(currentDate: Date, period: WorkloadPeriod): string {
  if (period === "week") {
    const weekStart = startOfWeek(currentDate, { weekStartsOn: 0 });
    const weekEnd = endOfWeek(currentDate, { weekStartsOn: 0 });
    if (weekStart.getMonth() === weekEnd.getMonth()) {
      return `${format(weekStart, "MMM d")} – ${format(weekEnd, "d, yyyy")}`;
    }
    return `${format(weekStart, "MMM d")} – ${format(weekEnd, "MMM d, yyyy")}`;
  }
  return format(currentDate, "MMMM yyyy");
}

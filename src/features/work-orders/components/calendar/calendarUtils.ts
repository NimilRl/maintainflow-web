/**
 * @file calendarUtils.ts
 * @description Pure utility functions for Calendar view calculations, date range intervals,
 * event grouping, priority styling, and overdue detection.
 */
import {
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  isPast,
  isToday,
  startOfDay,
  addMonths,
  subMonths,
  addWeeks,
  subWeeks,
  addDays,
  subDays,
  format,
  parseISO,
  isValid,
} from "date-fns";
import type { WorkOrderSummary, Priority } from "../../types";

export type CalendarMode = "month" | "week" | "day" | "agenda";

/**
 * Safely parse a YYYY-MM-DD or ISO string into a local Date, defaulting to start of today.
 */
export function parseAnchorDate(dateStr?: string | null): Date {
  if (!dateStr) return startOfDay(new Date());

  // Handle YYYY-MM-DD format specifically to avoid UTC timezone off-by-one shifts
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    const [year, month, day] = dateStr.split("-").map(Number);
    const parsed = new Date(year, month - 1, day);
    if (isValid(parsed)) return startOfDay(parsed);
  }

  try {
    const parsed = parseISO(dateStr);
    if (isValid(parsed)) return startOfDay(parsed);
  } catch {
    // fallback
  }

  return startOfDay(new Date());
}

/**
 * Format a date as YYYY-MM-DD for URL query parameter persistence and dictionary keys.
 */
export function formatDateKey(date: Date): string {
  return format(date, "yyyy-MM-dd");
}

/**
 * Generate full grid of days for Month mode (Sunday to Saturday boundaries).
 */
export function getMonthDays(anchorDate: Date): Date[] {
  const monthStart = startOfMonth(anchorDate);
  const monthEnd = endOfMonth(anchorDate);
  const gridStart = startOfWeek(monthStart, { weekStartsOn: 0 });
  const gridEnd = endOfWeek(monthEnd, { weekStartsOn: 0 });

  return eachDayOfInterval({ start: gridStart, end: gridEnd });
}

/**
 * Generate 7 days for Week mode (Sunday to Saturday).
 */
export function getWeekDays(anchorDate: Date): Date[] {
  const weekStart = startOfWeek(anchorDate, { weekStartsOn: 0 });
  const weekEnd = endOfWeek(anchorDate, { weekStartsOn: 0 });

  return eachDayOfInterval({ start: weekStart, end: weekEnd });
}

/**
 * Detect if a work order is overdue (due in the past, not complete/cancelled).
 */
export function isWorkOrderOverdue(wo: {
  dueDate?: string | null;
  status?: string;
}): boolean {
  if (!wo.dueDate) return false;
  if (wo.status === "complete" || wo.status === "cancelled") return false;

  try {
    const due = parseISO(wo.dueDate);
    if (!isValid(due)) return false;
    return isPast(due) && !isToday(due);
  } catch {
    return false;
  }
}

/**
 * Extract the primary date key (yyyy-MM-dd) for placing a work order on the calendar.
 * Uses dueDate as primary anchor; falls back to startDate or createdAt if dueDate is missing.
 */
export function getWorkOrderDateKey(wo: WorkOrderSummary): string | null {
  const dateStr = wo.dueDate || wo.startDate;
  if (!dateStr) return null;

  try {
    const d = parseISO(dateStr);
    if (!isValid(d)) return null;
    return format(d, "yyyy-MM-dd");
  } catch {
    return null;
  }
}

/**
 * Group work orders into a dictionary keyed by yyyy-MM-dd.
 */
export function groupWorkOrdersByDate(
  workOrders: WorkOrderSummary[]
): Record<string, WorkOrderSummary[]> {
  const grouped: Record<string, WorkOrderSummary[]> = {};

  for (const wo of workOrders) {
    const dateKey = getWorkOrderDateKey(wo);
    if (!dateKey) continue;

    if (!grouped[dateKey]) {
      grouped[dateKey] = [];
    }
    grouped[dateKey].push(wo);
  }

  // Sort each day's work orders by priority (high > medium > low > none) then time
  const priorityRank: Record<Priority, number> = {
    high: 4,
    medium: 3,
    low: 2,
    none: 1,
  };

  for (const dateKey of Object.keys(grouped)) {
    grouped[dateKey].sort((a, b) => {
      const pDiff = (priorityRank[b.priority] || 0) - (priorityRank[a.priority] || 0);
      if (pDiff !== 0) return pDiff;
      return a.title.localeCompare(b.title);
    });
  }

  return grouped;
}

/**
 * Return semantic design tokens for priority styling.
 */
export function getPriorityStyles(priority: Priority): {
  badgeBg: string;
  badgeText: string;
  dotBg: string;
  cardBorder: string;
} {
  switch (priority) {
    case "high":
      return {
        badgeBg: "bg-danger/10",
        badgeText: "text-danger",
        dotBg: "bg-danger",
        cardBorder: "border-l-danger",
      };
    case "medium":
      return {
        badgeBg: "bg-warning/10",
        badgeText: "text-warning",
        dotBg: "bg-warning",
        cardBorder: "border-l-warning",
      };
    case "low":
      return {
        badgeBg: "bg-info/10",
        badgeText: "text-info",
        dotBg: "bg-info",
        cardBorder: "border-l-info",
      };
    case "none":
    default:
      return {
        badgeBg: "bg-muted",
        badgeText: "text-muted-foreground",
        dotBg: "bg-muted-foreground/60",
        cardBorder: "border-l-muted-foreground/40",
      };
  }
}

/**
 * Calculate the next anchor date based on current mode and direction.
 */
export function navigateDate(
  currentDate: Date,
  mode: CalendarMode,
  direction: "prev" | "next" | "today"
): Date {
  if (direction === "today") {
    return startOfDay(new Date());
  }

  switch (mode) {
    case "month":
      return direction === "next"
        ? addMonths(currentDate, 1)
        : subMonths(currentDate, 1);
    case "week":
      return direction === "next"
        ? addWeeks(currentDate, 1)
        : subWeeks(currentDate, 1);
    case "day":
      return direction === "next"
        ? addDays(currentDate, 1)
        : subDays(currentDate, 1);
    case "agenda":
      return direction === "next"
        ? addMonths(currentDate, 1)
        : subMonths(currentDate, 1);
  }
}

/**
 * Format a human-readable title for the calendar header based on mode.
 */
export function formatCalendarTitle(currentDate: Date, mode: CalendarMode): string {
  switch (mode) {
    case "month":
      return format(currentDate, "MMMM yyyy");
    case "week": {
      const weekStart = startOfWeek(currentDate, { weekStartsOn: 0 });
      const weekEnd = endOfWeek(currentDate, { weekStartsOn: 0 });
      if (weekStart.getMonth() === weekEnd.getMonth()) {
        return `${format(weekStart, "MMM d")} – ${format(weekEnd, "d, yyyy")}`;
      }
      return `${format(weekStart, "MMM d")} – ${format(weekEnd, "MMM d, yyyy")}`;
    }
    case "day":
      return format(currentDate, "EEEE, MMMM d, yyyy");
    case "agenda":
      return `${format(currentDate, "MMMM yyyy")} Agenda`;
  }
}

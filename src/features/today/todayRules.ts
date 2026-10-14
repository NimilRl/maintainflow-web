/**
 * @file todayRules.ts
 * @description Pure rules for the Today page: what "open", "overdue" and "due today" mean,
 * site-zone day boundaries, and the honest count rule (exact or "100+", never estimated).
 * No React and no browser time zone: every boundary is computed in the ACTIVE SITE zone.
 */
import { getZoneDateStr, toInstant } from "@/features/maintenance-plans/tzHelpers";
import type { WorkOrderStatus } from "@/features/work-orders/types";
import { TODAY_CAP, type SiteDayBounds, type TodayCount, type TodayWorkOrder } from "./types";

/**
 * "Open" = open + in_progress + on_hold, i.e. not complete and not cancelled.
 * The same definition is shown in the Open tile tooltip.
 */
export const OPEN_STATUSES: readonly WorkOrderStatus[] = ["open", "in_progress", "on_hold"];

export function isOpenStatus(status: string): boolean {
  return (OPEN_STATUSES as readonly string[]).includes(status);
}

/** Adds whole calendar days to a "yyyy-MM-dd" string (pure date math, no zone). */
export function addCalendarDays(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  const next = new Date(Date.UTC(y, m - 1, d + days));
  return next.toISOString().slice(0, 10);
}

/** Start of today and start of tomorrow in the site zone, as UTC instants. */
export function getSiteDayBounds(now: Date, siteZone: string): SiteDayBounds {
  return boundsForSiteDate(getZoneDateStr(now, siteZone), siteZone);
}

/** Day boundaries for a site calendar date ("yyyy-MM-dd") in the site zone. */
export function boundsForSiteDate(siteToday: string, siteZone: string): SiteDayBounds {
  const startOfToday = new Date(toInstant(siteToday, "00:00", siteZone)).getTime();
  const startOfTomorrow = new Date(
    toInstant(addCalendarDays(siteToday, 1), "00:00", siteZone)
  ).getTime();
  return { siteToday, startOfToday, startOfTomorrow };
}

/** Overdue = open and due before the start of today in site time. Null due date: never. */
export function isOverdue(wo: TodayWorkOrder, bounds: SiteDayBounds): boolean {
  if (!wo.dueDate || !isOpenStatus(wo.status)) return false;
  return new Date(wo.dueDate).getTime() < bounds.startOfToday;
}

/** Due today = open and due within today in site time. Null due date: never. */
export function isDueToday(wo: TodayWorkOrder, bounds: SiteDayBounds): boolean {
  if (!wo.dueDate || !isOpenStatus(wo.status)) return false;
  const due = new Date(wo.dueDate).getTime();
  return due >= bounds.startOfToday && due < bounds.startOfTomorrow;
}

/** Whole site-calendar days between the due date and today (1 = due yesterday). */
export function daysLate(dueIso: string, bounds: SiteDayBounds, siteZone: string): number {
  const dueDay = getZoneDateStr(dueIso, siteZone);
  const diff = Date.parse(`${bounds.siteToday}T00:00:00Z`) - Date.parse(`${dueDay}T00:00:00Z`);
  return Math.max(0, Math.round(diff / 86_400_000));
}

/**
 * Count over a data set that may be incomplete.
 * `complete` must be true only when every matching row is in hand.
 */
export function honestCount(value: number, complete: boolean): TodayCount {
  return complete ? { kind: "exact", value } : { kind: "capped", cap: TODAY_CAP };
}

/** For endpoints that return a bare array without a total: TODAY_CAP or more rows means "100+". */
export function arrayCount(rows: number, matching: number = rows): TodayCount {
  return honestCount(matching, rows < TODAY_CAP);
}

/** Display text for a count: "12" or "100+". */
export function formatCount(count: TodayCount): string {
  return count.kind === "exact" ? String(count.value) : `${count.cap}+`;
}

/** Sort helper: earliest due date first. */
export function byDueAsc(a: TodayWorkOrder, b: TodayWorkOrder): number {
  return new Date(a.dueDate ?? 0).getTime() - new Date(b.dueDate ?? 0).getTime();
}

/**
 * @file todayRules.ts
 * @description Pure rules for the Today page: what "open", "overdue" and "due today" mean,
 * site-zone day boundaries, and the honest count rule (exact or "100+", never estimated).
 * No React and no browser time zone: every boundary is computed in the ACTIVE SITE zone.
 */
import { getZoneDateStr, toInstant } from "@/features/maintenance-plans/tzHelpers";
import { readMetaTotal } from "@/lib/api/counts";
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

/**
 * Tile count from a list response (FIX-CAP-3).
 *  - No client-side filter (`matching` omitted): `meta.total` is the exact answer, even for a pageSize=1
 *    request. Without `meta.total`, fall back to the array rule ("100+" at TODAY_CAP rows).
 *  - Client-side filter (`matching` rows of `rows` fetched, e.g. status === "pending"): exact only when
 *    every row is in hand (meta.total <= rows). Otherwise the filtered count is a LOWER BOUND, shown as
 *    "N+" (never "100+" for a handful of matches).
 */
export function countFromResponse(response: unknown, rows: number, matching?: number): TodayCount {
  const total = readMetaTotal(response);
  if (matching === undefined) {
    return total !== null ? { kind: "exact", value: total } : arrayCount(rows);
  }
  const complete = total !== null ? total <= rows : rows < TODAY_CAP;
  return complete ? { kind: "exact", value: matching } : { kind: "capped", cap: matching };
}

/** Display text for a count: "12" or "100+". */
export function formatCount(count: TodayCount): string {
  return count.kind === "exact" ? String(count.value) : `${count.cap}+`;
}

/** Sort helper: earliest due date first. */
export function byDueAsc(a: TodayWorkOrder, b: TodayWorkOrder): number {
  return new Date(a.dueDate ?? 0).getTime() - new Date(b.dueDate ?? 0).getTime();
}

// ---------------------------------------------------------------------------
// deriveTodayCounts — single source of truth for the three headline tile values.
// Extracted from useTodayWorkOrders so the test file can import and exercise
// the REAL logic rather than a local copy.
// ---------------------------------------------------------------------------

export interface DerivedTodayCounts {
  openCount: TodayCount;
  overdueCount: TodayCount;
  dueTodayCount: TodayCount;
}

/**
 * Derives the three headline counts shown on the Today page.
 *
 * @param rows        All work-order rows in hand (page 1 + page 2 if fetched).
 * @param total       meta.total from the primary /work-orders call (null if unavailable).
 * @param overdueTotal meta.total from GET /work-orders?overdue=true (exact, or null).
 * @param openKpi     activeOpenWorkOrders from GET /analytics/kpis (exact, or null).
 * @param bounds      Site-zone day boundaries (startOfToday, startOfTomorrow).
 * @param assigneeId  Set for the technician "My work" view; omit for the full fleet view.
 */
export function deriveTodayCounts(
  rows: TodayWorkOrder[],
  total: number | null,
  overdueTotal: number | null,
  openKpi: number | null,
  bounds: SiteDayBounds,
  assigneeId?: string
): DerivedTodayCounts {
  // "complete" = we have every row in hand; needed only for due-today (no server filter exists).
  const complete = total !== null ? total <= rows.length : rows.length < TODAY_CAP;

  const open = rows.filter((wo) => isOpenStatus(wo.status));
  const overdue = open.filter((wo) => isOverdue(wo, bounds));
  const dueToday = open.filter((wo) => isDueToday(wo, bounds));

  // Overdue: prefer server count; fall back to client count when all rows are in hand.
  const overdueCount: TodayCount =
    overdueTotal !== null
      ? { kind: "exact", value: overdueTotal }
      : complete
        ? { kind: "exact", value: overdue.length }
        : { kind: "capped", cap: TODAY_CAP };

  // Open: prefer analytics/kpis for full view; for "my work" count from local rows.
  const openCount: TodayCount =
    openKpi !== null && !assigneeId
      ? { kind: "exact", value: openKpi }
      : complete
        ? { kind: "exact", value: open.length }
        : { kind: "capped", cap: TODAY_CAP };

  // Due today: exact once we have all rows (both pages fetched when needed).
  const dueTodayCount: TodayCount = complete
    ? { kind: "exact", value: dueToday.length }
    : { kind: "capped", cap: TODAY_CAP };

  return { openCount, overdueCount, dueTodayCount };
}

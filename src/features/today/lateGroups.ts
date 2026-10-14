/**
 * @file lateGroups.ts
 * @description Presentation-only grouping for the Today page. It does not count anything new:
 * it splits rows the hooks already returned.
 * - Overdue rows (before site start of today) are grouped by site-calendar days late via
 *   todayRules.daysLate: "Late 4+ days" (>= 4) and "Late 1 to 3 days" (1-3).
 * - Due-today rows whose due instant is already past are "Late today"; the rest are "later".
 * Comparing two instants (due vs now) is zone-free; day math stays in the site zone helpers.
 */
import { daysLate } from "./todayRules";
import type { SiteDayBounds, TodayWorkOrder } from "./types";

export type LateGroupKey = "late4" | "late1to3" | "lateToday";

export interface LateGroup {
  key: LateGroupKey;
  rows: TodayWorkOrder[];
}

/** Lateness threshold for the most severe group, in site-calendar days. */
export const LATE_SEVERE_DAYS = 4;

/** Splits due-today rows into already past (late today) and still ahead (later today). */
export function splitDueToday(dueToday: TodayWorkOrder[], now: Date) {
  const nowMs = now.getTime();
  const lateToday: TodayWorkOrder[] = [];
  const later: TodayWorkOrder[] = [];
  for (const wo of dueToday) {
    if (wo.dueDate && new Date(wo.dueDate).getTime() < nowMs) lateToday.push(wo);
    else later.push(wo);
  }
  return { lateToday, later };
}

/** Groups late rows, most severe first; each input list is already sorted oldest first. */
export function groupLate(
  overdue: TodayWorkOrder[],
  lateToday: TodayWorkOrder[],
  bounds: SiteDayBounds,
  siteZone: string
): LateGroup[] {
  const late4: TodayWorkOrder[] = [];
  const late1to3: TodayWorkOrder[] = [];
  for (const wo of overdue) {
    const days = wo.dueDate ? daysLate(wo.dueDate, bounds, siteZone) : 0;
    (days >= LATE_SEVERE_DAYS ? late4 : late1to3).push(wo);
  }
  const groups: LateGroup[] = [
    { key: "late4", rows: late4 },
    { key: "late1to3", rows: late1to3 },
    { key: "lateToday", rows: lateToday },
  ];
  return groups.filter((g) => g.rows.length > 0);
}

/** Keeps at most `max` rows across groups, preserving group order; drops emptied groups. */
export function capGroups(groups: LateGroup[], max: number): LateGroup[] {
  let left = max;
  const out: LateGroup[] = [];
  for (const g of groups) {
    if (left <= 0) break;
    out.push({ key: g.key, rows: g.rows.slice(0, left) });
    left -= Math.min(left, g.rows.length);
  }
  return out;
}

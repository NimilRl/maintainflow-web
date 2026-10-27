/**
 * @file calendarRules.ts
 * @description Pure date rules for the work order month calendar: the month grid, month navigation and
 * grouping work orders by the day they are due IN THE SITE TIME ZONE (a WO due 23:30 site time must not
 * land on the next UTC day). Months are "yyyy-MM" strings; day keys are "yyyy-MM-dd". No React, no browser zone.
 */
import { getZoneDateStr } from "@/features/maintenance-plans/tzHelpers";

export interface CalendarCell {
  /** "yyyy-MM-dd" */
  date: string;
  inMonth: boolean;
}

const MONTH_RE = /^(\d{4})-(0[1-9]|1[0-2])$/;

/** Valid "yyyy-MM" from the URL, otherwise the month of `fallbackDay` ("yyyy-MM-dd"). */
export function parseMonth(raw: string | null | undefined, fallbackDay: string): string {
  return raw && MONTH_RE.test(raw) ? raw : fallbackDay.slice(0, 7);
}

/** Moves a "yyyy-MM" month by whole months (negative = back). */
export function shiftMonth(month: string, delta: number): string {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + delta, 1));
  return d.toISOString().slice(0, 7);
}

/** Weeks (Sunday first) covering the month; only as many rows as the month needs. */
export function monthGrid(month: string): CalendarCell[][] {
  const [y, m] = month.split("-").map(Number);
  const first = new Date(Date.UTC(y, m - 1, 1));
  const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const leading = first.getUTCDay();
  const rows = Math.ceil((leading + daysInMonth) / 7);
  return Array.from({ length: rows }, (_, row) =>
    Array.from({ length: 7 }, (_, col) => {
      const day = new Date(Date.UTC(y, m - 1, 1 - leading + row * 7 + col));
      return { date: day.toISOString().slice(0, 10), inMonth: day.getUTCMonth() === m - 1 };
    })
  );
}

/** Groups items by due day in the site zone; items without a due date are left out and counted. */
export function groupByDueDay<T extends { dueDate: string | null }>(
  items: readonly T[],
  siteZone: string
): { byDay: Map<string, T[]>; undated: number } {
  const byDay = new Map<string, T[]>();
  let undated = 0;
  for (const item of items) {
    if (!item.dueDate) {
      undated += 1;
      continue;
    }
    const key = getZoneDateStr(item.dueDate, siteZone);
    byDay.set(key, [...(byDay.get(key) ?? []), item]);
  }
  return { byDay, undated };
}

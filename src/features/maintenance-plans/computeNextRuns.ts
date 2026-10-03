/**
 * @file computeNextRuns.ts
 * @description Pure calculation function for computing upcoming PM occurrence dates.
 * Mirrors the backend scheduler semantics EXACTLY:
 * - daily: +1 day via native Date.setDate
 * - weekly: +7 days via native Date.setDate
 * - monthly: +1 month via native Date.setMonth (Jan 31 overflows to early March)
 * - custom: +intervalDays days via native Date.setDate
 * Does NOT use date-fns addMonths (which clamps month-ends differently).
 */

import type { PmFrequency } from "./types";

export interface ComputeNextRunsOptions {
  frequency: PmFrequency;
  intervalDays?: number | null;
  baseDate?: Date | string | null;
  count?: number;
  includeBaseDate?: boolean;
}

/**
 * Steps a given Date forward by one period according to the PM schedule.
 * Modifies and returns a new Date instance.
 */
export function stepNextDate(
  current: Date,
  frequency: PmFrequency,
  intervalDays?: number | null
): Date {
  const next = new Date(current.getTime());
  if (frequency === "daily") {
    next.setDate(next.getDate() + 1);
  } else if (frequency === "weekly") {
    next.setDate(next.getDate() + 7);
  } else if (frequency === "monthly") {
    next.setMonth(next.getMonth() + 1);
  } else if (frequency === "custom") {
    const days = Math.max(1, Math.min(365, Number(intervalDays) || 1));
    next.setDate(next.getDate() + days);
  }
  return next;
}

/**
 * Computes the next N occurrence dates starting from baseDate.
 * If includeBaseDate is true, the first occurrence equals baseDate and
 * subsequent occurrences step forward from it (used in details drawer).
 * Otherwise, advances by one period for the first occurrence (used in create/edit projections).
 */
export function computeNextRuns(options: ComputeNextRunsOptions): Date[] {
  const { frequency, intervalDays, baseDate, count = 5, includeBaseDate = false } = options;
  const start = baseDate ? new Date(baseDate) : new Date();
  const results: Date[] = [];
  let current = start;

  if (includeBaseDate) {
    results.push(new Date(current.getTime()));
    for (let i = 1; i < count; i++) {
      current = stepNextDate(current, frequency, intervalDays);
      results.push(new Date(current.getTime()));
    }
  } else {
    for (let i = 0; i < count; i++) {
      current = stepNextDate(current, frequency, intervalDays);
      results.push(new Date(current.getTime()));
    }
  }

  return results;
}

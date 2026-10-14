/**
 * @file scheduleSummary.ts
 * @description Generates plain-English summary lines for flexible PM schedules.
 * Supports full sentence summaries (for form and drawer) and compact summaries (for tables).
 * Follows rules.md: strictly typed, zero 'any', tested with pure unit tests.
 */

import { TZDate } from "@date-fns/tz";
import { format } from "date-fns";
import { resolveSafeTimezone, formatTime } from "./tzHelpers";

export type PmScheduleDtoByWeekdayItem =
  | "MO"
  | "TU"
  | "WE"
  | "TH"
  | "FR"
  | "SA"
  | "SU";

export type PmScheduleDtoMonthlyMode = "sameDay" | "lastDay";

export type PmScheduleDtoUnit = "hour" | "day" | "week" | "month" | "year";

export const WEEKDAY_ORDER: PmScheduleDtoByWeekdayItem[] = [
  "MO",
  "TU",
  "WE",
  "TH",
  "FR",
  "SA",
  "SU",
];

export const WEEKDAY_SHORT_LABELS: Record<string, string> = {
  MO: "Mon",
  TU: "Tue",
  WE: "Wed",
  TH: "Thu",
  FR: "Fri",
  SA: "Sat",
  SU: "Sun",
};

export interface ScheduleSummaryInput {
  unit: PmScheduleDtoUnit | string;
  interval: number;
  byWeekday?: (PmScheduleDtoByWeekdayItem | string)[] | null;
  monthlyMode?: PmScheduleDtoMonthlyMode | string | null;
  startAt: string;
  timezone?: string | null;
  endsAt?: string | null;
  maxRuns?: number | null;
}

/**
 * Returns a human-friendly plain-English schedule summary.
 *
 * Example (full):
 * "Every 2 weeks on Mon and Thu at 06:00 (America/Detroit), starting Oct 10, 2030. Ends after 12 runs."
 *
 * Example (compact):
 * "Every 2 weeks · Mon, Thu"
 */
export function formatScheduleSummary(
  schedule?: ScheduleSummaryInput | null,
  options?: { compact?: boolean; locale?: string }
): string {
  if (!schedule) return "–";

  const {
    unit,
    interval,
    byWeekday,
    monthlyMode,
    startAt,
    timezone,
    endsAt,
    maxRuns,
  } = schedule;

  const numInterval = Number(interval) || 1;
  const isCompact = Boolean(options?.compact);
  const locale = options?.locale;

  // 1. Base repeat string
  let repeatPhrase = "";
  if (unit === "hour") {
    repeatPhrase = numInterval === 1 ? "Every hour" : `Every ${numInterval} hours`;
  } else if (unit === "day") {
    repeatPhrase = numInterval === 1 ? "Every day" : `Every ${numInterval} days`;
  } else if (unit === "week") {
    repeatPhrase = numInterval === 1 ? "Every week" : `Every ${numInterval} weeks`;
  } else if (unit === "month") {
    repeatPhrase = numInterval === 1 ? "Every month" : `Every ${numInterval} months`;
  } else if (unit === "year") {
    repeatPhrase = numInterval === 1 ? "Every year" : `Every ${numInterval} years`;
  } else {
    repeatPhrase = `Every ${numInterval} ${unit}s`;
  }

  // 2. Compact table representation
  if (isCompact) {
    if (unit === "week" && byWeekday && byWeekday.length > 0) {
      const sorted = [...byWeekday].sort(
        (a, b) =>
          WEEKDAY_ORDER.indexOf(a as PmScheduleDtoByWeekdayItem) -
          WEEKDAY_ORDER.indexOf(b as PmScheduleDtoByWeekdayItem)
      );
      const labels = sorted.map((d) => WEEKDAY_SHORT_LABELS[d] || d);
      return `${repeatPhrase} · ${labels.join(", ")}`;
    }
    if (unit === "month" && monthlyMode === "lastDay") {
      return `${repeatPhrase} · Last day`;
    }
    return repeatPhrase;
  }

  // 3. Full plain-English sentence
  let full = repeatPhrase;

  // Weekday clause
  if (unit === "week" && byWeekday && byWeekday.length > 0) {
    const sorted = [...byWeekday].sort(
      (a, b) =>
        WEEKDAY_ORDER.indexOf(a as PmScheduleDtoByWeekdayItem) -
        WEEKDAY_ORDER.indexOf(b as PmScheduleDtoByWeekdayItem)
    );
    const names = sorted.map((d) => WEEKDAY_SHORT_LABELS[d] || d);
    if (names.length === 1) {
      full += ` on ${names[0]}`;
    } else if (names.length === 2) {
      full += ` on ${names[0]} and ${names[1]}`;
    } else {
      full += ` on ${names.slice(0, -1).join(", ")}, and ${names[names.length - 1]}`;
    }
  }

  // Monthly mode clause
  if (unit === "month") {
    if (monthlyMode === "lastDay") {
      full += " on the last day of the month";
    }
  }

  // Time & Timezone clause
  const safeZone = resolveSafeTimezone(timezone);
  let timeStr = "08:00";
  let startDateStr = "";

  try {
    const tzDate = new TZDate(new Date(startAt), safeZone);
    timeStr = formatTime(tzDate, safeZone, locale);
    startDateStr = format(tzDate, "MMM d, yyyy");
  } catch {
    timeStr = "08:00";
    startDateStr = "today";
  }

  if (unit === "hour") {
    full += `, starting ${startDateStr} at ${timeStr} (${safeZone}).`;
  } else {
    full += ` at ${timeStr} (${safeZone}), starting ${startDateStr}.`;
  }

  // Ending clause
  const numRuns = typeof maxRuns === "number" ? maxRuns : maxRuns ? Number(maxRuns) : null;
  if (numRuns && numRuns > 0) {
    full += ` Ends after ${numRuns} run${numRuns === 1 ? "" : "s"}.`;
  } else if (endsAt) {
    try {
      const endTz = new TZDate(new Date(endsAt), safeZone);
      const endDateStr = format(endTz, "MMM d, yyyy");
      full += ` Ends on ${endDateStr}.`;
    } catch {
      // ignore
    }
  }

  return full;
}

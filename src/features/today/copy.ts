/**
 * @file copy.ts
 * @description Every user-facing string on the Today page, in one place.
 * The app renders English copy from components (no runtime i18n lookups yet);
 * keeping it here means one edit updates every block. Sentence case, no exclamation marks.
 */

export const TODAY_COPY = {
  title: "Today",
  myWorkTitle: "My work",
  noSite: "No site selected",
  viewAll: "View all",
  retry: "Retry",
  retrying: "Retrying",
  errorMessage: "This part of the page did not load. Check your connection, then retry.",
  cappedHint: "More than 100 records, so the exact count is not shown.",

  tiles: {
    open: "Open work orders",
    openTooltip: "Open means open, in progress or on hold. Completed and cancelled work orders are not counted.",
    overdue: "Overdue",
    overdueTooltip: "Open work orders due before today in the site time zone.",
    dueToday: "Due today",
    dueTodayTooltip: "Open work orders due today in the site time zone.",
    requests: "New requests",
    requestsTooltip: "Requests waiting for review.",
    planned: "Planned in the next 7 days",
    plannedTooltip: "Planned maintenance runs from now through the next 7 days.",
    lowStock: "Low stock parts",
    lowStockTooltip: "Parts at or below their minimum quantity.",
  },

  lists: {
    attention: "Needs attention",
    attentionEmptyTitle: "Nothing overdue",
    attentionEmptyText: "Every open work order is on schedule.",
    dueToday: "Due today",
    dueTodayEmptyTitle: "Nothing due today",
    dueTodayEmptyText: "No open work orders are due today.",
    upcoming: "Next planned runs",
    upcomingEmptyTitle: "No runs in the next 7 days",
    upcomingEmptyText: "Planned maintenance will show here when a run is coming up.",
    noDueDate: "No due date",
  },
} as const;

/** "1 day late" / "3 days late". */
export function lateText(days: number): string {
  return days === 1 ? "1 day late" : `${days} days late`;
}

/** Calm context line, e.g. "3 overdue, 2 due today". Empty string when both are zero. */
export function contextLine(overdue: number, dueToday: number): string {
  const parts: string[] = [];
  if (overdue > 0) parts.push(`${overdue} overdue`);
  if (dueToday > 0) parts.push(`${dueToday} due today`);
  return parts.join(", ");
}

/** Accessible tile label that always includes the number and its meaning. */
export function tileAriaLabel(display: string, label: string, meaning: string): string {
  const number = display.endsWith("+") ? `More than ${display.slice(0, -1)}` : display;
  return `${label}: ${number}. ${meaning}`;
}

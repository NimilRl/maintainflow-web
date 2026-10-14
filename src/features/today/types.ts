/**
 * @file types.ts
 * @description Types for the Today home page (TODAY-1).
 * A tile number is either an exact count backed by a complete API result,
 * or "capped" when the API result is incomplete (shown as "100+", never estimated).
 */
import type { Priority, WorkOrderStatus } from "@/features/work-orders/types";

/** Page size cap for every Today list call; also the "100+" threshold. */
export const TODAY_CAP = 100;

/** An honest tile number: exact, or capped at TODAY_CAP when the data set is incomplete. */
export type TodayCount =
  | { kind: "exact"; value: number }
  | { kind: "capped"; cap: number };

/**
 * What the Today page shows for the current role.
 * - full: owner, admin, manager, viewer (viewer is read-only; the page has no actions)
 * - mine: technician, "My work" only (work orders assigned to them)
 * - redirect: requester, operator ("/" sends them to /requests)
 */
export type TodayView = "full" | "mine" | "redirect";

/** The work order fields the Today page reads. */
export interface TodayWorkOrder {
  id: string;
  woNumber: string;
  title: string;
  status: WorkOrderStatus;
  priority: Priority;
  dueDate: string | null;
}

/** A planned run from GET /preventive-maintenance/upcoming. */
export interface TodayUpcomingRun {
  planId: string;
  title: string;
  at: string;
}

/** Site-zone day boundaries as UTC instants (ms since epoch). */
export interface SiteDayBounds {
  /** "yyyy-MM-dd" of today in the site zone. */
  siteToday: string;
  startOfToday: number;
  startOfTomorrow: number;
}

/**
 * @file StatStrip.tsx
 * @description The quiet stat strip under the hero: one row of inline stats separated by hairlines
 * (2x2 on narrow screens). Full view: open work orders, new requests, low stock parts, planned in
 * the next 7 days. Technician ("My work"): open work orders only. Hrefs are unchanged from TODAY-1.
 */
"use client";

import { TODAY_COPY } from "../copy";
import type { TodayCount, TodayView } from "../types";
import { StatItem } from "./StatItem";

/** Query state a stat needs, shared by every Today hook. */
export interface StatSource {
  count?: TodayCount;
  isLoading: boolean;
  isError: boolean;
  isFetching: boolean;
  refetch: () => unknown;
}

export interface StatStripProps {
  view: TodayView;
  open: StatSource;
  requests: StatSource;
  lowStock: StatSource;
  planned: StatSource;
}

function stateOf(source: StatSource) {
  return {
    count: source.count,
    isLoading: source.isLoading,
    isError: source.isError,
    isRetrying: source.isError && source.isFetching,
    onRetry: () => void source.refetch(),
  };
}

export function StatStrip({ view, open, requests, lowStock, planned }: StatStripProps) {
  const s = TODAY_COPY.stats;
  const full = view === "full";
  return (
    <div
      data-testid="today-tiles"
      className={`grid gap-px overflow-hidden rounded-lg border border-border bg-border ${full ? "grid-cols-2 md:grid-cols-4" : "grid-cols-1 sm:max-w-xs"}`}
    >
      <StatItem testId="today-tile-open" href="/work-orders" label={s.open} tooltip={s.openTooltip} section="work" {...stateOf(open)} />
      {full && (
        <>
          <StatItem testId="today-tile-requests" href="/requests?status=pending" label={s.requests}
            tooltip={s.requestsTooltip} section="work" {...stateOf(requests)} />
          <StatItem testId="today-tile-low-stock" href="/parts" label={s.lowStock}
            tooltip={s.lowStockTooltip} section="supply" {...stateOf(lowStock)} />
          <StatItem testId="today-tile-planned" href="/plans?view=upcoming&days=7" label={s.planned}
            tooltip={s.plannedTooltip} section="work" {...stateOf(planned)} />
        </>
      )}
    </div>
  );
}

export default StatStrip;

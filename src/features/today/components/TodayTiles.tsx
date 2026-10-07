/**
 * @file TodayTiles.tsx
 * @description The Today tile row. Work order tiles show for every view; requests,
 * planned runs and low stock show only in the full view (not for technicians).
 * Link targets: /work-orders and /parts have no URL filter for these counts, so those
 * tiles open the plain list; requests and planned runs open pre-filtered views.
 */
"use client";

import { CalendarCheck, CalendarClock, ClipboardList, Inbox, PackageMinus, TriangleAlert } from "lucide-react";
import { TODAY_COPY } from "../copy";
import type { TodayCount, TodayView } from "../types";
import { TodayTile } from "./TodayTile";

/** Query state a tile needs, shared by every Today hook. */
export interface TileSource {
  count?: TodayCount;
  isLoading: boolean;
  isError: boolean;
  isFetching: boolean;
  refetch: () => unknown;
}

export interface TodayTilesProps {
  view: TodayView;
  open: TileSource;
  overdue: TileSource;
  dueToday: TileSource;
  requests: TileSource;
  planned: TileSource;
  lowStock: TileSource;
}

function stateOf(source: TileSource) {
  return {
    count: source.count,
    isLoading: source.isLoading,
    isError: source.isError,
    isRetrying: source.isError && source.isFetching,
    onRetry: () => void source.refetch(),
  };
}

export function TodayTiles({ view, open, overdue, dueToday, requests, planned, lowStock }: TodayTilesProps) {
  const t = TODAY_COPY.tiles;
  return (
    <div data-testid="today-tiles" className="grid gap-3 [grid-template-columns:repeat(auto-fill,minmax(min(100%,11rem),1fr))] lg:grid-cols-3">
      <TodayTile testId="today-tile-open" href="/work-orders" label={t.open} tooltip={t.openTooltip}
        icon={ClipboardList} section="work" {...stateOf(open)} />
      <TodayTile testId="today-tile-overdue" href="/work-orders" label={t.overdue} tooltip={t.overdueTooltip}
        icon={TriangleAlert} section="work" {...stateOf(overdue)} />
      <TodayTile testId="today-tile-due-today" href="/work-orders" label={t.dueToday} tooltip={t.dueTodayTooltip}
        icon={CalendarClock} section="work" {...stateOf(dueToday)} />
      {view === "full" && (
        <>
          <TodayTile testId="today-tile-requests" href="/requests?status=pending" label={t.requests}
            tooltip={t.requestsTooltip} icon={Inbox} section="work" {...stateOf(requests)} />
          <TodayTile testId="today-tile-planned" href="/plans?view=upcoming&days=7" label={t.planned}
            tooltip={t.plannedTooltip} icon={CalendarCheck} section="work" {...stateOf(planned)} />
          <TodayTile testId="today-tile-low-stock" href="/parts" label={t.lowStock}
            tooltip={t.lowStockTooltip} icon={PackageMinus} section="supply" {...stateOf(lowStock)} />
        </>
      )}
    </div>
  );
}

export default TodayTiles;

/**
 * @file TodayPage.tsx
 * @description The Today home page at "/": what needs attention right now, per role.
 * Read-only. Composes independent blocks so one failing endpoint never blanks the page.
 * Layout (TODAY-2): header, hero (the one focal point), quiet stat strip, then
 * Needs attention (about 60%) beside Later today (about 40%); one column below lg.
 * Role matrix (cosmetic; the server enforces):
 *  - owner, admin, manager, viewer: everything
 *  - technician: "My work" only (assigned to me), no requests, plans or parts
 *  - requester, operator: redirected to /requests
 */
"use client";

import { useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { LoadingState } from "@/components/states/LoadingState";
import { TODAY_COPY } from "../copy";
import { splitDueToday } from "../lateGroups";
import { useLowStockParts } from "../hooks/useLowStockParts";
import { usePendingRequests } from "../hooks/usePendingRequests";
import { useTodayContext } from "../hooks/useTodayContext";
import { useTodayWorkOrders } from "../hooks/useTodayWorkOrders";
import { useUpcomingRuns } from "../hooks/useUpcomingRuns";
import { getZoneDateStr } from "@/features/maintenance-plans/tzHelpers";
import { boundsForSiteDate } from "../todayRules";
import { TodayHeader } from "./TodayHeader";
import { LaterToday } from "./LaterToday";
import { NeedsAttention } from "./NeedsAttention";
import { StatStrip } from "./StatStrip";
import { TodayHero } from "./TodayHero";

export function TodayPage() {
  const router = useRouter();
  const { role, view, userId, siteId, siteName, siteZone, now } = useTodayContext();
  const isFull = view === "full";
  const isMine = view === "mine";

  useEffect(() => {
    if (view === "redirect") router.replace("/requests");
  }, [view, router]);

  // Recompute boundaries only when the site day (or zone) changes.
  const siteToday = getZoneDateStr(now, siteZone);
  const bounds = useMemo(() => boundsForSiteDate(siteToday, siteZone), [siteToday, siteZone]);

  const wo = useTodayWorkOrders({
    siteId,
    role,
    assigneeId: isMine ? userId ?? undefined : undefined,
    bounds,
    enabled: isFull || (isMine && Boolean(userId)),
  });
  const requests = usePendingRequests(siteId, role, isFull);
  const parts = useLowStockParts(siteId, role, isFull);
  const upcoming = useUpcomingRuns(siteId, role, now, isFull);

  if (view === "redirect") {
    return <LoadingState rows={3} className="mx-auto max-w-7xl" />;
  }

  const woState = {
    isLoading: wo.isLoading,
    isError: wo.isError,
    isFetching: wo.isFetching,
    onRetry: () => void wo.refetch(),
  };
  // Presentation split of rows the hook already returned; counts stay as computed by the hook.
  const { lateToday, later } = splitDueToday(wo.dueToday, now);
  const allDueTodayPast = wo.dueToday.length > 0 && later.length === 0;

  const hasLaterItems = later.length > 0 || (isFull && (upcoming.runs?.length ?? 0) > 0);
  const isLaterPending = wo.isLoading || (isFull && Boolean(upcoming.isLoading));
  const hasLaterError = wo.isError || (isFull && Boolean(upcoming.isError));
  const showLaterColumn = hasLaterItems || isLaterPending || hasLaterError;

  return (
    <div data-testid="today-page" data-view={view} className="mx-auto max-w-7xl space-y-5">
      <TodayHeader title={isMine ? TODAY_COPY.myWorkTitle : TODAY_COPY.title} now={now} siteZone={siteZone} siteName={siteName} />

      <TodayHero
        mine={isMine}
        overdueCount={wo.hasData ? wo.overdueCount : undefined}
        dueTodayCount={wo.hasData ? wo.dueTodayCount : undefined}
        oldest={wo.overdue[0]}
        firstDueToday={wo.dueToday[0]}
        allDueTodayPast={allDueTodayPast}
        bounds={bounds}
        siteZone={siteZone}
        isLoading={wo.isLoading}
        isError={wo.isError}
        isFetching={wo.isFetching}
        onRetry={woState.onRetry}
      />

      <StatStrip
        view={view}
        open={{ count: wo.hasData ? wo.openCount : undefined, isLoading: wo.isLoading, isError: wo.isError, isFetching: wo.isFetching, refetch: wo.refetch }}
        requests={requests}
        lowStock={parts}
        planned={upcoming}
      />

      {!showLaterColumn && (
        <p data-testid="today-empty-later" className="text-sm text-muted-foreground">
          {TODAY_COPY.later.nothingComingUp}
        </p>
      )}

      <div className={showLaterColumn ? "grid items-start gap-4 lg:grid-cols-[3fr_2fr]" : "w-full"}>
        <NeedsAttention
          overdue={wo.overdue}
          lateToday={lateToday}
          overdueCount={wo.hasData ? wo.overdueCount : undefined}
          complete={wo.complete}
          bounds={bounds}
          siteZone={siteZone}
          {...woState}
        />
        {showLaterColumn && (
          <LaterToday
            later={later}
            runs={isFull ? upcoming.runs : undefined}
            siteZone={siteZone}
            siteToday={siteToday}
            wo={woState}
            runState={isFull ? { isLoading: upcoming.isLoading, isError: upcoming.isError, isFetching: upcoming.isFetching, onRetry: () => void upcoming.refetch() } : undefined}
          />
        )}
      </div>
    </div>
  );
}

export default TodayPage;

/**
 * @file TodayPage.tsx
 * @description The Today home page at "/": what needs attention right now, per role.
 * Read-only. Composes independent blocks so one failing endpoint never blanks the page.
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
import { useLowStockParts } from "../hooks/useLowStockParts";
import { usePendingRequests } from "../hooks/usePendingRequests";
import { useTodayContext } from "../hooks/useTodayContext";
import { useTodayWorkOrders } from "../hooks/useTodayWorkOrders";
import { useUpcomingRuns } from "../hooks/useUpcomingRuns";
import { getZoneDateStr } from "@/features/maintenance-plans/tzHelpers";
import { boundsForSiteDate } from "../todayRules";
import { TodayHeader } from "./TodayHeader";
import { TodayTiles } from "./TodayTiles";
import { UpcomingRunsBlock } from "./UpcomingRunsBlock";
import { WorkOrderListBlock } from "./WorkOrderListBlock";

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

  const woTile = (count: typeof wo.openCount) => ({
    count: wo.hasData ? count : undefined,
    isLoading: wo.isLoading,
    isError: wo.isError,
    isFetching: wo.isFetching,
    refetch: wo.refetch,
  });
  const lists = TODAY_COPY.lists;
  const woListState = {
    bounds,
    siteZone,
    isLoading: wo.isLoading,
    isError: wo.isError,
    isFetching: wo.isFetching,
    onRetry: () => void wo.refetch(),
  };

  return (
    <div data-testid="today-page" data-view={view} className="mx-auto max-w-7xl space-y-5">
      <TodayHeader
        title={isMine ? TODAY_COPY.myWorkTitle : TODAY_COPY.title}
        now={now}
        siteZone={siteZone}
        siteName={siteName}
        overdue={wo.hasData ? wo.overdueCount : undefined}
        dueToday={wo.hasData ? wo.dueTodayCount : undefined}
      />

      <TodayTiles
        view={view}
        open={woTile(wo.openCount)}
        overdue={woTile(wo.overdueCount)}
        dueToday={woTile(wo.dueTodayCount)}
        requests={requests}
        planned={upcoming}
        lowStock={parts}
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <WorkOrderListBlock testId="today-list-overdue" title={lists.attention} kind="overdue" rows={wo.overdue}
          emptyTitle={lists.attentionEmptyTitle} emptyText={lists.attentionEmptyText} {...woListState} />
        <WorkOrderListBlock testId="today-list-due-today" title={lists.dueToday} kind="today" rows={wo.dueToday}
          emptyTitle={lists.dueTodayEmptyTitle} emptyText={lists.dueTodayEmptyText} {...woListState} />
        {isFull && (
          <UpcomingRunsBlock runs={upcoming.runs} siteZone={siteZone} isLoading={upcoming.isLoading}
            isError={upcoming.isError} isFetching={upcoming.isFetching} onRetry={() => void upcoming.refetch()} />
        )}
      </div>
    </div>
  );
}

export default TodayPage;

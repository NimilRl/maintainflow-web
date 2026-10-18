/**
 * @file useTodayWorkOrders.ts
 * @description Work order data for the Today page.
 *
 * Fix (FIX-TODAY-1): When meta.total > pageSize (100), client-side counts were wrong
 * because we only had the first 100 rows. Now we use server-side filters for exact counts:
 *
 *  - overdueCount  → GET /work-orders?overdue=true&pageSize=1 → meta.total (exact)
 *  - openCount     → GET /analytics/kpis → activeOpenWorkOrders (exact)
 *  - dueTodayCount → all pages fetched (max 2 at current scale); client filter is then exact
 *
 * The row list for display (overdue[], dueToday[]) still comes from page 1 + page 2 when
 * needed, so the UI always shows real rows, not just counts.
 *
 * Rule: "100+" is shown only when the server explicitly indicates a count is capped (i.e.,
 * when the API supports no filter and we genuinely cannot get the true number). Currently
 * all three displayed counts have exact server-side sources.
 */
"use client";

import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { workOrdersControllerFindAll } from "@/lib/api/generated/work-orders/work-orders";
import { analyticsControllerGetKpis } from "@/lib/api/generated/analytics/analytics";
import { unwrapArray, unwrapData } from "@/lib/api/unwrap";
import type { WorkOrderSummary } from "@/features/work-orders/types";
import type { KpiSummaryResponseDto } from "@/lib/api/generated/model";
import { todayKey, todayQueryOptions } from "../todayQuery";
import { byDueAsc, isDueToday, isOpenStatus, isOverdue } from "../todayRules";
import { TODAY_CAP, type SiteDayBounds, type TodayCount, type TodayWorkOrder } from "../types";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Reads meta.total from the { data, meta, request_id } envelope without casting. */
function readTotal(response: unknown): number | null {
  if (typeof response !== "object" || response === null || !("meta" in response)) return null;
  const meta = (response as { meta?: { total?: unknown } }).meta;
  return typeof meta?.total === "number" ? meta.total : null;
}

function toRow(wo: WorkOrderSummary): TodayWorkOrder {
  return {
    id: wo.id,
    woNumber: wo.woNumber,
    title: wo.title,
    status: wo.status,
    priority: wo.priority,
    dueDate: wo.dueDate,
  };
}

// ---------------------------------------------------------------------------
// Fetch functions
// ---------------------------------------------------------------------------

interface WorkOrderPayload {
  /** All pages of rows fetched (for display lists). */
  rows: TodayWorkOrder[];
  /** meta.total from the first /work-orders call. */
  total: number | null;
  /** meta.total from GET /work-orders?overdue=true&pageSize=1 (exact server count). */
  overdueTotal: number | null;
}

async function fetchWorkOrders(assigneeId?: string): Promise<WorkOrderPayload> {
  // --- Page 1 (always needed: rows for display + total) ---
  const response1 = await workOrdersControllerFindAll({
    page: 1,
    pageSize: TODAY_CAP,
    ...(assigneeId ? { assigneeId } : {}),
  });
  const page1Rows = unwrapArray<WorkOrderSummary>(response1).map(toRow);
  const total = readTotal(response1);

  // --- Page 2 (only when the server has more rows than the cap) ---
  let page2Rows: TodayWorkOrder[] = [];
  if (total !== null && total > page1Rows.length) {
    const response2 = await workOrdersControllerFindAll({
      page: 2,
      pageSize: TODAY_CAP,
      ...(assigneeId ? { assigneeId } : {}),
    });
    page2Rows = unwrapArray<WorkOrderSummary>(response2).map(toRow);
  }

  // --- Overdue server count (no client-side computation needed for the tile) ---
  // GET /work-orders?overdue=true&pageSize=1 → meta.total is the exact overdue count.
  // We skip this for the technician ("my work") view when an assigneeId is present because
  // the backend overdue filter already scopes to the site; adding assigneeId still works.
  const overdueResponse = await workOrdersControllerFindAll({
    page: 1,
    pageSize: 1,
    overdue: "true",
    ...(assigneeId ? { assigneeId } : {}),
  });
  const overdueTotal = readTotal(overdueResponse);

  return {
    rows: [...page1Rows, ...page2Rows],
    total,
    overdueTotal,
  };
}

async function fetchOpenCount(): Promise<number | null> {
  // GET /analytics/kpis → activeOpenWorkOrders = open + in_progress + on_hold (exact, server-side).
  const response = await analyticsControllerGetKpis();
  const kpis = unwrapData<KpiSummaryResponseDto>(response);
  return typeof kpis?.activeOpenWorkOrders === "number" ? kpis.activeOpenWorkOrders : null;
}

// ---------------------------------------------------------------------------
// Hook
// ---------------------------------------------------------------------------

export interface UseTodayWorkOrdersParams {
  siteId: string | null;
  role: string;
  /** Set for the technician "My work" view. */
  assigneeId?: string;
  bounds: SiteDayBounds;
  enabled?: boolean;
}

export function useTodayWorkOrders({ siteId, role, assigneeId, bounds, enabled = true }: UseTodayWorkOrdersParams) {
  // Primary query: rows (for display) + server-side overdue count.
  const query = useQuery({
    queryKey: todayKey("work-orders-v2", siteId, role, assigneeId ?? "all"),
    queryFn: () => fetchWorkOrders(assigneeId),
    enabled,
    ...todayQueryOptions,
  });

  // Open count: separate query so it doesn't block the row list.
  // Technicians see "My work" only, so skip the fleet-wide KPI for them.
  const openQuery = useQuery({
    queryKey: todayKey("open-count", siteId, role),
    queryFn: fetchOpenCount,
    enabled: enabled && !assigneeId, // only for full view
    ...todayQueryOptions,
  });

  const derived = useMemo(() => {
    const rows = query.data?.rows ?? [];
    const total = query.data?.total ?? null;
    const overdueTotal = query.data?.overdueTotal ?? null;

    // "complete" is true when we have all rows in hand — used only for due-today (no server filter).
    const complete = total !== null ? total <= rows.length : rows.length < TODAY_CAP;

    const open = rows.filter((wo) => isOpenStatus(wo.status));
    const overdue = open.filter((wo) => isOverdue(wo, bounds)).sort(byDueAsc);
    const dueToday = open.filter((wo) => isDueToday(wo, bounds)).sort(byDueAsc);

    // --- Exact counts from server ---
    const overdueCount: TodayCount =
      overdueTotal !== null
        ? { kind: "exact", value: overdueTotal }
        : complete
          ? { kind: "exact", value: overdue.length }
          : { kind: "capped", cap: TODAY_CAP };

    // Open count: use analytics/kpis for full view; for "my work" count from local rows.
    const openKpi = openQuery.data ?? null;
    const openCount: TodayCount =
      openKpi !== null && !assigneeId
        ? { kind: "exact", value: openKpi }
        : complete
          ? { kind: "exact", value: open.length }
          : { kind: "capped", cap: TODAY_CAP };

    // Due today: exact once we have all rows (both pages fetched when needed).
    const dueTodayCount: TodayCount = complete
      ? { kind: "exact", value: dueToday.length }
      : { kind: "capped", cap: TODAY_CAP };

    return {
      complete,
      total,
      openCount,
      overdueCount,
      dueTodayCount,
      overdue,
      dueToday,
    };
  }, [query.data, openQuery.data, bounds, assigneeId]);

  return {
    ...derived,
    hasData: query.data !== undefined,
    isLoading: query.isLoading,
    isError: query.isError && query.data === undefined,
    isFetching: query.isFetching,
    error: query.error,
    refetch: query.refetch,
  };
}

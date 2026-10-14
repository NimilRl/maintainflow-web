/**
 * @file useTodayWorkOrders.ts
 * @description Work order data for the Today page from ONE documented call:
 * GET /work-orders?pageSize=100 (plus assigneeId=<me> for technicians).
 * The API has no documented status or due-date filters, so Open, Overdue and Due today
 * are counted from the full result. That is exact only when meta.total <= 100;
 * beyond that every count is "100+", never an estimate.
 */
"use client";

import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { workOrdersControllerFindAll } from "@/lib/api/generated/work-orders/work-orders";
import { unwrapArray } from "@/lib/api/unwrap";
import type { WorkOrderSummary } from "@/features/work-orders/types";
import { todayKey, todayQueryOptions } from "../todayQuery";
import { byDueAsc, honestCount, isDueToday, isOpenStatus, isOverdue } from "../todayRules";
import { TODAY_CAP, type SiteDayBounds, type TodayWorkOrder } from "../types";

interface WorkOrderPage {
  rows: TodayWorkOrder[];
  /** Server total for the call, or null when the response carries none. */
  total: number | null;
}

/** Reads meta.total from the { data, meta, request_id } envelope without casting the whole body. */
function readTotal(response: unknown): number | null {
  if (typeof response !== "object" || response === null || !("meta" in response)) return null;
  const meta = (response as { meta?: { total?: unknown } }).meta;
  return typeof meta?.total === "number" ? meta.total : null;
}

async function fetchWorkOrders(assigneeId?: string): Promise<WorkOrderPage> {
  const response = await workOrdersControllerFindAll({
    page: 1,
    pageSize: TODAY_CAP,
    ...(assigneeId ? { assigneeId } : {}),
  });
  const rows = unwrapArray<WorkOrderSummary>(response).map((wo) => ({
    id: wo.id,
    woNumber: wo.woNumber,
    title: wo.title,
    status: wo.status,
    priority: wo.priority,
    dueDate: wo.dueDate,
  }));
  return { rows, total: readTotal(response) };
}

export interface UseTodayWorkOrdersParams {
  siteId: string | null;
  role: string;
  /** Set for the technician "My work" view. */
  assigneeId?: string;
  bounds: SiteDayBounds;
  enabled?: boolean;
}

export function useTodayWorkOrders({ siteId, role, assigneeId, bounds, enabled = true }: UseTodayWorkOrdersParams) {
  const query = useQuery({
    queryKey: todayKey("work-orders", siteId, role, assigneeId ?? "all"),
    queryFn: () => fetchWorkOrders(assigneeId),
    enabled,
    ...todayQueryOptions,
  });

  const derived = useMemo(() => {
    const rows = query.data?.rows ?? [];
    const total = query.data?.total ?? null;
    // Complete only when every row the server has is in hand.
    const complete = total !== null ? total <= rows.length : rows.length < TODAY_CAP;
    const open = rows.filter((wo) => isOpenStatus(wo.status));
    const overdue = open.filter((wo) => isOverdue(wo, bounds)).sort(byDueAsc);
    const dueToday = open.filter((wo) => isDueToday(wo, bounds)).sort(byDueAsc);
    return {
      complete,
      total,
      openCount: honestCount(open.length, complete),
      overdueCount: honestCount(overdue.length, complete),
      dueTodayCount: honestCount(dueToday.length, complete),
      overdue,
      dueToday,
    };
  }, [query.data, bounds]);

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

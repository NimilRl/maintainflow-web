/**
 * @file useWorkOrdersCalendar.ts
 * @description Work orders for the month calendar. GET /work-orders has no due-date range params, so this
 * pages through the list (API max 100 per page, filters applied server-side) up to MAX_PAGES and the view
 * groups them by dueDate. If the list is longer than the cap, `truncated` is true and the view says so.
 */
"use client";

import { useQuery } from "@tanstack/react-query";
import { workOrdersControllerFindAll } from "@/lib/api/generated/work-orders/work-orders";
import type { WorkOrdersControllerFindAllParams } from "@/lib/api/generated/model/workOrdersControllerFindAllParams";
import { useSiteStore } from "@/stores/siteStore";
import { readMetaTotal } from "@/lib/api/counts";
import { unwrapArray } from "@/lib/api/unwrap";
import type { WorkOrder } from "../types";

export const CALENDAR_PAGE_SIZE = 100;
export const CALENDAR_MAX_PAGES = 10;

export interface CalendarFilters {
  search?: string;
  status?: string;
  priority?: string;
}

/** Loads pages until `meta.total` is reached or the page cap is hit. Exported for tests. */
export async function fetchCalendarPages(
  fetchPage: (page: number) => Promise<unknown>,
  maxPages = CALENDAR_MAX_PAGES
): Promise<{ workOrders: WorkOrder[]; total: number; truncated: boolean }> {
  const workOrders: WorkOrder[] = [];
  let total: number | null = null;
  for (let page = 1; page <= maxPages; page += 1) {
    const response = await fetchPage(page);
    const rows = unwrapArray<WorkOrder>(response);
    workOrders.push(...rows);
    total = readMetaTotal(response) ?? total;
    const done = total !== null ? workOrders.length >= total : rows.length < CALENDAR_PAGE_SIZE;
    if (done || rows.length === 0) return { workOrders, total: total ?? workOrders.length, truncated: false };
  }
  return { workOrders, total: total ?? workOrders.length, truncated: true };
}

export function useWorkOrdersCalendar(filters: CalendarFilters, enabled: boolean) {
  const activeSiteId = useSiteStore((s) => s.activeSiteId);
  const base: Record<string, unknown> = { pageSize: CALENDAR_PAGE_SIZE };
  if (filters.search?.trim()) base.search = filters.search.trim();
  if (filters.status && filters.status !== "all") base.status = filters.status;
  if (filters.priority && filters.priority !== "all") base.priority = filters.priority;

  const query = useQuery({
    queryKey: ["/api/v1/work-orders", "calendar", activeSiteId, base],
    enabled,
    queryFn: () =>
      fetchCalendarPages((page) =>
        workOrdersControllerFindAll({ ...base, page } as unknown as WorkOrdersControllerFindAllParams)
      ),
  });

  return {
    workOrders: query.data?.workOrders ?? [],
    total: query.data?.total ?? 0,
    truncated: query.data?.truncated ?? false,
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
  };
}

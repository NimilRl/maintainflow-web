/**
 * @file usePendingRequests.ts
 * @description "New requests awaiting review" for the Today page.
 * GET /work-requests has no status filter, so one page of TODAY_CAP rows is fetched and filtered here.
 * The count is exact only when meta.total shows every request is in that page; otherwise it is shown
 * as a lower bound ("N+"), never as a total.
 */
"use client";

import { useQuery } from "@tanstack/react-query";
import { workRequestsControllerFindAll } from "@/lib/api/generated/work-requests/work-requests";
import { unwrapArray } from "@/lib/api/unwrap";
import { todayKey, todayQueryOptions } from "../todayQuery";
import { countFromResponse } from "../todayRules";
import { TODAY_CAP } from "../types";

interface RequestRow {
  id: string;
  status: string;
}

async function fetchRequestCounts() {
  const response = await workRequestsControllerFindAll({ page: 1, pageSize: TODAY_CAP });
  const rows = unwrapArray<RequestRow>(response);
  const pending = rows.filter((r) => r.status === "pending").length;
  return countFromResponse(response, rows.length, pending);
}

export function usePendingRequests(siteId: string | null, role: string, enabled = true) {
  const query = useQuery({
    queryKey: todayKey("requests-pending", siteId, role),
    queryFn: fetchRequestCounts,
    enabled,
    ...todayQueryOptions,
  });

  return {
    count: query.data,
    isLoading: query.isLoading,
    isError: query.isError && query.data === undefined,
    isFetching: query.isFetching,
    refetch: query.refetch,
  };
}

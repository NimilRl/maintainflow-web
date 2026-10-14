/**
 * @file usePendingRequests.ts
 * @description "New requests awaiting review" for the Today page.
 * GET /work-requests takes no documented params and returns a bare array (no total),
 * so the pending count comes from the full array; 100 or more rows shows "100+".
 */
"use client";

import { useQuery } from "@tanstack/react-query";
import { workRequestsControllerFindAll } from "@/lib/api/generated/work-requests/work-requests";
import { unwrapArray } from "@/lib/api/unwrap";
import { todayKey, todayQueryOptions } from "../todayQuery";
import { arrayCount } from "../todayRules";

interface RequestRow {
  id: string;
  status: string;
}

async function fetchRequestCounts() {
  const response = await workRequestsControllerFindAll();
  const rows = unwrapArray<RequestRow>(response);
  const pending = rows.filter((r) => r.status === "pending").length;
  return arrayCount(rows.length, pending);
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

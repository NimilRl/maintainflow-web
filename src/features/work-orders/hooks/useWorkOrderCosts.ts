/**
 * @file useWorkOrderCosts.ts
 * @description Hook to fetch work order costs list from the new GET /api/v1/work-orders/:id/costs endpoint.
 * Unwraps { data, request_id } once in queryFn via unwrapArray.
 * Follows rules.md §2: strictly typed, zero 'any'.
 */
"use client";

import { useQuery } from "@tanstack/react-query";
import {
  workOrdersControllerGetCosts,
  getWorkOrdersControllerGetCostsQueryKey,
} from "@/lib/api/generated/work-orders/work-orders";
import { unwrapArray } from "@/lib/api/unwrap";
import type { CostEntry } from "../types";

export function useWorkOrderCosts(workOrderId: string | undefined) {
  const queryKey = workOrderId
    ? getWorkOrdersControllerGetCostsQueryKey(workOrderId)
    : ["/api/v1/work-orders", "unknown", "costs"];

  const query = useQuery({
    queryKey,
    queryFn: async () => {
      if (!workOrderId) return [];
      const res = await workOrdersControllerGetCosts(workOrderId);
      return unwrapArray<CostEntry>(res);
    },
    enabled: Boolean(workOrderId),
    staleTime: 10_000,
  });

  return {
    costs: query.data ?? [],
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
  };
}

export default useWorkOrderCosts;

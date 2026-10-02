/**
 * @file useWorkOrderHistory.ts
 * @description Hook to retrieve audit history and activity events for a work order
 * via GET /api/v1/work-orders/:id/history.
 * Unwraps the nested response envelope safely via unwrapArray.
 * Strictly typed, zero 'any'.
 */
"use client";

import { useQuery } from "@tanstack/react-query";
import {
  workOrdersControllerGetHistory,
  getWorkOrdersControllerGetHistoryQueryKey,
} from "@/lib/api/generated/work-orders/work-orders";
import { unwrapArray } from "@/lib/api/unwrap";
import type { WorkOrderHistoryItem } from "../types";

export function useWorkOrderHistory(workOrderId: string) {
  const queryKey = getWorkOrdersControllerGetHistoryQueryKey(workOrderId);

  const query = useQuery({
    queryKey,
    queryFn: async () => {
      const res = await workOrdersControllerGetHistory(workOrderId);
      return unwrapArray<WorkOrderHistoryItem>(res);
    },
    enabled: Boolean(workOrderId),
  });

  const history: WorkOrderHistoryItem[] = Array.isArray(query.data)
    ? query.data
    : [];

  return {
    history,
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
  };
}

export default useWorkOrderHistory;

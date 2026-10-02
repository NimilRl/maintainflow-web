/**
 * @file useWorkOrderComments.ts
 * @description Hook to retrieve comments for a specific work order.
 * Since the backend embeds comments inside the work order detail response
 * (GET /api/v1/work-orders/:id), this hook subscribes to the WO detail query,
 * safely unwraps the payload once via unwrapData, and extracts comments.
 * Strictly typed, zero 'any'.
 */
"use client";

import { useQuery } from "@tanstack/react-query";
import {
  workOrdersControllerFindOne,
  getWorkOrdersControllerFindOneQueryKey,
} from "@/lib/api/generated/work-orders/work-orders";
import { unwrapData } from "@/lib/api/unwrap";
import type { WorkOrderDetail, WorkOrderComment } from "../types";

export function useWorkOrderComments(workOrderId: string) {
  const query = useQuery({
    queryKey: getWorkOrdersControllerFindOneQueryKey(workOrderId),
    queryFn: async () => {
      const res = await workOrdersControllerFindOne(workOrderId);
      return unwrapData<WorkOrderDetail>(res);
    },
    enabled: Boolean(workOrderId),
  });

  const comments: WorkOrderComment[] = Array.isArray(query.data?.comments)
    ? query.data.comments
    : [];

  return {
    comments,
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
  };
}

export default useWorkOrderComments;

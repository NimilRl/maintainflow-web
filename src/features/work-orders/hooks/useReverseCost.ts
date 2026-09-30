/**
 * @file useReverseCost.ts
 * @description Mutation hook for reversing a cost entry on a Work Order via
 * POST /api/v1/work-orders/:id/costs/:costId/reverse { reason: string }.
 *
 * Invalidation requirements on success:
 * - Costs list: getWorkOrdersControllerGetCostsQueryKey(id)
 * - Work order detail: getWorkOrdersControllerFindOneQueryKey(id)
 * - Work order list: getWorkOrdersControllerFindAllQueryKey()
 * - Reporting / Analytics queries: ['/api/v1/analytics'] and all related analytics keys
 *
 * Shows backend error message on 409/400/403. Never crashes.
 */
"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  workOrdersControllerReverseCost,
  getWorkOrdersControllerGetCostsQueryKey,
  getWorkOrdersControllerFindOneQueryKey,
  getWorkOrdersControllerFindAllQueryKey,
} from "@/lib/api/generated/work-orders/work-orders";
import {
  getAnalyticsControllerGetCostsByTypeQueryKey,
  getAnalyticsControllerGetCostsOverTimeQueryKey,
  getAnalyticsControllerGetWoStatusQueryKey,
  getAnalyticsControllerGetAssetStatusQueryKey,
} from "@/lib/api/generated/analytics/analytics";
import {
  getInventoryControllerFindAllPartsQueryKey,
  getInventoryControllerGetPartDetailsQueryKey,
} from "@/lib/api/generated/inventory/inventory";
import type { ReverseCostInput } from "../types";

export interface ReverseCostParams {
  costId: string;
  reason: string;
  returnToStock?: boolean;
  partId?: string | null;
}

export function useReverseCost(workOrderId: string) {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: async ({ costId, reason, returnToStock }: ReverseCostParams) => {
      const payload: ReverseCostInput = {
        reason: reason.trim(),
        ...(returnToStock !== undefined ? { returnToStock } : {}),
      };
      return workOrdersControllerReverseCost(workOrderId, costId, payload);
    },
    onSuccess: (_data, variables) => {
      toast.success("Cost entry reversed successfully");

      // Invalidate costs list
      queryClient.invalidateQueries({
        queryKey: getWorkOrdersControllerGetCostsQueryKey(workOrderId),
      });

      // Invalidate WO detail
      queryClient.invalidateQueries({
        queryKey: getWorkOrdersControllerFindOneQueryKey(workOrderId),
      });

      // Invalidate WO list
      queryClient.invalidateQueries({
        queryKey: getWorkOrdersControllerFindAllQueryKey(),
      });

      // Invalidate inventory parts cache
      queryClient.invalidateQueries({
        queryKey: getInventoryControllerFindAllPartsQueryKey(),
      });
      queryClient.invalidateQueries({
        queryKey: ["/api/v1/inventory/parts"],
      });
      if (variables.partId) {
        queryClient.invalidateQueries({
          queryKey: getInventoryControllerGetPartDetailsQueryKey(variables.partId),
        });
      }

      // Invalidate reporting & analytics
      queryClient.invalidateQueries({
        queryKey: ["/api/v1/analytics"],
      });
      queryClient.invalidateQueries({
        queryKey: getAnalyticsControllerGetCostsByTypeQueryKey(),
      });
      queryClient.invalidateQueries({
        queryKey: getAnalyticsControllerGetCostsOverTimeQueryKey(),
      });
      queryClient.invalidateQueries({
        queryKey: getAnalyticsControllerGetWoStatusQueryKey(),
      });
      queryClient.invalidateQueries({
        queryKey: getAnalyticsControllerGetAssetStatusQueryKey(),
      });
    },
    onError: (error: unknown) => {
      let message = "Failed to reverse cost entry";

      if (typeof error === "object" && error !== null) {
        const errObj = error as {
          response?: { data?: { message?: string | string[]; error?: string } };
          message?: string;
        };
        const backendMsg = errObj.response?.data?.message;
        if (typeof backendMsg === "string") {
          message = backendMsg;
        } else if (Array.isArray(backendMsg) && backendMsg.length > 0) {
          message = backendMsg.join(", ");
        } else if (errObj.message) {
          message = errObj.message;
        }
      }

      toast.error(message);
    },
  });

  return {
    reverseCost: mutation.mutateAsync,
    isReversing: mutation.isPending,
    error: mutation.error,
    reset: mutation.reset,
  };
}

export default useReverseCost;

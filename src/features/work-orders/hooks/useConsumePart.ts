/**
 * @file useConsumePart.ts
 * @description Mutation hook for consuming inventory parts on a Work Order via
 * POST /api/v1/work-orders/:id/parts/consume { partId, locationId, quantity, notes }.
 *
 * Invalidation on success:
 * - WO costs: getWorkOrdersControllerGetCostsQueryKey(workOrderId)
 * - WO detail: getWorkOrdersControllerFindOneQueryKey(workOrderId)
 * - Parts list: getInventoryControllerFindAllPartsQueryKey()
 * - Part detail: getInventoryControllerGetPartDetailsQueryKey(partId)
 * - Analytics: ['/api/v1/analytics']
 *
 * Toast on success includes remaining quantity.
 * Extracts backend 409/404/403 error messages safely. Never crashes.
 */
"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  workOrdersControllerConsumePart,
  getWorkOrdersControllerGetCostsQueryKey,
  getWorkOrdersControllerFindOneQueryKey,
} from "@/lib/api/generated/work-orders/work-orders";
import {
  getInventoryControllerFindAllPartsQueryKey,
  getInventoryControllerGetPartDetailsQueryKey,
} from "@/lib/api/generated/inventory/inventory";
import { unwrapData } from "@/lib/api/unwrap";
import type { ConsumePartDto } from "@/lib/api/generated/model/consumePartDto";

export interface ConsumePartVariables {
  partId: string;
  locationId: string;
  quantity: number;
  notes?: string;
}

interface ConsumePartResponseData {
  cost?: unknown;
  transaction?: unknown;
  remainingQuantity?: number;
}

export function useConsumePart(workOrderId: string) {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: async (payload: ConsumePartVariables) => {
      const dto: ConsumePartDto = {
        partId: payload.partId,
        locationId: payload.locationId,
        quantity: payload.quantity,
        notes: payload.notes?.trim() || undefined,
      };
      return workOrdersControllerConsumePart(workOrderId, dto);
    },
    onSuccess: (res, variables) => {
      const data = unwrapData<ConsumePartResponseData>(res);
      const remaining = data?.remainingQuantity;
      const remainingMsg =
        typeof remaining === "number" ? ` (${remaining} remaining in stock)` : "";
      toast.success(`Part consumed successfully${remainingMsg}`);

      // Invalidate WO costs
      queryClient.invalidateQueries({
        queryKey: getWorkOrdersControllerGetCostsQueryKey(workOrderId),
      });

      // Invalidate WO detail
      queryClient.invalidateQueries({
        queryKey: getWorkOrdersControllerFindOneQueryKey(workOrderId),
      });

      // Invalidate parts list & general parts cache
      queryClient.invalidateQueries({
        queryKey: getInventoryControllerFindAllPartsQueryKey(),
      });
      queryClient.invalidateQueries({
        queryKey: ["/api/v1/inventory/parts"],
      });

      // Invalidate specific part detail
      queryClient.invalidateQueries({
        queryKey: getInventoryControllerGetPartDetailsQueryKey(variables.partId),
      });

      // Invalidate analytics queries
      queryClient.invalidateQueries({
        queryKey: ["/api/v1/analytics"],
      });
    },
    onError: (error: unknown) => {
      let message = "Failed to consume part";

      if (error instanceof Error && error.message) {
        message = error.message;
      }

      if (typeof error === "object" && error !== null) {
        const errObj = error as {
          response?: { data?: { message?: string | string[]; error?: string | { message?: string } } };
          message?: string;
        };
        const backendMsg = errObj.response?.data?.message;
        if (typeof backendMsg === "string") {
          message = backendMsg;
        } else if (Array.isArray(backendMsg) && backendMsg.length > 0) {
          message = backendMsg.join(", ");
        } else if (typeof errObj.response?.data?.error === "object" && errObj.response?.data?.error?.message) {
          message = errObj.response.data.error.message;
        } else if (typeof errObj.response?.data?.error === "string") {
          message = errObj.response.data.error;
        }
      }

      toast.error(message);
    },
  });

  return {
    consumePart: mutation.mutateAsync,
    isConsuming: mutation.isPending,
    error: mutation.error,
    reset: mutation.reset,
  };
}

export default useConsumePart;

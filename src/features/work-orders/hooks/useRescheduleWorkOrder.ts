/**
 * @file useRescheduleWorkOrder.ts
 * @description Mutation hook for rescheduling a work order (PATCH /api/v1/work-orders/{id} with dueDate).
 * Implements optimistic cache updates, error rollback, and Sonner feedback toasts.
 */
"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { format } from "date-fns";
import {
  workOrdersControllerUpdate,
  getWorkOrdersControllerFindAllQueryKey,
} from "@/lib/api/generated/work-orders/work-orders";
import type { WorkOrderSummary, WorkOrdersListResponse } from "../types";

export interface ReschedulePayload {
  workOrderId: string;
  newDueDate: string; // ISO string
  newStartDate?: string;
}

export function useRescheduleWorkOrder() {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: async ({ workOrderId, newDueDate, newStartDate }: ReschedulePayload) => {
      const payload = {
        dueDate: newDueDate,
        ...(newStartDate ? { startDate: newStartDate } : {}),
      };
      const response = await workOrdersControllerUpdate(workOrderId, payload);
      return response;
    },
    onMutate: async ({ workOrderId, newDueDate, newStartDate }) => {
      // Cancel outgoing refetches so they don't overwrite optimistic update
      await queryClient.cancelQueries({
        queryKey: getWorkOrdersControllerFindAllQueryKey(),
      });

      // Snapshot previous cache entries
      const previousData = queryClient.getQueriesData<WorkOrdersListResponse>({
        queryKey: getWorkOrdersControllerFindAllQueryKey(),
      });

      // Optimistically update matching work orders across cached list queries
      queryClient.setQueriesData<WorkOrdersListResponse>(
        { queryKey: getWorkOrdersControllerFindAllQueryKey() },
        (old) => {
          if (!old || !Array.isArray(old.data)) return old;

          const updatedList = old.data.map((wo: WorkOrderSummary) => {
            if (wo.id === workOrderId) {
              return {
                ...wo,
                dueDate: newDueDate,
                ...(newStartDate ? { startDate: newStartDate } : {}),
              };
            }
            return wo;
          });

          return {
            ...old,
            data: updatedList,
          };
        }
      );

      return { previousData };
    },
    onError: (err, _variables, context) => {
      // Rollback to previous data on error
      if (context?.previousData) {
        for (const [key, val] of context.previousData) {
          queryClient.setQueryData(key, val);
        }
      }

      const message =
        err instanceof Error
          ? err.message
          : "Failed to reschedule work order. Changes were rolled back.";
      toast.error(message);
    },
    onSuccess: (_data, variables) => {
      const formattedDate = format(new Date(variables.newDueDate), "MMM d, yyyy");
      toast.success(`Work order rescheduled to ${formattedDate}`);
    },
    onSettled: () => {
      // Invalidate queries to ensure server consistency
      queryClient.invalidateQueries({
        queryKey: getWorkOrdersControllerFindAllQueryKey(),
      });
    },
  });

  return {
    reschedule: mutation.mutateAsync,
    isRescheduling: mutation.isPending,
  };
}

export default useRescheduleWorkOrder;

/**
 * @file useWorkOrderDetail.ts
 * @description Feature hook for WO detail page: findOne, status actions,
 * timer start/stop, manual time log. Uses generated hooks + customInstance
 * for untyped endpoints. Per rules.md §2: strictly typed, zero 'any'.
 */
"use client";

import { useQueryClient, useMutation, useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  workOrdersControllerFindOne,
  getWorkOrdersControllerFindOneQueryKey,
  getWorkOrdersControllerFindAllQueryKey,
  workOrdersControllerStart,
  workOrdersControllerComplete,
  workOrdersControllerCancel,
  workOrdersControllerHold,
  workOrdersControllerStartTimer,
  workOrdersControllerStopTimer,
  getWorkOrdersControllerGetCostsQueryKey,
} from "@/lib/api/generated/work-orders/work-orders";
import { customInstance, unwrapData } from "@/lib/api/client";
import type {
  WorkOrderDetail,
  WorkOrderStatus,
  TimeLog,
  AddCostFormValues,
} from "../types";

const STATUS_LABELS: Record<WorkOrderStatus, string> = {
  open: "Open",
  in_progress: "In Progress",
  on_hold: "On Hold",
  complete: "Complete",
  cancelled: "Cancelled",
};

export function useWorkOrderDetail(id: string) {
  const queryClient = useQueryClient();

  // ─── findOne query ──────────────────────────────────────────
  const detailQueryKey = getWorkOrdersControllerFindOneQueryKey(id);
  const listQueryKey = getWorkOrdersControllerFindAllQueryKey();
  const costsQueryKey = getWorkOrdersControllerGetCostsQueryKey(id);

  const detailQuery = useQuery({
    queryKey: detailQueryKey,
    queryFn: async () => {
      const res = await workOrdersControllerFindOne(id);
      return unwrapData<WorkOrderDetail>(res);
    },
    enabled: !!id,
    staleTime: 30_000,
  });

  const workOrder = detailQuery.data;

  function invalidateAll() {
    queryClient.invalidateQueries({ queryKey: detailQueryKey });
    queryClient.invalidateQueries({ queryKey: listQueryKey });
    queryClient.invalidateQueries({ queryKey: costsQueryKey });
  }

  // ─── Status action mutations ────────────────────────────────
  const statusActionMap: Record<string, (id: string) => Promise<unknown>> = {
    in_progress: workOrdersControllerStart,
    complete: workOrdersControllerComplete,
    on_hold: workOrdersControllerHold,
    cancelled: workOrdersControllerCancel,
  };

  const statusMutation = useMutation({
    mutationFn: async (targetStatus: WorkOrderStatus) => {
      const actionFn = statusActionMap[targetStatus];
      if (!actionFn) {
        throw new Error(`No action endpoint for status: ${targetStatus}`);
      }
      return actionFn(id);
    },
    onSuccess: (_data, targetStatus) => {
      toast.success(`Work order moved to ${STATUS_LABELS[targetStatus]}`);
      invalidateAll();
    },
    onError: (error: unknown, targetStatus) => {
      // Extract backend "allowed transitions" message from 409 responses
      const errMsg =
        error instanceof Error ? error.message : "Status change failed";
      toast.error(
        `Cannot transition to ${STATUS_LABELS[targetStatus]}: ${errMsg}`
      );
    },
  });

  // ─── Timer mutations ────────────────────────────────────────
  const startTimerMutation = useMutation({
    mutationFn: () => workOrdersControllerStartTimer(id),
    onSuccess: () => {
      toast.success("Timer started");
      invalidateAll();
    },
    onError: (error: unknown) => {
      const msg = error instanceof Error ? error.message : "Failed to start timer";
      toast.error(msg);
    },
  });

  const stopTimerMutation = useMutation({
    mutationFn: () => workOrdersControllerStopTimer(id, {}),
    onSuccess: () => {
      toast.success("Timer stopped");
      invalidateAll();
    },
    onError: (error: unknown) => {
      const msg = error instanceof Error ? error.message : "Failed to stop timer";
      toast.error(msg);
    },
  });

  // ─── Manual time log mutation ───────────────────────────────
  const addManualTimeMutation = useMutation({
    mutationFn: async (payload: {
      durationMinutes: number;
      notes?: string;
    }) => {
      const result = await customInstance<TimeLog>(
        `/api/v1/work-orders/${id}/timer/manual`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );
      return result;
    },
    onSuccess: () => {
      toast.success("Time logged");
      invalidateAll();
    },
    onError: (error: unknown) => {
      const msg =
        error instanceof Error ? error.message : "Failed to log time";
      toast.error(msg);
    },
  });

  // ─── Add cost mutation (POST /api/v1/work-orders/{id}/costs) ──
  const addCostMutation = useMutation({
    mutationFn: async (payload: AddCostFormValues) => {
      const body = {
        costType: payload.costType,
        description: payload.description.trim(),
        quantity: payload.quantity,
        unitCost: payload.unitCost,
        partId: payload.partId || undefined,
        locationId: payload.locationId || undefined,
      };

      const result = await customInstance(
        `/api/v1/work-orders/${id}/costs`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }
      );
      return result;
    },
    onSuccess: () => {
      toast.success("Cost added successfully");
      invalidateAll();
    },
    onError: (error: unknown) => {
      const msg =
        error instanceof Error ? error.message : "Failed to add cost";
      toast.error(msg);
    },
  });

  return {
    workOrder,
    isLoading: detailQuery.isLoading,
    isError: detailQuery.isError,
    error: detailQuery.error,
    refetch: detailQuery.refetch,

    // Status actions
    changeStatus: statusMutation.mutate,
    isChangingStatus: statusMutation.isPending,

    // Timer
    startTimer: startTimerMutation.mutate,
    stopTimer: stopTimerMutation.mutate,
    isTimerLoading:
      startTimerMutation.isPending || stopTimerMutation.isPending,

    // Manual time
    addManualTime: addManualTimeMutation.mutate,
    isAddingTime: addManualTimeMutation.isPending,

    // Costs
    addCost: addCostMutation.mutate,
    isAddingCost: addCostMutation.isPending,
  };
}

export default useWorkOrderDetail;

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
  workOrdersControllerReopen,
  workOrdersControllerDuplicate,
  workOrdersControllerAssign,
  workOrdersControllerSign,
  workOrdersControllerPrint,
  workOrdersControllerGetProcedures,
  workOrdersControllerPatchProcedureItem,
  getWorkOrdersControllerGetProceduresQueryKey,
  workOrdersControllerStartTimer,
  workOrdersControllerStopTimer,
  getWorkOrdersControllerGetCostsQueryKey,
} from "@/lib/api/generated/work-orders/work-orders";
import { customInstance, unwrapData } from "@/lib/api/client";
import { unwrapArray } from "@/lib/api/unwrap";
import type {
  CompleteWorkOrderDto,
  HoldWorkOrderDto,
  CancelWorkOrderDto,
  ReopenWorkOrderDto,
  AssignWorkOrderDto,
  SignWorkOrderDto,
  PatchProcedureItemDto,
} from "@/lib/api/generated/model";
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

  const proceduresQueryKey = getWorkOrdersControllerGetProceduresQueryKey(id);

  const proceduresQuery = useQuery({
    queryKey: proceduresQueryKey,
    queryFn: async () => {
      const res = await workOrdersControllerGetProcedures(id);
      return unwrapArray(res);
    },
    enabled: !!id,
  });

  function invalidateAll() {
    queryClient.invalidateQueries({ queryKey: detailQueryKey });
    queryClient.invalidateQueries({ queryKey: listQueryKey });
    queryClient.invalidateQueries({ queryKey: costsQueryKey });
    queryClient.invalidateQueries({ queryKey: ["/api/v1/inventory/parts"] });
    queryClient.invalidateQueries({ queryKey: ["/api/v1/inventory/transactions"] });
  }

  // ─── Status action mutations ────────────────────────────────
  const statusMutation = useMutation({
    mutationFn: async ({
      targetStatus,
      reason,
      notes,
      parts,
    }: {
      targetStatus: WorkOrderStatus;
      reason?: string;
      notes?: string;
      parts?: Array<{ partId: string; locationId: string; quantity: number; notes?: string }>;
    }) => {
      switch (targetStatus) {
        case "in_progress":
          return workOrdersControllerStart(id);
        case "complete": {
          const dto: CompleteWorkOrderDto = {
            ...(notes ? { notes } : {}),
            ...(parts && parts.length > 0 ? { parts } : {}),
          };
          return workOrdersControllerComplete(id, dto);
        }
        case "on_hold": {
          const dto: HoldWorkOrderDto = { reason: reason ?? "" };
          return workOrdersControllerHold(id, dto);
        }
        case "cancelled": {
          const dto: CancelWorkOrderDto = { reason: reason ?? "" };
          return workOrdersControllerCancel(id, dto);
        }
        default:
          throw new Error(`No action endpoint for status: ${targetStatus}`);
      }
    },
    onSuccess: (_data, variables) => {
      toast.success(`Work order moved to ${STATUS_LABELS[variables.targetStatus]}`);
      invalidateAll();
    },
    onError: (error: unknown, variables) => {
      const errMsg =
        error instanceof Error ? error.message : "Status change failed";
      toast.error(
        `Cannot transition to ${STATUS_LABELS[variables.targetStatus]}: ${errMsg}`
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
    mutationFn: (notes?: string) => workOrdersControllerStopTimer(id, notes ? { notes } : {}),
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

  // ─── Assign mutation (POST /api/v1/work-orders/{id}/assign) ───
  const assignMutation = useMutation({
    mutationFn: async (dto: AssignWorkOrderDto) =>
      workOrdersControllerAssign(id, dto),
    onSuccess: () => {
      toast.success("Assignees updated");
      invalidateAll();
    },
    onError: (error: unknown) => {
      const msg = error instanceof Error ? error.message : "Failed to update assignees";
      toast.error(msg);
    },
  });

  // ─── Reopen ─────────────────────────────────────────────────
  const reopenMutation = useMutation({
    mutationFn: (dto: ReopenWorkOrderDto) => workOrdersControllerReopen(id, dto),
    onSuccess: () => {
      toast.success("Work order reopened");
      invalidateAll();
    },
    onError: (error: unknown) => {
      const msg = error instanceof Error ? error.message : "Failed to reopen";
      toast.error(msg);
    },
  });

  // ─── Duplicate ───────────────────────────────────────────────
  const duplicateMutation = useMutation({
    mutationFn: () => workOrdersControllerDuplicate(id),
    onSuccess: () => {
      toast.success("Work order duplicated");
      queryClient.invalidateQueries({ queryKey: listQueryKey });
    },
    onError: (error: unknown) => {
      const msg = error instanceof Error ? error.message : "Failed to duplicate";
      toast.error(msg);
    },
  });

  // ─── Sign ────────────────────────────────────────────────────
  const signMutation = useMutation({
    mutationFn: (dto: SignWorkOrderDto) => workOrdersControllerSign(id, dto),
    onSuccess: () => {
      toast.success("Work order signed");
      invalidateAll();
    },
    onError: (error: unknown) => {
      const msg = error instanceof Error ? error.message : "Failed to sign";
      toast.error(msg);
    },
  });

  // ─── Print (returns PDF blob URL) ────────────────────────────
  const getPrintUrl = async (): Promise<string> => {
    const res = await workOrdersControllerPrint(id);
    const data = unwrapData<{ url?: string; pdfUrl?: string }>(res);
    return data?.url ?? data?.pdfUrl ?? "";
  };

  // ─── Procedure item patch ────────────────────────────────────
  const patchProcedureItemMutation = useMutation({
    mutationFn: ({
      itemId,
      dto,
    }: {
      itemId: string;
      dto: PatchProcedureItemDto;
    }) => workOrdersControllerPatchProcedureItem(id, itemId, dto),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: proceduresQueryKey });
    },
    onError: (error: unknown) => {
      const msg = error instanceof Error ? error.message : "Failed to update procedure item";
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

    // Status actions — accepts (targetStatus, reason?, notes?) for UI convenience
    changeStatus: (
      targetStatus: WorkOrderStatus,
      reason?: string,
      notes?: string,
      parts?: Array<{ partId: string; locationId: string; quantity: number; notes?: string }>
    ) => statusMutation.mutateAsync({ targetStatus, reason, notes, parts }),
    isChangingStatus: statusMutation.isPending,

    // Timer
    startTimer: startTimerMutation.mutate,
    stopTimer: (notes?: string) => stopTimerMutation.mutate(notes),
    isTimerLoading:
      startTimerMutation.isPending || stopTimerMutation.isPending,

    // Manual time
    addManualTime: addManualTimeMutation.mutate,
    isAddingTime: addManualTimeMutation.isPending,

    // Assign — dto uses { userIds?, teamIds? } per AssignWorkOrderDto spec
    assignUsers: (dto: AssignWorkOrderDto) => assignMutation.mutate(dto),
    isAssigning: assignMutation.isPending,

    // Reopen
    reopenWorkOrder: (reason: string) => reopenMutation.mutate({ reason }),
    isReopening: reopenMutation.isPending,

    // Duplicate
    duplicateWorkOrder: () => duplicateMutation.mutateAsync(),
    isDuplicating: duplicateMutation.isPending,

    // Sign
    signWorkOrder: (dto: SignWorkOrderDto) => signMutation.mutate(dto),
    isSigning: signMutation.isPending,

    // Print
    getPrintUrl,

    // Procedures
    procedures: proceduresQuery.data ?? [],
    isLoadingProcedures: proceduresQuery.isLoading,
    patchProcedureItem: (itemId: string, dto: PatchProcedureItemDto) =>
      patchProcedureItemMutation.mutate({ itemId, dto }),
    isPatchingProcedure: patchProcedureItemMutation.isPending,

    // Costs
    addCost: addCostMutation.mutate,
    isAddingCost: addCostMutation.isPending,
  };
}

export default useWorkOrderDetail;

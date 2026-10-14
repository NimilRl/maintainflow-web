"use client";

import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  useInventoryControllerFindAllParts,
  useInventoryControllerCreatePart,
  useInventoryControllerUpdatePart,
  useInventoryControllerRemovePart,
  useInventoryControllerAdjustInventory,
  useInventoryControllerGetTransactions,
  useInventoryControllerTransfer,
  useInventoryControllerExecuteCycleCount,
  getInventoryControllerFindAllPartsQueryKey,
  getInventoryControllerGetTransactionsQueryKey,
} from "@/lib/api/generated/inventory/inventory";
import { handleApiError } from "@/lib/api/handleApiError";
import { normaliseList, unwrapArray } from "@/lib/api/unwrap";
import type {
  CreatePartDto,
  UpdatePartDto,
  AdjustInventoryDto,
  TransferInventoryDto,
  CycleCountDto,
} from "@/lib/api/generated/model";

export function useInventory(params?: { page?: number; pageSize?: number; search?: string }) {
  const queryClient = useQueryClient();
  const listKey = getInventoryControllerFindAllPartsQueryKey();
  const txKey = getInventoryControllerGetTransactionsQueryKey();

  const partsQuery = useInventoryControllerFindAllParts();
  const partsList = normaliseList(partsQuery.data, {
    page: params?.page,
    pageSize: params?.pageSize,
  });

  const transactionsQuery = useInventoryControllerGetTransactions();
  const transactions = unwrapArray(transactionsQuery.data);

  const invalidateParts = () => queryClient.invalidateQueries({ queryKey: listKey });
  const invalidateTx = () => queryClient.invalidateQueries({ queryKey: txKey });

  const createMutation = useInventoryControllerCreatePart({
    mutation: {
      onSuccess: async () => { await invalidateParts(); toast.success("Part created"); },
      onError: (err: unknown) => handleApiError(err),
    },
  });

  const updateMutation = useInventoryControllerUpdatePart({
    mutation: {
      onSuccess: async () => { await invalidateParts(); toast.success("Part updated"); },
      onError: (err: unknown) => handleApiError(err),
    },
  });

  const removeMutation = useInventoryControllerRemovePart({
    mutation: {
      onSuccess: async () => { await invalidateParts(); toast.success("Part deleted"); },
      onError: (err: unknown) => handleApiError(err),
    },
  });

  const adjustMutation = useInventoryControllerAdjustInventory({
    mutation: {
      onSuccess: async () => {
        await Promise.all([invalidateParts(), invalidateTx()]);
        toast.success("Inventory adjusted");
      },
      onError: (err: unknown) => handleApiError(err),
    },
  });

  const transferMutation = useInventoryControllerTransfer({
    mutation: {
      onSuccess: async () => {
        await Promise.all([invalidateParts(), invalidateTx()]);
        toast.success("Transfer completed");
      },
      onError: (err: unknown) => handleApiError(err),
    },
  });

  const cycleCountMutation = useInventoryControllerExecuteCycleCount({
    mutation: {
      onSuccess: async () => {
        await Promise.all([invalidateParts(), invalidateTx()]);
        toast.success("Cycle count submitted");
      },
      onError: (err: unknown) => handleApiError(err),
    },
  });

  return {
    parts: partsList.items,
    total: partsList.total,
    page: partsList.page,
    pageSize: partsList.pageSize,
    hasNextPage: partsList.hasNextPage,
    isLoading: partsQuery.isLoading,
    isFetching: partsQuery.isFetching,
    isError: partsQuery.isError,
    error: partsQuery.error,
    refetch: partsQuery.refetch,

    transactions,
    isLoadingTransactions: transactionsQuery.isLoading,

    createPart: (dto: CreatePartDto) => createMutation.mutateAsync({ data: dto }),
    isCreating: createMutation.isPending,

    updatePart: (id: string, dto: UpdatePartDto) =>
      updateMutation.mutateAsync({ id, data: dto }),
    isUpdating: updateMutation.isPending,

    deletePart: (id: string) => removeMutation.mutate({ id }),
    isDeleting: removeMutation.isPending,

    adjustInventory: (id: string, dto: AdjustInventoryDto) =>
      adjustMutation.mutateAsync({ id, data: dto }),
    isAdjusting: adjustMutation.isPending,

    transferInventory: (dto: TransferInventoryDto) =>
      transferMutation.mutateAsync({ data: dto }),
    isTransferring: transferMutation.isPending,

    executeCycleCount: (dto: CycleCountDto) =>
      cycleCountMutation.mutateAsync({ data: dto }),
    isCountingCycle: cycleCountMutation.isPending,
  };
}

export default useInventory;

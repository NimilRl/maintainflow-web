"use client";

import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  useProcurementControllerFindAll,
  useProcurementControllerFindOne,
  useProcurementControllerCreate,
  useProcurementControllerRemove,
  useProcurementControllerSubmit,
  useProcurementControllerApprove,
  useProcurementControllerCancel,
  useProcurementControllerReceive,
  getProcurementControllerFindAllQueryKey,
} from "@/lib/api/generated/procurement/procurement";
import type {
  CreatePurchaseOrderDto,
  ReceivePurchaseOrderDto,
  ProcurementControllerFindAllParams,
} from "@/lib/api/generated/model";
import { normaliseList, unwrapData } from "@/lib/api/unwrap";
import { handleApiError } from "@/lib/api/handleApiError";

export function useProcurement(params?: ProcurementControllerFindAllParams) {
  const queryClient = useQueryClient();

  const query = useProcurementControllerFindAll(params);
  const createMutation = useProcurementControllerCreate();
  const removeMutation = useProcurementControllerRemove();
  const submitMutation = useProcurementControllerSubmit();
  const approveMutation = useProcurementControllerApprove();
  const cancelMutation = useProcurementControllerCancel();
  const receiveMutation = useProcurementControllerReceive();

  const listResult = normaliseList(query.data);

  const invalidate = () =>
    queryClient.invalidateQueries({
      queryKey: getProcurementControllerFindAllQueryKey(),
    });

  const createPurchaseOrder = async (dto: CreatePurchaseOrderDto) => {
    try {
      const result = await createMutation.mutateAsync({ data: dto });
      await invalidate();
      toast.success("Purchase order created");
      return result;
    } catch (err: unknown) {
      handleApiError(err);
      throw err;
    }
  };

  const removePurchaseOrder = async (id: string) => {
    try {
      await removeMutation.mutateAsync({ id });
      await invalidate();
      toast.success("Purchase order deleted");
    } catch (err: unknown) {
      handleApiError(err);
      throw err;
    }
  };

  const submitPurchaseOrder = async (id: string) => {
    try {
      const result = await submitMutation.mutateAsync({ id });
      await invalidate();
      toast.success("Purchase order submitted");
      return result;
    } catch (err: unknown) {
      handleApiError(err);
      throw err;
    }
  };

  const approvePurchaseOrder = async (id: string) => {
    try {
      const result = await approveMutation.mutateAsync({ id });
      await invalidate();
      toast.success("Purchase order approved");
      return result;
    } catch (err: unknown) {
      handleApiError(err);
      throw err;
    }
  };

  const cancelPurchaseOrder = async (id: string) => {
    try {
      const result = await cancelMutation.mutateAsync({ id });
      await invalidate();
      toast.success("Purchase order cancelled");
      return result;
    } catch (err: unknown) {
      handleApiError(err);
      throw err;
    }
  };

  const receivePurchaseOrder = async (id: string, dto: ReceivePurchaseOrderDto) => {
    try {
      const result = await receiveMutation.mutateAsync({ id, data: dto });
      await invalidate();
      toast.success("Purchase order received — inventory updated");
      return result;
    } catch (err: unknown) {
      handleApiError(err);
      throw err;
    }
  };

  return {
    purchaseOrders: listResult.items,
    total: listResult.total,
    page: listResult.page,
    pageSize: listResult.pageSize,
    hasNextPage: listResult.hasNextPage,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
    createPurchaseOrder,
    isCreating: createMutation.isPending,
    removePurchaseOrder,
    isRemoving: removeMutation.isPending,
    submitPurchaseOrder,
    isSubmitting: submitMutation.isPending,
    approvePurchaseOrder,
    isApproving: approveMutation.isPending,
    cancelPurchaseOrder,
    isCancelling: cancelMutation.isPending,
    receivePurchaseOrder,
    isReceiving: receiveMutation.isPending,
  };
}

export function usePurchaseOrder(id: string) {
  const query = useProcurementControllerFindOne(id);
  return {
    purchaseOrder: unwrapData(query.data),
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
  };
}

export default useProcurement;

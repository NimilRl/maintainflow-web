/**
 * @file useWorkOrdersList.ts
 * @description Feature hook wrapping generated useWorkOrdersControllerFindAll.
 * Provides typed WorkOrdersListResponse data, server-side filtering, search, pagination,
 * and site scoping. Per rules.md §2: strictly typed, zero 'any'.
 */
"use client";

import {
  useWorkOrdersControllerFindAll,
  useWorkOrdersControllerRemove,
  getWorkOrdersControllerFindAllQueryKey,
} from "@/lib/api/generated/work-orders/work-orders";
import type { WorkOrdersControllerFindAllParams } from "@/lib/api/generated/model/workOrdersControllerFindAllParams";
import { useSiteStore } from "@/stores/siteStore";
import { unwrapPaginated } from "@/lib/api/unwrap";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import type {
  WorkOrder,
  WorkOrderStatus,
  Priority,
} from "../types";

export interface UseWorkOrdersListParams {
  page?: number;
  pageSize?: number;
  search?: string;
  status?: WorkOrderStatus | "all" | string;
  priority?: Priority | "all" | string;
  siteId?: string;
  categoryId?: string;
  assigneeId?: string;
  overdue?: string;
  pmId?: string;
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function useWorkOrdersList(params: UseWorkOrdersListParams = {}) {
  const { activeSiteId } = useSiteStore();

  // Determine siteId: only pass to backend if it's a valid UUID (avoids 400 validation error)
  const targetSiteId = params.siteId || activeSiteId;
  const validSiteId =
    targetSiteId && UUID_REGEX.test(targetSiteId) ? targetSiteId : undefined;

  // Build query parameters, omitting "all" or empty values
  const queryParams: Record<string, unknown> = {
    page: params.page ?? 1,
    pageSize: params.pageSize ?? 25,
  };

  if (params.search && params.search.trim().length > 0) {
    queryParams.search = params.search.trim();
  }

  if (params.status && params.status !== "all") {
    queryParams.status = params.status;
  }

  if (params.priority && params.priority !== "all") {
    queryParams.priority = params.priority;
  }

  if (validSiteId) {
    queryParams.siteId = validSiteId;
  }

  if (params.categoryId && params.categoryId !== "all") {
    queryParams.categoryId = params.categoryId;
  }

  if (params.assigneeId && params.assigneeId !== "all") {
    queryParams.assigneeId = params.assigneeId;
  }

  if (params.overdue) {
    queryParams.overdue = params.overdue;
  }

  if (params.pmId) {
    queryParams.pmId = params.pmId;
  }

  // Call generated hook with extended params
  const query = useWorkOrdersControllerFindAll(
    queryParams as unknown as WorkOrdersControllerFindAllParams,
    {
      query: {
        placeholderData: (previousData) => previousData,
      },
    }
  );

  // Unwrap response using centralized helper
  const { data: workOrders, meta } = unwrapPaginated<WorkOrder>(query.data, {
    page: params.page ?? 1,
    pageSize: params.pageSize ?? 25,
    total: 0,
  });

  const queryClient = useQueryClient();
  const deleteMutation = useWorkOrdersControllerRemove();

  const deleteWorkOrder = async (id: string) => {
    try {
      await deleteMutation.mutateAsync({ id });
      await queryClient.invalidateQueries({
        queryKey: getWorkOrdersControllerFindAllQueryKey(),
      });
      toast.success("Work order deleted successfully");
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Failed to delete work order";
      toast.error(message);
      throw err;
    }
  };

  return {
    workOrders,
    meta,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
    deleteWorkOrder,
    isDeleting: deleteMutation.isPending,
  };
}

export default useWorkOrdersList;

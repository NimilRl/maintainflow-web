/**
 * @file useWorkOrderUpdate.ts
 * @description Feature hook for updating a Work Order via PATCH /api/v1/work-orders/{id}.
 * Uses generated useWorkOrdersControllerUpdate mutation, invalidates query cache,
 * and surfaces backend errors via toast. Strictly typed, zero 'any'.
 */
"use client";

import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  useWorkOrdersControllerUpdate,
  getWorkOrdersControllerFindAllQueryKey,
  getWorkOrdersControllerFindOneQueryKey,
} from "@/lib/api/generated/work-orders/work-orders";
import type { UpdateWorkOrderDto } from "@/lib/api/generated/model";
import type { CreateWorkOrderInput } from "../types";

export function useWorkOrderUpdate() {
  const queryClient = useQueryClient();
  const listQueryKey = getWorkOrdersControllerFindAllQueryKey();

  const mutation = useWorkOrdersControllerUpdate({
    mutation: {
      onSuccess: (_data, variables) => {
        toast.success("Work order updated successfully");
        queryClient.invalidateQueries({ queryKey: listQueryKey });
        if (variables.id) {
          queryClient.invalidateQueries({
            queryKey: getWorkOrdersControllerFindOneQueryKey(variables.id),
          });
        }
      },
      onError: (error: unknown) => {
        const msg =
          error instanceof Error
            ? error.message
            : "Failed to update work order";
        toast.error(msg);
      },
    },
  });

  /**
   * Update a WO by ID. Strips empty strings / invalid fields before sending.
   */
  async function updateWorkOrder(
    id: string,
    input: Partial<CreateWorkOrderInput>
  ): Promise<void> {
    const payload: UpdateWorkOrderDto = {};

    if (input.title !== undefined && input.title.trim().length > 0) {
      payload.title = input.title.trim();
    }
    if (input.description !== undefined) {
      payload.description = input.description.trim();
    }
    if (input.priority) {
      payload.priority = input.priority;
    }
    if (input.workType) {
      payload.workType = input.workType;
    }
    if (input.categoryId !== undefined) {
      payload.categoryId = input.categoryId || undefined;
    }
    if (input.locationId !== undefined) {
      payload.locationId = input.locationId || undefined;
    }
    if (input.dueDate !== undefined) {
      payload.dueDate = input.dueDate || undefined;
    }
    if (input.startDate !== undefined) {
      payload.startDate = input.startDate || undefined;
    }
    if (typeof input.estimatedHours === "number" && !isNaN(input.estimatedHours)) {
      payload.estimatedHours = input.estimatedHours;
    }
    if (typeof input.estimatedMinutes === "number" && !isNaN(input.estimatedMinutes)) {
      payload.estimatedMinutes = input.estimatedMinutes;
    }
    if (input.assetIds) {
      payload.assetIds = input.assetIds;
    }
    if (input.assigneeUserIds) {
      payload.assigneeUserIds = input.assigneeUserIds;
    }
    if (input.vendorIds) {
      payload.vendorIds = input.vendorIds;
    }
    if (input.partIds) {
      payload.partIds = input.partIds;
    }
    if (input.recurrence && input.recurrence !== "none") {
      payload.recurrence = input.recurrence.trim();
    }
    if (typeof input.requiresApproval === "boolean") {
      payload.requiresApproval = input.requiresApproval;
    }

    await mutation.mutateAsync({
      id,
      data: payload,
    });
  }

  return {
    updateWorkOrder,
    isUpdating: mutation.isPending,
    isError: mutation.isError,
    error: mutation.error,
  };
}

export default useWorkOrderUpdate;

/**
 * @file useWorkOrderCreate.ts
 * @description Feature hook for creating a Work Order via POST /api/v1/work-orders.
 * Uses the generated useWorkOrdersControllerCreate mutation, invalidates the list,
 * and surfaces backend errors via toast. Per rules.md §2: strictly typed, zero 'any'.
 */
"use client";

import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  useWorkOrdersControllerCreate,
  getWorkOrdersControllerFindAllQueryKey,
} from "@/lib/api/generated/work-orders/work-orders";
import type { CreateWorkOrderInput } from "../types";

export function useWorkOrderCreate() {
  const queryClient = useQueryClient();
  const listQueryKey = getWorkOrdersControllerFindAllQueryKey();

  const mutation = useWorkOrdersControllerCreate({
    mutation: {
      onSuccess: () => {
        toast.success("Work order created");
        queryClient.invalidateQueries({ queryKey: listQueryKey });
      },
      onError: (error: unknown) => {
        const msg =
          error instanceof Error
            ? error.message
            : "Failed to create work order";
        toast.error(msg);
      },
    },
  });

  /**
   * Create a WO. Strips undefined/empty optional fields before sending.
   * Note: The live backend assigns the tenant/site automatically from auth context.
   * Sending siteId causes a 400 VALIDATION_ERROR ("property siteId should not exist").
   */
  async function createWorkOrder(
    input: CreateWorkOrderInput
  ): Promise<void> {
    // Build the payload, omitting empty optional fields and siteId
    const payload: Record<string, unknown> = {
      title: input.title.trim(),
    };

    if (input.description?.trim()) payload.description = input.description.trim();
    if (input.priority) payload.priority = input.priority;
    if (input.workType) payload.workType = input.workType;
    if (input.categoryId) payload.categoryId = input.categoryId;
    if (input.locationId) payload.locationId = input.locationId;
    if (input.dueDate) payload.dueDate = input.dueDate;
    if (input.startDate) payload.startDate = input.startDate;
    if (typeof input.estimatedHours === "number" && !isNaN(input.estimatedHours))
      payload.estimatedHours = input.estimatedHours;
    if (
      typeof input.estimatedMinutes === "number" &&
      !isNaN(input.estimatedMinutes)
    )
      payload.estimatedMinutes = input.estimatedMinutes;
    if (input.assetIds && input.assetIds.length > 0)
      payload.assetIds = input.assetIds;
    if (input.assigneeUserIds && input.assigneeUserIds.length > 0)
      payload.assigneeUserIds = input.assigneeUserIds;
    if (input.vendorIds && input.vendorIds.length > 0)
      payload.vendorIds = input.vendorIds;
    if (input.partIds && input.partIds.length > 0)
      payload.partIds = input.partIds;
    if (input.recurrence && input.recurrence !== "none" && input.recurrence.trim())
      payload.recurrence = input.recurrence.trim();
    if (typeof input.requiresApproval === "boolean")
      payload.requiresApproval = input.requiresApproval;

    await mutation.mutateAsync({
      // The generated DTO has opaque enum types; cast via unknown to bridge
      data: payload as unknown as Parameters<typeof mutation.mutateAsync>[0]["data"],
    });
  }

  return {
    createWorkOrder,
    isCreating: mutation.isPending,
    isError: mutation.isError,
    error: mutation.error,
  };
}

export default useWorkOrderCreate;

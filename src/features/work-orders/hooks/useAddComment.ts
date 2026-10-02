/**
 * @file useAddComment.ts
 * @description Mutation hook for adding a comment to a work order.
 * Implements optimistic updates:
 * - Appends the new comment immediately to TanStack Query cache.
 * - Rolls back and displays toast error if request fails.
 * - On success, invalidates comments (WO detail) and history queries.
 * Strictly typed, zero 'any'.
 */
"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  workOrdersControllerAddComment,
  getWorkOrdersControllerFindOneQueryKey,
  getWorkOrdersControllerGetHistoryQueryKey,
} from "@/lib/api/generated/work-orders/work-orders";
import { useAuthStore } from "@/stores/authStore";
import type { WorkOrderDetail, WorkOrderComment } from "../types";

export interface AddCommentParams {
  body: string;
}

export function useAddComment(workOrderId: string) {
  const queryClient = useQueryClient();
  const currentUser = useAuthStore((s) => s.user);

  const mutation = useMutation({
    mutationFn: async ({ body }: AddCommentParams) => {
      return workOrdersControllerAddComment(workOrderId, { body });
    },
    onMutate: async ({ body }) => {
      const detailKey = getWorkOrdersControllerFindOneQueryKey(workOrderId);

      // Cancel outgoing queries to prevent overwriting optimistic state
      await queryClient.cancelQueries({ queryKey: detailKey });

      // Snapshot previous detail
      const previousDetail = queryClient.getQueryData<WorkOrderDetail>(detailKey);

      // Construct optimistic comment
      const optimisticComment: WorkOrderComment = {
        id: `temp-${Date.now()}`,
        workOrderId,
        userId: currentUser?.id || "temp-user",
        body,
        createdAt: new Date().toISOString(),
        user: {
          id: currentUser?.id || "temp-user",
          firstName: currentUser?.firstName || "You",
          lastName: currentUser?.lastName || "",
          avatarUrl: currentUser?.avatarUrl || null,
        },
      };

      // Optimistically insert
      if (previousDetail) {
        queryClient.setQueryData<WorkOrderDetail>(detailKey, {
          ...previousDetail,
          comments: [...(previousDetail.comments || []), optimisticComment],
        });
      }

      return { previousDetail };
    },
    onError: (error: unknown, _vars, context) => {
      // Rollback on error
      if (context?.previousDetail) {
        queryClient.setQueryData(
          getWorkOrdersControllerFindOneQueryKey(workOrderId),
          context.previousDetail
        );
      }

      let message = "Failed to add comment";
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
    onSuccess: () => {
      toast.success("Comment added");
    },
    onSettled: () => {
      // Always resync with server truth
      queryClient.invalidateQueries({
        queryKey: getWorkOrdersControllerFindOneQueryKey(workOrderId),
      });
      queryClient.invalidateQueries({
        queryKey: getWorkOrdersControllerGetHistoryQueryKey(workOrderId),
      });
    },
  });

  return {
    addComment: mutation.mutateAsync,
    isAddingComment: mutation.isPending,
    error: mutation.error,
    reset: mutation.reset,
  };
}

export default useAddComment;

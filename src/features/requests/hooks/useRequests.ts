/**
 * @file useRequests.ts
 * @description Custom feature hook for managing Work Requests.
 * Unwraps API envelope responses to guaranteed arrays, wraps create/approve/decline
 * mutations, invalidates both work-requests and work-orders caches on state change,
 * and surfaces backend feedback through accessible toasts.
 * Per rules.md §2: strictly typed, zero 'any'.
 */
"use client";

import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  useWorkRequestsControllerFindAll,
  useWorkRequestsControllerCreate,
  useWorkRequestsControllerApprove,
  useWorkRequestsControllerDecline,
  getWorkRequestsControllerFindAllQueryKey,
} from "@/lib/api/generated/work-requests/work-requests";
import { getWorkOrdersControllerFindAllQueryKey } from "@/lib/api/generated/work-orders/work-orders";
import { unwrapArray, unwrapData } from "@/lib/api/unwrap";
import { countFromPage } from "@/lib/api/counts";
import type {
  WorkRequest,
  CreateWorkRequestInput,
  ReviewWorkRequestInput,
} from "../types";

export function useRequests(params?: { page?: number; pageSize?: number }) {
  const queryClient = useQueryClient();
  const requestsListKey = getWorkRequestsControllerFindAllQueryKey();
  const workOrdersListKey = getWorkOrdersControllerFindAllQueryKey();

  // ─── Query: List all requests ─────────────────────────────
  // Callers that pass no params keep the server defaults.
  const page = params?.page ?? 1;
  const pageSize = params?.pageSize ?? 25;
  const query = useWorkRequestsControllerFindAll(
    params ? { page, pageSize } : undefined,
    { query: { placeholderData: (previousData) => previousData } }
  );

  // Defensively unwrap envelope ({ data: [...] } vs raw array)
  const requests = unwrapArray<WorkRequest>(query.data);
  // Exact total from meta.total (FIX-CAP-3); never the length of a capped page.
  const count = countFromPage(query.data, requests.length, page, pageSize);

  // ─── Mutation: Create request ─────────────────────────────
  const createMutation = useWorkRequestsControllerCreate({
    mutation: {
      onSuccess: () => {
        toast.success("Work request submitted successfully");
        queryClient.invalidateQueries({ queryKey: requestsListKey });
      },
      onError: (err: unknown) => {
        const message =
          err instanceof Error ? err.message : "Failed to submit work request";
        toast.error(message);
      },
    },
  });

  async function createRequest(input: CreateWorkRequestInput): Promise<void> {
    const payload = {
      title: input.title.trim(),
      description: input.description?.trim() || undefined,
      locationId: input.locationId || undefined,
      assetId: input.assetId || undefined,
      priority: input.priority || undefined,
    };

    await createMutation.mutateAsync({
      data: payload as Parameters<typeof createMutation.mutateAsync>[0]["data"],
    });
  }

  // ─── Mutation: Approve request (converts to WO) ───────────
  const approveMutation = useWorkRequestsControllerApprove({
    mutation: {
      onSuccess: (data: unknown) => {
        // Check if created workOrderId is returned in the response
        const record = unwrapData<{ id?: string; woNumber?: string } | undefined>(data);
        const woNumber = record?.woNumber;

        toast.success(
          woNumber
            ? `Request approved — Work Order ${woNumber} created`
            : "Request approved and converted to Work Order"
        );
        queryClient.invalidateQueries({ queryKey: requestsListKey });
        queryClient.invalidateQueries({ queryKey: workOrdersListKey });
      },
      onError: (err: unknown) => {
        const message =
          err instanceof Error ? err.message : "Failed to approve work request";
        toast.error(message);
      },
    },
  });

  async function approveRequest(
    id: string,
    notes?: string
  ): Promise<unknown> {
    const reviewData: ReviewWorkRequestInput = {
      reviewNotes: notes?.trim() || undefined,
    };

    return await approveMutation.mutateAsync({
      id,
      data: reviewData,
    });
  }

  // ─── Mutation: Decline request ────────────────────────────
  const declineMutation = useWorkRequestsControllerDecline({
    mutation: {
      onSuccess: () => {
        toast.success("Work request declined");
        queryClient.invalidateQueries({ queryKey: requestsListKey });
      },
      onError: (err: unknown) => {
        const message =
          err instanceof Error ? err.message : "Failed to decline work request";
        toast.error(message);
      },
    },
  });

  async function declineRequest(
    id: string,
    notes?: string
  ): Promise<unknown> {
    const reviewData: ReviewWorkRequestInput = {
      reviewNotes: notes?.trim() || undefined,
    };

    return await declineMutation.mutateAsync({
      id,
      data: reviewData,
    });
  }

  return {
    requests,
    total: count.value,
    totalIsLowerBound: count.kind === "atLeast",
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error as unknown,
    refetch: query.refetch,
    // Mutations
    createRequest,
    isCreating: createMutation.isPending,
    approveRequest,
    isApproving: approveMutation.isPending,
    declineRequest,
    isDeclining: declineMutation.isPending,
  };
}

export default useRequests;

/**
 * @file useMaintenancePlans.ts
 * @description React Query feature hook wrapping preventive-maintenance endpoints.
 * Unwraps API response once via unwrapArray, provides create/update/toggle/delete mutations
 * with automatic query cache invalidation and user feedback toasts.
 * Follows rules.md: strictly typed, zero 'any'.
 */
"use client";

import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  usePreventiveMaintenanceControllerFindAll,
  usePreventiveMaintenanceControllerCreate,
  usePreventiveMaintenanceControllerUpdate,
  usePreventiveMaintenanceControllerToggleActive,
  usePreventiveMaintenanceControllerRemove,
  usePreventiveMaintenanceControllerSkipNext,
  usePreventiveMaintenanceControllerRunNow,
  usePreventiveMaintenanceControllerUpcoming,
  getPreventiveMaintenanceControllerFindAllQueryKey,
} from "@/lib/api/generated/preventive-maintenance/preventive-maintenance";
import type {
  CreatePmDto,
  CreatePmDtoFrequency,
  CreatePmDtoPriority,
  UpdatePmDto,
  UpdatePmDtoFrequency,
  UpdatePmDtoPriority,
} from "@/lib/api/generated/model";
import { unwrapArray } from "@/lib/api/unwrap";
import { countFromPage } from "@/lib/api/counts";
import { formatDate } from "@/lib/utils/formatters";
import type {
  MaintenancePlan,
  CreatePlanInput,
  UpdatePlanInput,
} from "../types";

export function useMaintenancePlans(params?: { siteId?: string; page?: string; pageSize?: string }) {
  const queryClient = useQueryClient();

  const query = usePreventiveMaintenanceControllerFindAll(params ?? {});
  const upcomingQuery = usePreventiveMaintenanceControllerUpcoming();

  const plans = unwrapArray<MaintenancePlan>(query.data);
  // Exact total from meta.total (FIX-CAP-3); never the length of a capped page.
  const planCount = countFromPage(
    query.data,
    plans.length,
    Number(params?.page ?? 1),
    Number(params?.pageSize ?? 25)
  );
  const upcomingPlans = unwrapArray<MaintenancePlan>(upcomingQuery.data);

  const createMutation = usePreventiveMaintenanceControllerCreate();
  const updateMutation = usePreventiveMaintenanceControllerUpdate();
  const toggleMutation = usePreventiveMaintenanceControllerToggleActive();
  const removeMutation = usePreventiveMaintenanceControllerRemove();
  const skipNextMutation = usePreventiveMaintenanceControllerSkipNext({
    mutation: {
      onSuccess: async () => {
        await queryClient.invalidateQueries({
          queryKey: getPreventiveMaintenanceControllerFindAllQueryKey(),
        });
        toast.success("Next run skipped");
      },
      onError: (err: unknown) => {
        const msg = err instanceof Error ? err.message : "Failed to skip next run";
        toast.error(msg);
      },
    },
  });
  const runNowMutation = usePreventiveMaintenanceControllerRunNow({
    mutation: {
      onSuccess: async () => {
        await queryClient.invalidateQueries({
          queryKey: getPreventiveMaintenanceControllerFindAllQueryKey(),
        });
        toast.success("Work order generated from plan");
      },
      onError: (err: unknown) => {
        const msg = err instanceof Error ? err.message : "Failed to run now";
        toast.error(msg);
      },
    },
  });

  const createPlan = async (input: CreatePlanInput) => {
    try {
      const payload: CreatePmDto = {
        title: input.title.trim(),
        description: input.description?.trim() || undefined,
        assetId: input.assetId || undefined,
        assignedToUserId: input.assignedToUserId || undefined,
        priority: (input.priority || "medium") as unknown as CreatePmDtoPriority,
        schedule: input.schedule,
        dueInHours: input.dueInHours,
        skipIfOpen: input.skipIfOpen,
        frequency: input.schedule ? undefined : (input.frequency as CreatePmDtoFrequency),
        intervalDays:
          !input.schedule && input.frequency === "custom" && input.intervalDays
            ? Number(input.intervalDays)
            : undefined,
      };

      const result = await createMutation.mutateAsync({ data: payload });
      await queryClient.invalidateQueries({
        queryKey: getPreventiveMaintenanceControllerFindAllQueryKey(),
      });
      toast.success("Maintenance plan created");
      return result;
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Failed to create maintenance plan";
      toast.error(message);
      throw err;
    }
  };

  const updatePlan = async (id: string, input: UpdatePlanInput) => {
    try {
      const payload: UpdatePmDto = {
        title: input.title !== undefined ? input.title.trim() : undefined,
        description:
          input.description !== undefined
            ? input.description.trim() || undefined
            : undefined,
        assetId:
          input.assetId !== undefined
            ? (input.assetId as unknown as string)
            : undefined,
        assignedToUserId:
          input.assignedToUserId !== undefined
            ? (input.assignedToUserId as unknown as string)
            : undefined,
        priority: input.priority
          ? (input.priority as unknown as UpdatePmDtoPriority)
          : undefined,
        schedule: input.schedule,
        dueInHours: input.dueInHours !== undefined ? input.dueInHours : undefined,
        skipIfOpen:
          input.skipIfOpen !== undefined ? input.skipIfOpen : undefined,
        frequency: input.frequency
          ? (input.frequency as UpdatePmDtoFrequency)
          : undefined,
        intervalDays:
          input.intervalDays !== undefined
            ? input.intervalDays !== null
              ? Number(input.intervalDays)
              : undefined
            : undefined,
      };

      const result = await updateMutation.mutateAsync({ id, data: payload });
      await queryClient.invalidateQueries({
        queryKey: getPreventiveMaintenanceControllerFindAllQueryKey(),
      });
      toast.success("Maintenance plan updated");
      return result;
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Failed to update maintenance plan";
      toast.error(message);
      throw err;
    }
  };

  const togglePlan = async (id: string, currentPlan?: MaintenancePlan) => {
    try {
      const res = await toggleMutation.mutateAsync({ id });
      await queryClient.invalidateQueries({
        queryKey: getPreventiveMaintenanceControllerFindAllQueryKey(),
      });

      // Extract updated entity from envelope or inspect new status
      const updatedEntity = (res as unknown as { data?: MaintenancePlan })?.data;
      const isNowActive =
        updatedEntity?.isActive !== undefined
          ? updatedEntity.isActive
          : currentPlan
          ? !currentPlan.isActive
          : true;

      if (isNowActive) {
        const nextDate = updatedEntity?.nextRunAt
          ? formatDate(updatedEntity.nextRunAt)
          : currentPlan?.nextRunAt
          ? formatDate(currentPlan.nextRunAt)
          : "";
        toast.success(
          nextDate
            ? `Plan turned on. Next run: ${nextDate}`
            : "Plan turned on."
        );
      } else {
        toast.info("Plan turned off.");
      }
      return res;
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Failed to toggle maintenance plan";
      toast.error(message);
      throw err;
    }
  };

  const deletePlan = async (id: string) => {
    try {
      await removeMutation.mutateAsync({ id });
      await queryClient.invalidateQueries({
        queryKey: getPreventiveMaintenanceControllerFindAllQueryKey(),
      });
      toast.success("Maintenance plan deleted");
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Failed to delete maintenance plan";
      toast.error(message);
      throw err;
    }
  };

  return {
    plans,
    total: planCount.value,
    totalIsLowerBound: planCount.kind === "atLeast",
    upcomingPlans,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
    createPlan,
    updatePlan,
    togglePlan,
    deletePlan,
    skipNext: (id: string) => skipNextMutation.mutate({ id }),
    isSkipping: skipNextMutation.isPending,
    runNow: (id: string) => runNowMutation.mutate({ id }),
    isRunningNow: runNowMutation.isPending,
    isCreating: createMutation.isPending,
    isUpdating: updateMutation.isPending,
    isToggling: toggleMutation.isPending,
    isDeleting: removeMutation.isPending,
  };
}

export default useMaintenancePlans;

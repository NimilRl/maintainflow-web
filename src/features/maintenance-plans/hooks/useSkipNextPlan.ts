/**
 * @file useSkipNextPlan.ts
 * @description Hook providing the "Skip next run" action for a Planned Maintenance plan.
 * Calls POST /api/v1/preventive-maintenance/:id/skip-next.
 * Advances nextRunAt to following occurrence without generating a work order or changing runsCount.
 * Handles cache invalidation for plans list, upcoming agenda, and plan detail queries.
 * Follows rules.md: strictly typed, zero 'any'.
 */
"use client";

import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  usePreventiveMaintenanceControllerSkipNext,
  getPreventiveMaintenanceControllerFindAllQueryKey,
  getPreventiveMaintenanceControllerFindOneQueryKey,
} from "@/lib/api/generated/preventive-maintenance/preventive-maintenance";
import { unwrapData } from "@/lib/api/unwrap";
import type { MaintenancePlan } from "../types";
import { formatInZoneWithAbbr } from "../tzHelpers";
import { ApiError } from "@/lib/api/client";
import { PM_ERROR_COPY, classifyPmConflict } from "../pmErrorCodes";

export function useSkipNextPlan() {
  const queryClient = useQueryClient();
  // Every error path below toasts; suppress the global handler to avoid duplicates.
  const mutation = usePreventiveMaintenanceControllerSkipNext({
    mutation: { meta: { handledStatuses: "all" } },
  });

  const skipNext = async (plan: MaintenancePlan) => {
    try {
      const res = await mutation.mutateAsync({ id: plan.id });
      const updated = unwrapData<MaintenancePlan>(res);

      // Invalidate list, detail, and upcoming queries
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: getPreventiveMaintenanceControllerFindAllQueryKey(),
        }),
        queryClient.invalidateQueries({
          queryKey: getPreventiveMaintenanceControllerFindOneQueryKey(plan.id),
        }),
        queryClient.invalidateQueries({
          predicate: (query) => {
            const key = query.queryKey;
            return (
              Array.isArray(key) &&
              typeof key[0] === "string" &&
              key[0].startsWith("/api/v1/preventive-maintenance/upcoming")
            );
          },
        }),
      ]);

      if (updated?.nextRunAt) {
        const nextFormatted = formatInZoneWithAbbr(
          updated.nextRunAt,
          plan.schedule?.timezone
        );
        toast.success(`Skipped. Next run: ${nextFormatted}`);
      } else {
        toast.success("No more runs: the schedule has ended");
      }

      return updated;
    } catch (err: unknown) {
      if (err instanceof ApiError && err.status === 409) {
        const kind = classifyPmConflict(err);
        if (kind === "no_next_run") {
          toast.info(PM_ERROR_COPY.noNextRun);
          throw err;
        }
        if (kind === "paused") {
          toast.error(PM_ERROR_COPY.paused);
          throw err;
        }
      }
      const message =
        err instanceof Error
          ? err.message
          : "Failed to skip the next scheduled run";
      toast.error(message);
      throw err;
    }
  };

  return {
    skipNext,
    isSkipping: mutation.isPending,
  };
}

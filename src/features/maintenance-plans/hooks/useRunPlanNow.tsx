/**
 * @file useRunPlanNow.ts
 * @description Hook providing the "Run now" action for a Planned Maintenance plan.
 * Calls POST /api/v1/preventive-maintenance/:id/run-now.
 * Generates an immediate Work Order without advancing nextRunAt or incrementing runsCount.
 * Handles query invalidation for plans list, plan detail, upcoming agenda, and work orders list.
 * Follows rules.md: strictly typed, zero 'any', under 200 lines.
 */
"use client";

import React from "react";
import Link from "next/link";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  usePreventiveMaintenanceControllerRunNow,
  getPreventiveMaintenanceControllerFindAllQueryKey,
  getPreventiveMaintenanceControllerFindOneQueryKey,
} from "@/lib/api/generated/preventive-maintenance/preventive-maintenance";
import { unwrapData } from "@/lib/api/unwrap";
import { ApiError } from "@/lib/api/client";
import type { RunNowResponseDto } from "@/lib/api/generated/model";
import type { MaintenancePlan, MaintenancePlanDetail } from "../types";

export interface RunPlanNowResult {
  workOrderId?: string;
  woNumber?: string;
  blocked?: boolean;
}

export function useRunPlanNow() {
  const queryClient = useQueryClient();
  const mutation = usePreventiveMaintenanceControllerRunNow();

  const runNow = async (
    plan: MaintenancePlan | MaintenancePlanDetail
  ): Promise<RunPlanNowResult> => {
    try {
      const res = await mutation.mutateAsync({ id: plan.id });
      const data = unwrapData<RunNowResponseDto>(res);

      // Invalidate plans list, plan detail, upcoming agenda, and work orders list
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
        queryClient.invalidateQueries({
          predicate: (query) => {
            const key = query.queryKey;
            return (
              Array.isArray(key) &&
              typeof key[0] === "string" &&
              key[0].startsWith("/api/v1/work-orders")
            );
          },
        }),
      ]);

      if (data?.woNumber) {
        toast.success(
          <span>
            Work order{" "}
            {data.workOrderId ? (
              <Link
                href={`/work-orders/${data.workOrderId}`}
                className="font-mono font-medium underline hover:text-primary"
              >
                {data.woNumber}
              </Link>
            ) : (
              <span className="font-mono">{data.woNumber}</span>
            )}{" "}
            created
          </span>
        );
      } else {
        toast.success("Work order created");
      }

      return {
        workOrderId: data?.workOrderId,
        woNumber: data?.woNumber,
      };
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        // 403: Forbidden
        if (err.status === 403) {
          toast.error("You do not have permission to run plans");
          throw err;
        }

        // 404: Plan not found
        if (err.status === 404) {
          toast.error("This plan no longer exists");
          queryClient.invalidateQueries({
            queryKey: getPreventiveMaintenanceControllerFindAllQueryKey(),
          });
          throw err;
        }

        // 409: Conflict (skipIfOpen blocked, was just run, or plan inactive)
        if (err.status === 409) {
          const msg = String(err.message || "");
          if (msg.includes("unfinished work order") || msg.includes("skipIfOpen")) {
            const lastWo = "lastWorkOrder" in plan ? plan.lastWorkOrder : undefined;
            if (lastWo?.id && lastWo?.woNumber) {
              toast.info(
                <span>
                  Not created: this plan already has an open work order (
                  <Link
                    href={`/work-orders/${lastWo.id}`}
                    className="font-mono underline hover:text-primary"
                  >
                    {lastWo.woNumber}
                  </Link>
                  )
                </span>
              );
            } else {
              toast.info("Not created: this plan already has an open work order");
            }
            return { blocked: true };
          }

          if (msg.includes("just run")) {
            toast.warning("This plan was just run. Please wait before running it again.");
            return { blocked: true };
          }

          if (msg.includes("inactive")) {
            toast.error("Plan is paused");
            return { blocked: true };
          }
        }
      }

      // Re-throw generic or 500 error so caller dialog can display Retry
      throw err;
    }
  };

  return {
    runNow,
    isRunning: mutation.isPending,
  };
}

export default useRunPlanNow;

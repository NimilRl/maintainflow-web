/**
 * @file useMaintenancePlanDetail.ts
 * @description Hook fetching full maintenance plan details including lastWorkOrder.
 * Unwraps API response once via unwrapData.
 * Follows rules.md: strictly typed, zero 'any'.
 */
"use client";

import { useMemo } from "react";
import {
  usePreventiveMaintenanceControllerFindOne,
  getPreventiveMaintenanceControllerFindOneQueryKey,
} from "@/lib/api/generated/preventive-maintenance/preventive-maintenance";
import { unwrapData } from "@/lib/api/unwrap";
import type { MaintenancePlanDetail } from "../types";

export function useMaintenancePlanDetail(id?: string | null) {
  const query = usePreventiveMaintenanceControllerFindOne(id || "", {
    query: {
      enabled: Boolean(id),
      staleTime: 10_000,
    },
  });

  const plan = useMemo<MaintenancePlanDetail | null>(() => {
    if (!id || !query.data) return null;
    return unwrapData<MaintenancePlanDetail>(query.data, null as unknown as MaintenancePlanDetail);
  }, [id, query.data]);

  return {
    plan,
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
    queryKey: id ? getPreventiveMaintenanceControllerFindOneQueryKey(id) : undefined,
  };
}

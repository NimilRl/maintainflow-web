/**
 * @file useUpcomingAgenda.ts
 * @description Hook fetching upcoming planned maintenance occurrences for agenda view.
 * Unwraps API response once via unwrapArray and provides typed query state.
 * Range over 90 days is rejected by backend (HTTP 400).
 * Follows rules.md: strictly typed, zero 'any'.
 */
"use client";

import { useMemo } from "react";
import {
  usePreventiveMaintenanceControllerUpcoming,
  getPreventiveMaintenanceControllerUpcomingQueryKey,
} from "@/lib/api/generated/preventive-maintenance/preventive-maintenance";
import type { UpcomingItemDto } from "@/lib/api/generated/model";
import { unwrapArray } from "@/lib/api/unwrap";
import type { UpcomingItem } from "../types";

export interface UseUpcomingAgendaParams {
  from: string; // ISO 8601 start timestamp
  to: string; // ISO 8601 end timestamp
  enabled?: boolean;
}

export function useUpcomingAgenda({
  from,
  to,
  enabled = true,
}: UseUpcomingAgendaParams) {
  const query = usePreventiveMaintenanceControllerUpcoming(
    { from, to },
    {
      query: {
        enabled: Boolean(from && to && enabled),
        placeholderData: (previousData) => previousData,
        retry: 0,
      },
    }
  );

  const upcomingItems = useMemo<UpcomingItem[]>(() => {
    const raw = unwrapArray<UpcomingItemDto>(query.data);
    return raw.map((item) => ({
      planId: item.planId,
      title: item.title,
      assetId: item.assetId ?? null,
      assetName: item.assetName ?? null,
      assignee: item.assignee
        ? {
            id: item.assignee.id,
            firstName: item.assignee.firstName,
            lastName: item.assignee.lastName,
          }
        : null,
      priority: item.priority || "medium",
      at: item.at,
    }));
  }, [query.data]);

  return {
    upcomingItems,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
    queryKey: getPreventiveMaintenanceControllerUpcomingQueryKey({ from, to }),
  };
}

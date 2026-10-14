/**
 * @file useUpcomingRuns.ts
 * @description "Planned runs in the next 7 days" for the Today page.
 * GET /preventive-maintenance/upcoming?from=<now>&to=<now + 7 days>; the count is the
 * length of the returned array (100 or more shows "100+"), the list is its first rows.
 * The window is rounded to the minute so the query key stays stable between ticks.
 */
"use client";

import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { preventiveMaintenanceControllerUpcoming } from "@/lib/api/generated/preventive-maintenance/preventive-maintenance";
import type { UpcomingItemDto } from "@/lib/api/generated/model";
import { unwrapArray } from "@/lib/api/unwrap";
import { todayKey, todayQueryOptions } from "../todayQuery";
import { arrayCount } from "../todayRules";
import type { TodayUpcomingRun } from "../types";

const WEEK_MS = 7 * 86_400_000;

async function fetchUpcoming(from: string, to: string) {
  const response = await preventiveMaintenanceControllerUpcoming({ from, to });
  const runs: TodayUpcomingRun[] = unwrapArray<UpcomingItemDto>(response)
    .map((item) => ({ planId: item.planId, title: item.title, at: item.at }))
    .sort((a, b) => new Date(a.at).getTime() - new Date(b.at).getTime());
  return { runs, count: arrayCount(runs.length) };
}

export function useUpcomingRuns(siteId: string | null, role: string, now: Date, enabled = true) {
  const { from, to } = useMemo(() => {
    const start = Math.floor(now.getTime() / 60_000) * 60_000;
    return {
      from: new Date(start).toISOString(),
      to: new Date(start + WEEK_MS).toISOString(),
    };
  }, [now]);

  const query = useQuery({
    queryKey: todayKey("upcoming-7d", siteId, role, from),
    queryFn: () => fetchUpcoming(from, to),
    enabled,
    ...todayQueryOptions,
  });

  return {
    runs: query.data?.runs ?? [],
    count: query.data?.count,
    isLoading: query.isLoading,
    isError: query.isError && query.data === undefined,
    isFetching: query.isFetching,
    refetch: query.refetch,
  };
}

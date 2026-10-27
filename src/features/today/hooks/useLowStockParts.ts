/**
 * @file useLowStockParts.ts
 * @description "Low stock parts" for the Today page.
 * Exact count: GET /inventory/parts?lowStockOnly=true&pageSize=1 and read meta.total.
 * If the server sends no meta.total, fall back to one full page (100 or more rows shows "100+").
 */
"use client";

import { useQuery } from "@tanstack/react-query";
import { inventoryControllerFindAllParts } from "@/lib/api/generated/inventory/inventory";
import { unwrapArray } from "@/lib/api/unwrap";
import { readMetaTotal } from "@/lib/api/counts";
import { todayKey, todayQueryOptions } from "../todayQuery";
import { countFromResponse } from "../todayRules";
import { TODAY_CAP } from "../types";

async function fetchLowStockCount() {
  const probe = await inventoryControllerFindAllParts({ lowStockOnly: "true", page: "1", pageSize: "1" });
  const total = readMetaTotal(probe);
  if (total !== null) return countFromResponse(probe, 0);

  const response = await inventoryControllerFindAllParts({ lowStockOnly: "true", pageSize: String(TODAY_CAP) });
  return countFromResponse(response, unwrapArray<{ id: string }>(response).length);
}

export function useLowStockParts(siteId: string | null, role: string, enabled = true) {
  const query = useQuery({
    queryKey: todayKey("parts-low-stock", siteId, role),
    queryFn: fetchLowStockCount,
    enabled,
    ...todayQueryOptions,
  });

  return {
    count: query.data,
    isLoading: query.isLoading,
    isError: query.isError && query.data === undefined,
    isFetching: query.isFetching,
    refetch: query.refetch,
  };
}

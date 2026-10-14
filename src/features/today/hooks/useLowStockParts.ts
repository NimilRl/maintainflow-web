/**
 * @file useLowStockParts.ts
 * @description "Low stock parts" for the Today page.
 * GET /inventory/parts?lowStockOnly=true returns a bare array (no total);
 * the count is the array length, and 100 or more rows shows "100+".
 */
"use client";

import { useQuery } from "@tanstack/react-query";
import { inventoryControllerFindAllParts } from "@/lib/api/generated/inventory/inventory";
import { unwrapArray } from "@/lib/api/unwrap";
import { todayKey, todayQueryOptions } from "../todayQuery";
import { arrayCount } from "../todayRules";

async function fetchLowStockCount() {
  const response = await inventoryControllerFindAllParts({ lowStockOnly: "true" });
  return arrayCount(unwrapArray<{ id: string }>(response).length);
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

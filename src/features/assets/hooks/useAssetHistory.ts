/**
 * @file useAssetHistory.ts
 * @description Hook fetching asset status + activity history from the real backend endpoint
 * GET /api/v1/assets/{id}/history.
 *
 * VERIFIED response shape (2026-09-30 probe):
 *   { data: { workOrders: [...], downtimeLogs: [...], auditLogs: [...] }, request_id }
 *   - downtimeLogs: one entry per status transition, includes statusFrom/statusTo/reason/startedAt/endedAt
 *   - auditLogs: audit entries for STATUS_CHANGE actions, includes user { firstName, lastName }
 *   - workOrders: WOs linked to this asset (not paginated)
 *
 * Response is NOT paginated (no meta). Returns all history entries.
 * Unwraps envelope once in queryFn per rules.md §2.
 */
"use client";

import {
  useAssetsControllerGetHistory,
  getAssetsControllerGetHistoryQueryKey,
} from "@/lib/api/generated/assets/assets";
import { unwrapData } from "@/lib/api/unwrap";
import type { AssetHistory } from "../types";

const EMPTY_HISTORY: AssetHistory = {
  workOrders: [],
  downtimeLogs: [],
  auditLogs: [],
};

export function useAssetHistory(assetId: string | null | undefined) {
  const enabled = Boolean(assetId);

  const query = useAssetsControllerGetHistory(assetId ?? "", {
    query: {
      enabled,
      // Unwrap the { data: { workOrders, downtimeLogs, auditLogs } } envelope
      select: (raw) => {
        const envelope = unwrapData<AssetHistory>(raw, EMPTY_HISTORY);
        return {
          workOrders: envelope.workOrders ?? [],
          // Newest-first for display
          downtimeLogs: [...(envelope.downtimeLogs ?? [])].sort(
            (a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime()
          ),
          auditLogs: [...(envelope.auditLogs ?? [])].sort(
            (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
          ),
        };
      },
    },
  });

  return {
    history: query.data ?? EMPTY_HISTORY,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
    queryKey: assetId ? getAssetsControllerGetHistoryQueryKey(assetId) : [],
  };
}

export default useAssetHistory;

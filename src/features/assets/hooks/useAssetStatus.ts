/**
 * @file useAssetStatus.ts
 * @description Hook for changing an asset's operational status via the real backend action
 * endpoint POST /api/v1/assets/{id}/status.
 *
 * VERIFIED endpoint contract (2026-09-30 probe):
 *   POST /assets/{id}/status
 *   DTO: { status: "online"|"offline_planned"|"offline_unplanned"|"decommissioned", reason: string (required), linkedWorkOrderId?: string }
 *   Returns 201 with updated Asset wrapped in { data, request_id }
 *   reason field is REQUIRED by the backend (validation error if omitted)
 *
 * After a successful mutation, invalidates:
 *   - asset list query (updates status in table)
 *   - asset detail query (updates status in detail view)
 *   - asset history query (appends new downtime/audit log)
 */
"use client";

import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  useAssetsControllerChangeStatus,
  getAssetsControllerFindAllQueryKey,
  getAssetsControllerFindOneQueryKey,
  getAssetsControllerGetHistoryQueryKey,
} from "@/lib/api/generated/assets/assets";
import { unwrapData } from "@/lib/api/unwrap";
import type { Asset, AssetStatus, AssetStatusChangeInput } from "../types";

export function useAssetStatus(assetId: string) {
  const queryClient = useQueryClient();
  const mutation = useAssetsControllerChangeStatus();

  const changeStatus = async (input: AssetStatusChangeInput): Promise<Asset> => {
    const result = await mutation.mutateAsync({
      id: assetId,
      data: {
        // Cast required — generated type is wide { [key: string]: unknown }
        // because OpenAPI spec marks costType as "object". Live API enforces the enum.
        status: input.status as unknown as { [key: string]: unknown },
        reason: input.reason,
        linkedWorkOrderId: input.linkedWorkOrderId,
      },
    });

    // Invalidate all three caches so UI refreshes everywhere
    await Promise.all([
      queryClient.invalidateQueries({
        queryKey: getAssetsControllerFindAllQueryKey(),
      }),
      queryClient.invalidateQueries({
        queryKey: getAssetsControllerFindOneQueryKey(assetId),
      }),
      queryClient.invalidateQueries({
        queryKey: getAssetsControllerGetHistoryQueryKey(assetId),
      }),
    ]);

    const updatedAsset = unwrapData<Asset>(result);
    const statusLabels: Record<AssetStatus, string> = {
      online: "Online",
      offline_planned: "Offline (Planned)",
      offline_unplanned: "Offline (Unplanned)",
      decommissioned: "Decommissioned",
    };
    toast.success(`Asset status changed to ${statusLabels[input.status]}`);
    return updatedAsset;
  };

  return {
    changeStatus,
    isPending: mutation.isPending,
    isError: mutation.isError,
    error: mutation.error,
    reset: mutation.reset,
  };
}

export default useAssetStatus;

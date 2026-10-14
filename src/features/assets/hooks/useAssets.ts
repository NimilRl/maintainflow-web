/**
 * @file useAssets.ts
 * @description Feature hook wrapping generated assets API endpoints.
 * Provides typed asset list query, create mutation, and update mutation
 * with automatic query cache invalidation and user feedback toasts.
 * Follows rules.md: strictly typed, zero 'any'.
 */
"use client";

import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  useAssetsControllerFindAll,
  useAssetsControllerCreate,
  useAssetsControllerUpdate,
  getAssetsControllerFindAllQueryKey,
} from "@/lib/api/generated/assets/assets";
import type {
  CreateAssetDto,
  UpdateAssetDto,
} from "@/lib/api/generated/model";
import type { AssetCriticality as GeneratedAssetCriticality } from "@/lib/api/generated/model";
import { unwrapPaginated } from "@/lib/api/unwrap";
import type { Asset, AssetCriticality } from "../types";

export interface CreateAssetInput {
  name: string;
  assetTag: string;
  category?: string;
  locationId?: string;
  parentAssetId?: string | null;
  criticality?: AssetCriticality;
  model?: string;
  serialNumber?: string;
  manufacturer?: string;
  purchaseDate?: string;
  purchaseCost?: number;
}

export interface UpdateAssetInput {
  name?: string;
  assetTag?: string;
  category?: string;
  locationId?: string;
  parentAssetId?: string | null;
  criticality?: AssetCriticality;
  model?: string;
  serialNumber?: string;
  manufacturer?: string;
  purchaseDate?: string;
  purchaseCost?: number;
}

export function useAssets() {
  const queryClient = useQueryClient();

  const query = useAssetsControllerFindAll();

  const createMutation = useAssetsControllerCreate();
  const updateMutation = useAssetsControllerUpdate();

  // Normalize response using centralized unwrapPaginated helper
  const { data: assets, meta } = unwrapPaginated<Asset>(query.data);

  const createAsset = async (input: CreateAssetInput) => {
    try {
      const payload: CreateAssetDto = {
        name: input.name,
        assetTag: input.assetTag,
        category: input.category || undefined,
        locationId: input.locationId || undefined,
        parentAssetId: input.parentAssetId || undefined,
        criticality: input.criticality as GeneratedAssetCriticality,
        model: input.model || undefined,
        serialNumber: input.serialNumber || undefined,
        manufacturer: input.manufacturer || undefined,
        purchaseDate: input.purchaseDate || undefined,
        purchaseCost: input.purchaseCost,
      };

      const result = await createMutation.mutateAsync({ data: payload });
      await queryClient.invalidateQueries({
        queryKey: getAssetsControllerFindAllQueryKey(),
      });
      toast.success("Asset created successfully");
      return result;
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Failed to create asset";
      toast.error(message);
      throw err;
    }
  };

  const updateAsset = async (id: string, input: UpdateAssetInput) => {
    try {
      const payload: UpdateAssetDto = {
        ...input,
        parentAssetId: input.parentAssetId || undefined,
        criticality: input.criticality as GeneratedAssetCriticality,
      };

      const result = await updateMutation.mutateAsync({ id, data: payload });
      await queryClient.invalidateQueries({
        queryKey: getAssetsControllerFindAllQueryKey(),
      });
      toast.success("Asset updated successfully");
      return result;
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Failed to update asset";
      toast.error(message);
      throw err;
    }
  };

  return {
    assets,
    meta,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
    createAsset,
    isCreating: createMutation.isPending,
    updateAsset,
    isUpdating: updateMutation.isPending,
  };
}

export default useAssets;

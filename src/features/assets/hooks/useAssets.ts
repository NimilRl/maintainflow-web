"use client";

import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  useAssetsControllerFindAll,
  useAssetsControllerCreate,
  useAssetsControllerUpdate,
  useAssetsControllerRemove,
  useAssetsControllerImportAssets,
  useAssetsControllerGetHierarchy,
  useAssetsControllerLookupByQr,
  useAssetsControllerLogDowntime,
  useAssetsControllerEndDowntime,
  getAssetsControllerFindAllQueryKey,
} from "@/lib/api/generated/assets/assets";
import type {
  CreateAssetDto,
  UpdateAssetDto,
  ImportAssetsDto,
  CreateAssetDowntimeDto,
  UpdateAssetDowntimeDto,
  AssetsControllerGetHierarchyParams,
  AssetsControllerLookupByQrParams,
} from "@/lib/api/generated/model";
import type {
  AssetCriticality as GeneratedAssetCriticality,
  AssetStatus,
} from "@/lib/api/generated/model";
import { unwrapData, unwrapPaginated } from "@/lib/api/unwrap";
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

export function useAssets(params?: {
  search?: string;
  status?: AssetStatus;
  criticality?: GeneratedAssetCriticality;
  page?: number;
  pageSize?: number;
}) {
  const queryClient = useQueryClient();

  const query = useAssetsControllerFindAll(params ?? {});


  const createMutation = useAssetsControllerCreate();
  const updateMutation = useAssetsControllerUpdate();
  const importMutation = useAssetsControllerImportAssets();
  const deleteMutation = useAssetsControllerRemove();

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

  const importAssets = async (dto: ImportAssetsDto) => {
    try {
      const result = await importMutation.mutateAsync({ data: dto });
      if (!dto.dryRun) {
        await queryClient.invalidateQueries({
          queryKey: getAssetsControllerFindAllQueryKey(),
        });
        toast.success("Assets imported successfully");
      }
      return result;
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Failed to import assets";
      toast.error(message);
      throw err;
    }
  };

  const deleteAsset = async (id: string) => {
    try {
      await deleteMutation.mutateAsync({ id });
      await queryClient.invalidateQueries({
        queryKey: getAssetsControllerFindAllQueryKey(),
      });
      toast.success("Asset deleted successfully");
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Failed to delete asset";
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
    importAssets,
    isImporting: importMutation.isPending,
    deleteAsset,
    isDeleting: deleteMutation.isPending,
  };
}

export function useAssetHierarchy(params?: AssetsControllerGetHierarchyParams) {
  const query = useAssetsControllerGetHierarchy(params);
  return {
    hierarchy: unwrapData(query.data),
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
  };
}

export function useAssetQrLookup(params: AssetsControllerLookupByQrParams) {
  const query = useAssetsControllerLookupByQr(params);
  return {
    asset: unwrapData(query.data),
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
  };
}

export function useAssetDowntime(assetId: string) {
  const queryClient = useQueryClient();

  const logMutation = useAssetsControllerLogDowntime();
  const endMutation = useAssetsControllerEndDowntime();

  const logDowntime = async (dto: CreateAssetDowntimeDto) => {
    try {
      const result = await logMutation.mutateAsync({ id: assetId, data: dto });
      await queryClient.invalidateQueries({
        queryKey: getAssetsControllerFindAllQueryKey(),
      });
      toast.success("Downtime logged");
      return result;
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Failed to log downtime";
      toast.error(message);
      throw err;
    }
  };

  const endDowntime = async (downtimeId: string, dto: UpdateAssetDowntimeDto) => {
    try {
      const result = await endMutation.mutateAsync({
        id: assetId,
        downtimeId,
        data: dto,
      });
      await queryClient.invalidateQueries({
        queryKey: getAssetsControllerFindAllQueryKey(),
      });
      toast.success("Downtime ended");
      return result;
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Failed to end downtime";
      toast.error(message);
      throw err;
    }
  };

  return {
    logDowntime,
    isLogging: logMutation.isPending,
    endDowntime,
    isEnding: endMutation.isPending,
  };
}

export default useAssets;

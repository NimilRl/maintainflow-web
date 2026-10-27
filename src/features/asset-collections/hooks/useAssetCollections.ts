"use client";

import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  useAssetCollectionsControllerFindAll,
  useAssetCollectionsControllerCreate,
  useAssetCollectionsControllerUpdate,
  useAssetCollectionsControllerRemove,
  useAssetCollectionsControllerAddItem,
  useAssetCollectionsControllerRemoveItem,
  getAssetCollectionsControllerFindAllQueryKey,
} from "@/lib/api/generated/asset-collections/asset-collections";
import { handleApiError } from "@/lib/api/handleApiError";
import type {
  AssetCollectionsControllerFindAll200Item,
  CreateAssetCollectionDto,
  UpdateAssetCollectionDto,
} from "@/lib/api/generated/model";
import { unwrapArray } from "@/lib/api/unwrap";

// The API answers { data: T[], request_id } (no `status` field): read it with the shared helper.
function extractCollections(raw: unknown): AssetCollectionsControllerFindAll200Item[] {
  return unwrapArray<AssetCollectionsControllerFindAll200Item>(raw);
}

export function useAssetCollections() {
  const queryClient = useQueryClient();
  const queryKey = getAssetCollectionsControllerFindAllQueryKey();

  const listQuery = useAssetCollectionsControllerFindAll();
  const createMutation = useAssetCollectionsControllerCreate();
  const updateMutation = useAssetCollectionsControllerUpdate();
  const removeMutation = useAssetCollectionsControllerRemove();
  const addItemMutation = useAssetCollectionsControllerAddItem();
  const removeItemMutation = useAssetCollectionsControllerRemoveItem();

  const collections = extractCollections(listQuery.data);

  async function createCollection(dto: CreateAssetCollectionDto) {
    try {
      await createMutation.mutateAsync({ data: dto });
      queryClient.invalidateQueries({ queryKey });
      toast.success("Collection created");
    } catch (err) {
      handleApiError(err);
    }
  }

  async function updateCollection(id: string, dto: UpdateAssetCollectionDto) {
    try {
      await updateMutation.mutateAsync({ id, data: dto });
      queryClient.invalidateQueries({ queryKey });
      toast.success("Collection updated");
    } catch (err) {
      handleApiError(err);
    }
  }

  async function deleteCollection(id: string) {
    try {
      await removeMutation.mutateAsync({ id });
      queryClient.invalidateQueries({ queryKey });
      toast.success("Collection deleted");
    } catch (err) {
      handleApiError(err);
    }
  }

  async function addItem(collectionId: string, assetId: string) {
    try {
      await addItemMutation.mutateAsync({ id: collectionId, data: { assetId } });
      queryClient.invalidateQueries({ queryKey });
      toast.success("Asset added to collection");
    } catch (err) {
      handleApiError(err);
    }
  }

  async function removeItem(collectionId: string, assetId: string) {
    try {
      await removeItemMutation.mutateAsync({ id: collectionId, assetId });
      queryClient.invalidateQueries({ queryKey });
      toast.success("Asset removed from collection");
    } catch (err) {
      handleApiError(err);
    }
  }

  return {
    collections,
    isLoading: listQuery.isLoading,
    isError: listQuery.isError,
    error: listQuery.error,
    refetch: listQuery.refetch,
    createCollection,
    isCreating: createMutation.isPending,
    updateCollection,
    isUpdating: updateMutation.isPending,
    deleteCollection,
    isDeleting: removeMutation.isPending,
    addItem,
    isAddingItem: addItemMutation.isPending,
    removeItem,
    isRemovingItem: removeItemMutation.isPending,
  };
}

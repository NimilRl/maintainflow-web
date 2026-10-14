"use client";

import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  useSitesControllerFindAll,
  useSitesControllerFindOne,
  useSitesControllerCreate,
  useSitesControllerUpdate,
  useSitesControllerRegeneratePublicKey,
  getSitesControllerFindAllQueryKey,
  getSitesControllerFindOneQueryKey,
} from "@/lib/api/generated/sites/sites";
import type {
  CreateSiteDto,
  UpdateSiteDto,
  SitesControllerFindAllParams,
} from "@/lib/api/generated/model";
import { normaliseList, unwrapData } from "@/lib/api/unwrap";
import { handleApiError } from "@/lib/api/handleApiError";

export function useSites(params?: SitesControllerFindAllParams) {
  const queryClient = useQueryClient();

  const query = useSitesControllerFindAll(params);
  const createMutation = useSitesControllerCreate();
  const updateMutation = useSitesControllerUpdate();
  const regenerateMutation = useSitesControllerRegeneratePublicKey();

  const siteList = normaliseList(query.data);

  const createSite = async (dto: CreateSiteDto) => {
    try {
      const result = await createMutation.mutateAsync({ data: dto });
      await queryClient.invalidateQueries({
        queryKey: getSitesControllerFindAllQueryKey(),
      });
      toast.success("Site created");
      return result;
    } catch (err: unknown) {
      handleApiError(err);
      throw err;
    }
  };

  const updateSite = async (id: string, dto: UpdateSiteDto) => {
    try {
      const result = await updateMutation.mutateAsync({ id, data: dto });
      await queryClient.invalidateQueries({
        queryKey: getSitesControllerFindAllQueryKey(),
      });
      await queryClient.invalidateQueries({
        queryKey: getSitesControllerFindOneQueryKey(id),
      });
      toast.success("Site updated");
      return result;
    } catch (err: unknown) {
      handleApiError(err);
      throw err;
    }
  };

  const regeneratePublicKey = async (id: string) => {
    try {
      const result = await regenerateMutation.mutateAsync({ id });
      await queryClient.invalidateQueries({
        queryKey: getSitesControllerFindOneQueryKey(id),
      });
      toast.success("Public key regenerated");
      return result;
    } catch (err: unknown) {
      handleApiError(err);
      throw err;
    }
  };

  return {
    sites: siteList.items,
    total: siteList.total,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
    createSite,
    isCreating: createMutation.isPending,
    updateSite,
    isUpdating: updateMutation.isPending,
    regeneratePublicKey,
    isRegenerating: regenerateMutation.isPending,
  };
}

export function useSite(id: string) {
  const query = useSitesControllerFindOne(id);
  return {
    site: unwrapData(query.data),
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
  };
}

export default useSites;

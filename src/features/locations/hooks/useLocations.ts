/**
 * @file useLocations.ts
 * @description Feature hook wrapping generated location endpoints.
 * Automatically injects active siteId from siteStore, handles list queries,
 * create/update mutations, and invalidates query cache with feedback toasts.
 * Follows rules.md: strictly typed, zero 'any'.
 */
"use client";

import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  useLocationsControllerFindAll,
  useLocationsControllerCreate,
  useLocationsControllerUpdate,
  useLocationsControllerRemove,
  getLocationsControllerFindAllQueryKey,
} from "@/lib/api/generated/locations/locations";
import type {
  CreateLocationDto,
  UpdateLocationDto,
} from "@/lib/api/generated/model";
import { useSiteStore } from "@/stores/siteStore";
import { unwrapArray } from "@/lib/api/unwrap";
import { countFromPage } from "@/lib/api/counts";
import type { Location } from "../types";

/** Omit params for the default (unpaged) list used by pickers; pass page/pageSize for server-side paging. */
export function useLocations(params?: { page?: number; pageSize?: number }) {
  const queryClient = useQueryClient();
  const page = params?.page ?? 1;
  const pageSize = params?.pageSize ?? 25;
  const { activeSiteId, sites } = useSiteStore();

  // Resolve active siteId if available
  const siteId = activeSiteId || (sites.length > 0 ? sites[0].id : undefined);

  const pagingParams = params
    ? { page: String(page), pageSize: String(pageSize) }
    : {};
  const query = useLocationsControllerFindAll(
    siteId ? { siteId, ...pagingParams } : params ? pagingParams : undefined,
    {
      query: {
        placeholderData: (previousData) => previousData,
      },
    }
  );

  const createMutation = useLocationsControllerCreate();
  const updateMutation = useLocationsControllerUpdate();
  const deleteMutation = useLocationsControllerRemove();

  // Normalize response using centralized unwrapArray helper
  const locations = unwrapArray<Location>(query.data);
  // Exact total from meta.total (FIX-CAP-3); never the length of a capped page.
  const count = countFromPage(query.data, locations.length, page, pageSize);

  const createLocation = async (
    input: Omit<CreateLocationDto, "siteId"> & { siteId?: string }
  ) => {
    try {
      const resolvedSiteId = input.siteId || siteId;
      if (!resolvedSiteId) {
        throw new Error("Active site is required to create a location");
      }
      const payload: CreateLocationDto = {
        siteId: resolvedSiteId,
        name: input.name,
        parentLocationId: input.parentLocationId || undefined,
        description: input.description || undefined,
        address: input.address || undefined,
      };

      const result = await createMutation.mutateAsync({ data: payload });
      await queryClient.invalidateQueries({
        queryKey: getLocationsControllerFindAllQueryKey(),
      });
      toast.success("Location created successfully");
      return result;
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Failed to create location";
      toast.error(message);
      throw err;
    }
  };

  const updateLocation = async (id: string, input: UpdateLocationDto) => {
    try {
      const result = await updateMutation.mutateAsync({ id, data: input });
      await queryClient.invalidateQueries({
        queryKey: getLocationsControllerFindAllQueryKey(),
      });
      toast.success("Location updated successfully");
      return result;
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Failed to update location";
      toast.error(message);
      throw err;
    }
  };

  const deleteLocation = async (id: string) => {
    try {
      await deleteMutation.mutateAsync({ id });
      await queryClient.invalidateQueries({
        queryKey: getLocationsControllerFindAllQueryKey(),
      });
      toast.success("Location deleted successfully");
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Failed to delete location";
      toast.error(message);
      throw err;
    }
  };

  return {
    locations,
    total: count.value,
    totalIsLowerBound: count.kind === "atLeast",
    siteId,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
    createLocation,
    isCreating: createMutation.isPending,
    updateLocation,
    isUpdating: updateMutation.isPending,
    deleteLocation,
    isDeleting: deleteMutation.isPending,
  };
}

export default useLocations;

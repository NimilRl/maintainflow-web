/**
 * @file useVendors.ts
 * @description Feature hook wrapping generated Vendor API operations.
 * Provides typed list query, create mutation, and update mutation with automatic cache invalidation
 * and feedback toasts. Follows rules.md: strictly typed, zero 'any'.
 */
"use client";

import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  useVendorsControllerFindAll,
  useVendorsControllerCreate,
  useVendorsControllerUpdate,
  getVendorsControllerFindAllQueryKey,
} from "@/lib/api/generated/vendors/vendors";
import type {
  CreateVendorDto,
  UpdateVendorDto,
} from "@/lib/api/generated/model";
import { unwrapArray } from "@/lib/api/unwrap";
import type { Vendor } from "../types";

export function useVendors() {
  const queryClient = useQueryClient();

  const query = useVendorsControllerFindAll({
    query: {
      placeholderData: (previousData) => previousData,
    },
  });

  const createMutation = useVendorsControllerCreate();
  const updateMutation = useVendorsControllerUpdate();

  // Normalize response using centralized unwrapArray helper
  const vendors = unwrapArray<Vendor>(query.data);

  const createVendor = async (input: CreateVendorDto) => {
    try {
      const result = await createMutation.mutateAsync({ data: input });
      await queryClient.invalidateQueries({
        queryKey: getVendorsControllerFindAllQueryKey(),
      });
      toast.success("Vendor created successfully");
      return result;
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Failed to create vendor";
      toast.error(message);
      throw err;
    }
  };

  const updateVendor = async (id: string, input: UpdateVendorDto) => {
    try {
      const result = await updateMutation.mutateAsync({ id, data: input });
      await queryClient.invalidateQueries({
        queryKey: getVendorsControllerFindAllQueryKey(),
      });
      toast.success("Vendor updated successfully");
      return result;
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Failed to update vendor";
      toast.error(message);
      throw err;
    }
  };

  return {
    vendors,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
    createVendor,
    isCreating: createMutation.isPending,
    updateVendor,
    isUpdating: updateMutation.isPending,
  };
}

export default useVendors;

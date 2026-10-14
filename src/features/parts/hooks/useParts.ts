/**
 * @file useParts.ts
 * @description Feature hook wrapping generated Inventory API operations.
 * Provides typed list query with lowStockOnly filter support, create mutation, and update mutation
 * with automatic query invalidation and feedback toasts.
 * Follows rules.md: strictly typed, zero 'any'.
 */
"use client";

import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  useInventoryControllerFindAllParts,
  useInventoryControllerCreatePart,
  useInventoryControllerUpdatePart,
} from "@/lib/api/generated/inventory/inventory";
import type { CreatePartDto, UpdatePartDto } from "@/lib/api/generated/model";
import { unwrapArray } from "@/lib/api/unwrap";
import type { Part, PartFormValues } from "../types";

export interface UsePartsOptions {
  lowStockOnly?: boolean;
}

export function useParts(options: UsePartsOptions = {}) {
  const { lowStockOnly = false } = options;
  const queryClient = useQueryClient();

  const query = useInventoryControllerFindAllParts(
    lowStockOnly ? { lowStockOnly: "true" } : undefined,
    {
      query: {
        placeholderData: (previousData) => previousData,
      },
    }
  );

  const createMutation = useInventoryControllerCreatePart();
  const updateMutation = useInventoryControllerUpdatePart();

  // Normalize response using centralized unwrapArray helper
  const parts = unwrapArray<Part>(query.data);

  const createPart = async (values: PartFormValues) => {
    try {
      const payload: CreatePartDto = {
        name: values.name.trim(),
        sku: values.sku?.trim() || undefined,
        description: values.description?.trim() || undefined,
        unitOfMeasure: values.unitOfMeasure?.trim() || "pcs",
        costPerUnit: Number(values.costPerUnit) || 0,
        quantityOnHand: Number(values.quantityOnHand) || 0,
        minimumQuantity: Number(values.minimumQuantity) || 0,
        categoryId: values.categoryId || undefined,
        locationIds: values.locationId ? [values.locationId] : undefined,
        vendorIds: values.vendorId ? [values.vendorId] : undefined,
      };

      const result = await createMutation.mutateAsync({ data: payload });
      await queryClient.invalidateQueries({
        queryKey: [`/api/v1/inventory/parts`],
      });
      toast.success("Part created successfully");
      return result;
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Failed to create part";
      toast.error(message);
      throw err;
    }
  };

  const updatePart = async (id: string, values: PartFormValues) => {
    try {
      const payload: UpdatePartDto = {
        name: values.name.trim(),
        sku: values.sku?.trim() || undefined,
        description: values.description?.trim() || undefined,
        unitOfMeasure: values.unitOfMeasure?.trim() || "pcs",
        costPerUnit: Number(values.costPerUnit) || 0,
        quantityOnHand: Number(values.quantityOnHand) || 0,
        minimumQuantity: Number(values.minimumQuantity) || 0,
        categoryId: values.categoryId || undefined,
        locationIds: values.locationId ? [values.locationId] : undefined,
        vendorIds: values.vendorId ? [values.vendorId] : undefined,
      };

      const result = await updateMutation.mutateAsync({ id, data: payload });
      await queryClient.invalidateQueries({
        queryKey: [`/api/v1/inventory/parts`],
      });
      toast.success("Part updated successfully");
      return result;
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Failed to update part";
      toast.error(message);
      throw err;
    }
  };

  return {
    parts,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
    createPart,
    isCreating: createMutation.isPending,
    updatePart,
    isUpdating: updateMutation.isPending,
  };
}

export default useParts;

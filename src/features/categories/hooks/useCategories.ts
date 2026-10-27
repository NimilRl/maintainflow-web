/**
 * @file useCategories.ts
 * @description Feature hook wrapping generated Category API operations.
 * Provides typed list query, create mutation, and update mutation with automatic cache invalidation
 * and feedback toasts. Follows rules.md: strictly typed, zero 'any'.
 */
"use client";

import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  useCategoriesControllerFindAll,
  useCategoriesControllerCreate,
  useCategoriesControllerUpdate,
  useCategoriesControllerRemove,
  getCategoriesControllerFindAllQueryKey,
} from "@/lib/api/generated/categories/categories";
import type {
  CreateCategoryDto,
  UpdateCategoryDto,
} from "@/lib/api/generated/model";
import { unwrapArray } from "@/lib/api/unwrap";
import type { Category } from "../types";

export function useCategories() {
  const queryClient = useQueryClient();

  const query = useCategoriesControllerFindAll();

  const createMutation = useCategoriesControllerCreate();
  const updateMutation = useCategoriesControllerUpdate();
  const deleteMutation = useCategoriesControllerRemove();

  // Normalize response using centralized unwrapArray helper
  const categories = unwrapArray<Category>(query.data);

  const createCategory = async (input: CreateCategoryDto) => {
    try {
      const result = await createMutation.mutateAsync({ data: input });
      await queryClient.invalidateQueries({
        queryKey: getCategoriesControllerFindAllQueryKey(),
      });
      toast.success("Category created successfully");
      return result;
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Failed to create category";
      toast.error(message);
      throw err;
    }
  };

  const updateCategory = async (id: string, input: UpdateCategoryDto) => {
    try {
      const result = await updateMutation.mutateAsync({ id, data: input });
      await queryClient.invalidateQueries({
        queryKey: getCategoriesControllerFindAllQueryKey(),
      });
      toast.success("Category updated successfully");
      return result;
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Failed to update category";
      toast.error(message);
      throw err;
    }
  };

  const deleteCategory = async (id: string) => {
    try {
      await deleteMutation.mutateAsync({ id });
      await queryClient.invalidateQueries({
        queryKey: getCategoriesControllerFindAllQueryKey(),
      });
      toast.success("Category deleted successfully");
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Failed to delete category";
      toast.error(message);
      throw err;
    }
  };

  return {
    categories,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
    createCategory,
    isCreating: createMutation.isPending,
    updateCategory,
    isUpdating: updateMutation.isPending,
    deleteCategory,
    isDeleting: deleteMutation.isPending,
  };
}

export default useCategories;

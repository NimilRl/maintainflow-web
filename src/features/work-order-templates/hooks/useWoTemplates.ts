"use client";

import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  useWorkOrdersControllerListTemplates,
  useWorkOrdersControllerCreateTemplate,
  useWorkOrdersControllerUpdateTemplate,
  useWorkOrdersControllerRemoveTemplate,
  getWorkOrdersControllerListTemplatesQueryKey,
} from "@/lib/api/generated/work-orders/work-orders";
import type {
  CreateWoTemplateDto,
  UpdateWoTemplateDto,
} from "@/lib/api/generated/model";
import { normaliseList } from "@/lib/api/unwrap";
import { handleApiError } from "@/lib/api/handleApiError";

export function useWoTemplates() {
  const queryClient = useQueryClient();

  const query = useWorkOrdersControllerListTemplates(undefined);
  const createMutation = useWorkOrdersControllerCreateTemplate();
  const updateMutation = useWorkOrdersControllerUpdateTemplate();
  const removeMutation = useWorkOrdersControllerRemoveTemplate();

  const templateList = normaliseList(query.data);

  const invalidate = () =>
    queryClient.invalidateQueries({
      queryKey: getWorkOrdersControllerListTemplatesQueryKey(),
    });

  const createTemplate = async (dto: CreateWoTemplateDto) => {
    try {
      const result = await createMutation.mutateAsync({ data: dto });
      await invalidate();
      toast.success("Template created");
      return result;
    } catch (err: unknown) {
      handleApiError(err);
      throw err;
    }
  };

  const updateTemplate = async (id: string, dto: UpdateWoTemplateDto) => {
    try {
      const result = await updateMutation.mutateAsync({ id, data: dto });
      await invalidate();
      toast.success("Template updated");
      return result;
    } catch (err: unknown) {
      handleApiError(err);
      throw err;
    }
  };

  const deleteTemplate = async (id: string) => {
    try {
      const result = await removeMutation.mutateAsync({ id });
      await invalidate();
      toast.success("Template deleted");
      return result;
    } catch (err: unknown) {
      handleApiError(err);
      throw err;
    }
  };

  return {
    templates: templateList.items,
    total: templateList.total,
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
    createTemplate,
    isCreating: createMutation.isPending,
    updateTemplate,
    isUpdating: updateMutation.isPending,
    deleteTemplate,
    isDeleting: removeMutation.isPending,
  };
}

export default useWoTemplates;

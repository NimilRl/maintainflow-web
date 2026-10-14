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
import { handleApiError } from "@/lib/api/handleApiError";
import { unwrapArray } from "@/lib/api/unwrap";
import type { CreateWoTemplateDto, UpdateWoTemplateDto } from "@/lib/api/generated/model";

export function useWorkOrderTemplates() {
  const queryClient = useQueryClient();
  const listKey = getWorkOrdersControllerListTemplatesQueryKey();

  const listQuery = useWorkOrdersControllerListTemplates();
  const templates = unwrapArray(listQuery.data);

  const invalidate = () => queryClient.invalidateQueries({ queryKey: listKey });

  const createMutation = useWorkOrdersControllerCreateTemplate({
    mutation: {
      onSuccess: async () => {
        await invalidate();
        toast.success("Template created");
      },
      onError: (err: unknown) => handleApiError(err),
    },
  });

  const updateMutation = useWorkOrdersControllerUpdateTemplate({
    mutation: {
      onSuccess: async () => {
        await invalidate();
        toast.success("Template updated");
      },
      onError: (err: unknown) => handleApiError(err),
    },
  });

  const removeMutation = useWorkOrdersControllerRemoveTemplate({
    mutation: {
      onSuccess: async () => {
        await invalidate();
        toast.success("Template deleted");
      },
      onError: (err: unknown) => handleApiError(err),
    },
  });

  return {
    templates,
    isLoading: listQuery.isLoading,
    isError: listQuery.isError,
    error: listQuery.error,
    refetch: listQuery.refetch,

    createTemplate: (dto: CreateWoTemplateDto) =>
      createMutation.mutateAsync({ data: dto }),
    isCreating: createMutation.isPending,

    updateTemplate: (id: string, dto: UpdateWoTemplateDto) =>
      updateMutation.mutateAsync({ id, data: dto }),
    isUpdating: updateMutation.isPending,

    deleteTemplate: (id: string) => removeMutation.mutate({ id }),
    isDeleting: removeMutation.isPending,
  };
}

export default useWorkOrderTemplates;

"use client";

import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  useWorkOrdersControllerBulkStatus,
  getWorkOrdersControllerFindAllQueryKey,
} from "@/lib/api/generated/work-orders/work-orders";
import { handleApiError } from "@/lib/api/handleApiError";
import type { BulkStatusDto } from "@/lib/api/generated/model";

export function useWorkOrderBulk() {
  const queryClient = useQueryClient();
  const listKey = getWorkOrdersControllerFindAllQueryKey();

  const bulkStatusMutation = useWorkOrdersControllerBulkStatus({
    mutation: {
      onSuccess: async (res) => {
        await queryClient.invalidateQueries({ queryKey: listKey });
        const data = res as unknown as { successCount?: number; failureCount?: number };
        const ok = data?.successCount ?? 0;
        const fail = data?.failureCount ?? 0;
        if (fail > 0) {
          toast.warning(`${ok} updated, ${fail} failed`);
        } else {
          toast.success(`${ok} work order${ok !== 1 ? "s" : ""} updated`);
        }
      },
      onError: (err: unknown) => handleApiError(err),
    },
  });

  return {
    bulkChangeStatus: (dto: BulkStatusDto) =>
      bulkStatusMutation.mutateAsync({ data: dto }),
    isBulkChanging: bulkStatusMutation.isPending,
  };
}

export default useWorkOrderBulk;

"use client";

import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  useWebhooksControllerListWebhooks,
  useWebhooksControllerCreateWebhook,
  useWebhooksControllerDeleteWebhook,
  getWebhooksControllerListWebhooksQueryKey,
} from "@/lib/api/generated/webhooks/webhooks";
import { handleApiError } from "@/lib/api/handleApiError";
import type { CreateWebhookDto, WebhookResponseDto } from "../types";
import { unwrapArray } from "@/lib/api/unwrap";

// The API answers { data: T[], request_id } (no `status` field): read it with the shared helper.
function extractWebhooks(raw: unknown): WebhookResponseDto[] {
  return unwrapArray<WebhookResponseDto>(raw);
}

export function useWebhooks() {
  const queryClient = useQueryClient();
  const queryKey = getWebhooksControllerListWebhooksQueryKey();

  const listQuery = useWebhooksControllerListWebhooks();
  const createMutation = useWebhooksControllerCreateWebhook();
  const deleteMutation = useWebhooksControllerDeleteWebhook();

  const webhooks = extractWebhooks(listQuery.data);

  async function createWebhook(dto: CreateWebhookDto): Promise<WebhookResponseDto | null> {
    try {
      const res = await createMutation.mutateAsync({ data: dto });
      queryClient.invalidateQueries({ queryKey });
      toast.success("Webhook created");
      const created = (res as { data?: WebhookResponseDto })?.data;
      return created ?? null;
    } catch (err) {
      handleApiError(err);
      return null;
    }
  }

  async function deleteWebhook(id: string): Promise<boolean> {
    try {
      await deleteMutation.mutateAsync({ id });
      queryClient.invalidateQueries({ queryKey });
      toast.success("Webhook deleted");
      return true;
    } catch (err) {
      handleApiError(err);
      return false;
    }
  }

  return {
    webhooks,
    isLoading: listQuery.isLoading,
    isError: listQuery.isError,
    error: listQuery.error,
    refetch: listQuery.refetch,
    createWebhook,
    isCreating: createMutation.isPending,
    deleteWebhook,
    isDeleting: deleteMutation.isPending,
  };
}

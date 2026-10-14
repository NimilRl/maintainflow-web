import { z } from "zod";
import type {
  WebhookResponseDto,
  WebhookDeliveryLogDto,
  CreateWebhookDto,
} from "@/lib/api/generated/model";

export type { WebhookResponseDto, WebhookDeliveryLogDto, CreateWebhookDto };

export const COMMON_WEBHOOK_EVENTS = [
  "work_order.created",
  "work_order.updated",
  "work_order.completed",
  "request.created",
  "request.approved",
  "asset.updated",
  "pm.triggered",
] as const;

export const webhookSchema = z.object({
  url: z.string().url("Must be a valid URL"),
  events: z.string().min(1, "At least one event required"),
  description: z.string().max(500).optional(),
});

export type WebhookFormValues = z.infer<typeof webhookSchema>;

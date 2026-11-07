import { z } from "zod";
import type {
  WebhookResponseDto,
  WebhookDeliveryLogDto,
  CreateWebhookDto,
} from "@/lib/api/generated/model";

export type { WebhookResponseDto, WebhookDeliveryLogDto, CreateWebhookDto };

export const COMMON_WEBHOOK_EVENTS = [
  "wo.created",
  "wo.updated",
  "wo.completed",
  "message.created",
  "pm.triggered",
  "part.low_stock",
] as const;

export const webhookSchema = z.object({
  url: z.string().url("Must be a valid URL"),
  events: z.string().min(1, "At least one event required"),
  description: z.string().max(500).optional(),
});

export type WebhookFormValues = z.infer<typeof webhookSchema>;

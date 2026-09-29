/**
 * @file types.ts
 * @description Work Request data types, Zod schemas, and status enums aligned
 * with the live NestJS CMMS backend.
 * Per rules.md §2: strictly typed, zero 'any'.
 */
import { z } from "zod";
import { priorityEnum, type Priority } from "@/features/work-orders/types";

// ─── Status Enum ─────────────────────────────────────────────
// Real status lifecycle from backend OpenAPI operations:
// pending -> approved (creates WO) | declined | cancelled
export const requestStatusEnum = z.enum([
  "pending",
  "approved",
  "declined",
  "cancelled",
]);

export type RequestStatus = z.infer<typeof requestStatusEnum>;

// ─── Work Request Entity Shape ───────────────────────────────
export interface WorkRequest {
  id: string;
  tenantId: string;
  siteId?: string | null;
  title: string;
  description?: string | null;
  status: RequestStatus;
  priority?: Priority;
  locationId?: string | null;
  assetId?: string | null;
  requestedById?: string | null;
  requestedBy?: {
    id: string;
    firstName: string;
    lastName: string;
    email?: string;
  } | null;
  location?: {
    id: string;
    name: string;
  } | null;
  asset?: {
    id: string;
    name: string;
    assetTag?: string;
  } | null;
  workOrderId?: string | null;
  workOrder?: {
    id: string;
    woNumber: string;
    title: string;
  } | null;
  reviewNotes?: string | null;
  reviewedById?: string | null;
  reviewedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

// ─── Zod Schemas ─────────────────────────────────────────────

export const createWorkRequestSchema = z.object({
  title: z
    .string()
    .min(1, "Title is required")
    .max(255, "Title must be 255 characters or less"),
  description: z.string().optional(),
  locationId: z.string().optional(),
  assetId: z.string().optional(),
  priority: priorityEnum.optional(),
});

export type CreateWorkRequestInput = z.infer<typeof createWorkRequestSchema>;

export const reviewWorkRequestSchema = z.object({
  reviewNotes: z
    .string()
    .max(500, "Notes must be 500 characters or less")
    .optional(),
});

export type ReviewWorkRequestInput = z.infer<typeof reviewWorkRequestSchema>;

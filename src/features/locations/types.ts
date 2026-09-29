/**
 * @file types.ts
 * @description Location entity types and form validation schema matching CMMS API backend.
 * Follows rules.md: strictly typed, zero 'any'.
 */
import { z } from "zod";

export interface Location {
  id: string;
  tenantId?: string;
  siteId: string;
  parentLocationId?: string | null;
  name: string;
  description?: string | null;
  address?: string | null;
  barcode?: string | null;
  qrCodeUrl?: string | null;
  imageUrl?: string | null;
  isDeleted?: boolean;
  deletedAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
  parent?: {
    id: string;
    name: string;
    siteId?: string;
    parentLocationId?: string | null;
    address?: string | null;
    description?: string | null;
  } | null;
  children?: Location[];
}

export const locationSchema = z.object({
  name: z
    .string()
    .min(1, "Location name is required")
    .max(100, "Location name must be less than 100 characters"),
  parentLocationId: z.string().optional().nullable(),
  address: z
    .string()
    .max(200, "Address must be less than 200 characters")
    .optional(),
  description: z
    .string()
    .max(500, "Description must be less than 500 characters")
    .optional(),
});

export type LocationFormValues = z.infer<typeof locationSchema>;

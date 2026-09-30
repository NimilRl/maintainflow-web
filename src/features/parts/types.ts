/**
 * @file types.ts
 * @description Parts inventory domain types and Zod validation schemas matching
 * the live CMMS API and CreatePartDto / UpdatePartDto contracts.
 * Follows rules.md: strictly typed, zero 'any'.
 */
import { z } from "zod";

export interface PartCategory {
  id: string;
  name: string;
  color?: string | null;
}

export interface PartLocation {
  id: string;
  name: string;
}

export interface PartInventory {
  id: string;
  tenantId?: string;
  partId: string;
  locationId: string;
  quantityOnHand: number | string;
  minimumQuantity?: number | string | null;
  maximumQuantity?: number | string | null;
  createdAt?: string;
  updatedAt?: string;
  location?: {
    id: string;
    name: string;
    barcode?: string | null;
  } | null;
}

export interface Part {
  id: string;
  tenantId?: string;
  siteId?: string;
  name: string;
  description?: string | null;
  sku?: string | null; // Part number / SKU
  barcode?: string | null;
  qrCodeUrl?: string | null;
  imageUrl?: string | null;
  categoryId?: string | null;
  category?: PartCategory | null;
  unitOfMeasure?: string | null;
  costPerUnit: number | string;
  quantityOnHand: number | string;
  minimumQuantity: number | string;
  maximumQuantity?: number | string | null;
  locationIds?: string[];
  locations?: PartLocation[];
  inventories?: PartInventory[];
  vendorIds?: string[];
  createdBy?: string;
  createdAt?: string;
  updatedAt?: string;
}

/**
 * Determines whether a part is below its minimum quantity threshold.
 */
export function isLowStock(
  part: Pick<Part, "quantityOnHand" | "minimumQuantity">
): boolean {
  const inStock = Number(part.quantityOnHand);
  const minQty = Number(part.minimumQuantity);
  return !isNaN(inStock) && !isNaN(minQty) && inStock < minQty;
}

export const partSchema = z.object({
  name: z
    .string()
    .min(1, "Part name is required")
    .max(100, "Part name must be less than 100 characters"),
  sku: z
    .string()
    .max(100, "Part number must be less than 100 characters")
    .optional()
    .or(z.literal("")),
  description: z
    .string()
    .max(500, "Description must be less than 500 characters")
    .optional()
    .or(z.literal("")),
  unitOfMeasure: z
    .string()
    .min(1, "Unit of measure is required")
    .max(20, "Unit of measure must be less than 20 characters"),
  costPerUnit: z
    .number()
    .min(0, "Unit cost cannot be negative"),
  quantityOnHand: z
    .number()
    .min(0, "Quantity cannot be negative"),
  minimumQuantity: z
    .number()
    .min(0, "Minimum quantity cannot be negative"),
  categoryId: z.string().optional().or(z.literal("")),
  locationId: z.string().optional().or(z.literal("")),
  vendorId: z.string().optional().or(z.literal("")),
});

export type PartFormValues = z.infer<typeof partSchema>;

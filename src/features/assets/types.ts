/**
 * @file types.ts
 * @description Asset domain types, Zod string-literal enums, and API response shapes
 * matching the live NestJS CMMS backend. Follows rules.md: strictly typed, zero 'any'.
 */
import { z } from "zod";

export const assetStatusEnum = z.enum(["online", "offline", "do_not_track"]);
export type AssetStatus = z.infer<typeof assetStatusEnum>;

export const assetCriticalityEnum = z.enum([
  "low",
  "medium",
  "high",
  "critical",
]);
export type AssetCriticality = z.infer<typeof assetCriticalityEnum>;

export interface Asset {
  id: string;
  tenantId: string;
  siteId: string;
  parentAssetId: string | null;
  name: string;
  assetTag: string;
  category?: string | null;
  locationId?: string | null;
  model?: string | null;
  serialNumber?: string | null;
  manufacturer?: string | null;
  purchaseDate?: string | null;
  purchaseCost?: number | string | null;
  status: AssetStatus;
  criticality: AssetCriticality;
  qrCodeUrl?: string | null;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
  location?: {
    id: string;
    name: string;
  } | null;
  _count?: {
    downtimeLogs: number;
  };
}

export interface AssetsListResponse {
  data: Asset[];
  meta: {
    page: number;
    pageSize: number;
    total: number;
  };
}

export const assetSchema = z.object({
  name: z
    .string()
    .min(1, "Asset name is required")
    .max(100, "Asset name must be less than 100 characters"),
  assetTag: z
    .string()
    .min(1, "Asset tag is required")
    .max(50, "Asset tag must be less than 50 characters"),
  category: z.string().optional(),
  locationId: z.string().optional(),
  parentAssetId: z.string().optional().nullable(),
  criticality: assetCriticalityEnum,
  model: z.string().max(100).optional(),
  serialNumber: z.string().max(100).optional(),
  manufacturer: z.string().max(100).optional(),
  purchaseDate: z.string().optional(),
  purchaseCost: z.string().optional(),
});

export type AssetFormValues = z.infer<typeof assetSchema>;

/**
 * @file types.ts
 * @description Asset domain types, Zod string-literal enums, and API response shapes
 * matching the live NestJS CMMS backend. Follows rules.md: strictly typed, zero 'any'.
 *
 * VERIFIED against live backend 2026-09-30:
 *   - Asset status enum: online | offline_planned | offline_unplanned | decommissioned
 *   - UpdateAssetStatusDto requires: status + reason (both required), linkedWorkOrderId optional
 *   - GET /assets/{id}/history returns { data: { workOrders[], downtimeLogs[], auditLogs[] } }
 */
import { z } from "zod";

// Real backend enum: online | offline_planned | offline_unplanned | decommissioned
export const assetStatusEnum = z.enum([
  "online",
  "offline_planned",
  "offline_unplanned",
  "decommissioned",
]);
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

// ─── Status Change ──────────────────────────────────────────────────────────
// Verified: UpdateAssetStatusDto { status, reason (required), linkedWorkOrderId? }
export interface AssetStatusChangeInput {
  status: AssetStatus;
  reason: string;
  linkedWorkOrderId?: string;
}

// ─── History Shapes (from GET /assets/{id}/history) ─────────────────────────
/** A status transition recorded in the downtime log */
export interface AssetDowntimeLog {
  type: "downtime";
  id: string;
  assetId: string;
  statusFrom: AssetStatus;
  statusTo: AssetStatus;
  reason: string;
  notes: string | null;
  startedAt: string;
  endedAt: string | null;
  durationMinutes: number | null;
  linkedWorkOrderId: string | null;
}

/** An audit log entry for STATUS_CHANGE actions */
export interface AssetAuditLog {
  type: "audit";
  id: string;
  tenantId: string;
  userId: string;
  action: string;
  entityType: string;
  entityId: string;
  oldValues: Record<string, unknown>;
  newValues: Record<string, unknown>;
  ipAddress: string | null;
  createdAt: string;
  user: {
    firstName: string;
    lastName: string;
  } | null;
}

/** A work order associated with this asset */
export interface AssetHistoryWorkOrder {
  type: "work_order";
  id: string;
  woNumber: string;
  title: string;
  status: string;
  createdAt: string;
  completedAt: string | null;
}

/** Full history response (data envelope already unwrapped) */
export interface AssetHistory {
  workOrders: AssetHistoryWorkOrder[];
  downtimeLogs: AssetDowntimeLog[];
  auditLogs: AssetAuditLog[];
}

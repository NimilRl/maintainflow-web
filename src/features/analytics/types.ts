/**
 * @file types.ts
 * @description Type definitions for the Analytics & Maintenance Pulse domain.
 * Strictly typed definitions matching live backend payloads from:
 * - GET /api/v1/analytics/costs-by-type
 * - GET /api/v1/analytics/costs-over-time
 * - GET /api/v1/analytics/wo-status
 * - GET /api/v1/analytics/asset-status
 * Per rules.md §1 & §2: strictly typed, zero 'any'.
 */

export type CostCategoryType = "labor" | "parts" | "other" | string;

export interface CostByTypeItem {
  type: CostCategoryType;
  total: number;
}

export interface CostOverTimeItem {
  month: string;
  total: number;
}

export type WorkOrderStatusType =
  | "open"
  | "in_progress"
  | "on_hold"
  | "complete"
  | "cancelled"
  | string;

export interface WoStatusItem {
  status: WorkOrderStatusType;
  count: number;
}

export type AssetStatusType =
  | "online"
  | "offline_planned"
  | "offline_unplanned"
  | "decommissioned"
  | string;

export interface AssetStatusItem {
  status: AssetStatusType;
  count: number;
}

export interface DominantCostType {
  type: string;
  label: string;
  total: number;
  percentage: number;
}

export interface PeakSpendMonth {
  month: string;
  formattedMonth: string;
  total: number;
}

export interface AnalyticsSummary {
  // Work Order Pulse
  totalWorkOrders: number;
  activeWorkOrders: number;
  openWorkOrders: number;
  inProgressWorkOrders: number;
  onHoldWorkOrders: number;
  completedWorkOrders: number;
  cancelledWorkOrders: number;
  activeRate: number;
  openRate: number;

  // Costs & Spend Pulse
  totalCosts: number;
  dominantCostType: DominantCostType;
  peakSpendMonth: PeakSpendMonth;
  monthlyAverageSpend: number;
  peakToAverageRatio: number;
  monthsTrackedCount: number;

  // Asset Pulse
  totalAssets: number;
  onlineAssets: number;
  offlineAssets: number;
  decommissionedAssets: number;
  assetOnlineRate: number;
}

export interface OperationalSignal {
  id: string;
  level: "info" | "warning" | "neutral";
  headline: string;
  detail: string;
  ctaLabel?: string;
  ctaHref?: string;
}

export interface FormattedStatusItem<T = string> {
  status: T;
  label: string;
  count: number;
  percentage: number;
  colorVar: string;
}

export interface FormattedCostItem {
  type: string;
  label: string;
  total: number;
  percentage: number;
  colorVar: string;
}

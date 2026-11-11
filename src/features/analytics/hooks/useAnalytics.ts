/**
 * @file useAnalytics.ts
 * @description Feature hook for reporting and operational Maintenance Pulse.
 * Aggregates and unwraps data from all 4 real backend analytics endpoints:
 * - GET /api/v1/analytics/costs-by-type
 * - GET /api/v1/analytics/costs-over-time
 * - GET /api/v1/analytics/wo-status
 * - GET /api/v1/analytics/asset-status
 * Mathematically derives:
 * - Backlog pressure (active count, open count, active/open percentages)
 * - Asset readiness (availability %, online/offline/do-not-track breakdown)
 * - Spend concentration (total spend, dominant cost type & percentage share)
 * - Spending trajectory (peak month, average spend, peak-to-average ratio)
 * - Deterministic operational signals for items needing attention
 * Per rules.md §2: unwraps envelopes once via unwrapArray; strictly typed.
 */
"use client";

import { useMemo, useCallback } from "react";
import {
  useAnalyticsControllerGetCostsByType,
  useAnalyticsControllerGetCostsOverTime,
  useAnalyticsControllerGetWoStatus,
  useAnalyticsControllerGetAssetStatus,
  useAnalyticsControllerGetKpis,
  useAnalyticsControllerGetMttrMtbf,
  useAnalyticsControllerGetPmCompliance,
  useAnalyticsControllerGetAssetCostRollups,
} from "@/lib/api/generated/analytics/analytics";
import { unwrapArray } from "@/lib/api/unwrap";
import type {
  CostByTypeItem,
  CostOverTimeItem,
  WoStatusItem,
  AssetStatusItem,
  AnalyticsSummary,
  OperationalSignal,
} from "../types";

function formatMonthLabel(monthStr: string): string {
  if (!monthStr) return "";
  const parts = monthStr.split("-");
  if (parts.length === 2) {
    const year = parts[0];
    const monthIndex = parseInt(parts[1], 10) - 1;
    const months = [
      "Jan",
      "Feb",
      "Mar",
      "Apr",
      "May",
      "Jun",
      "Jul",
      "Aug",
      "Sep",
      "Oct",
      "Nov",
      "Dec",
    ];
    if (monthIndex >= 0 && monthIndex < 12) {
      return `${months[monthIndex]} '${year.slice(2)}`;
    }
  }
  return monthStr;
}

const COST_LABEL_MAP: Record<string, string> = {
  labor: "Labor",
  parts: "Parts",
  other: "Other",
};

export function useAnalytics() {
  const costsByTypeQuery = useAnalyticsControllerGetCostsByType();
  const costsOverTimeQuery = useAnalyticsControllerGetCostsOverTime();
  const woStatusQuery = useAnalyticsControllerGetWoStatus();
  const assetStatusQuery = useAnalyticsControllerGetAssetStatus();
  const kpisQuery = useAnalyticsControllerGetKpis();
  const mttrMtbfQuery = useAnalyticsControllerGetMttrMtbf();
  const pmComplianceQuery = useAnalyticsControllerGetPmCompliance();
  const assetCostRollupsQuery = useAnalyticsControllerGetAssetCostRollups();

  // Safely unwrap all response envelopes ({ data: [...], request_id })
  const costsByType = useMemo<CostByTypeItem[]>(() => {
    const raw = unwrapArray<CostByTypeItem>(costsByTypeQuery.data);
    return raw.map((item) => ({
      type: item.type,
      total: Number(item.total) || 0,
    }));
  }, [costsByTypeQuery.data]);

  const costsOverTime = useMemo<CostOverTimeItem[]>(() => {
    const raw = unwrapArray<CostOverTimeItem>(costsOverTimeQuery.data);
    return raw.map((item) => ({
      month: item.month,
      total: Number(item.total) || 0,
    }));
  }, [costsOverTimeQuery.data]);

  const woStatus = useMemo<WoStatusItem[]>(() => {
    const raw = unwrapArray<WoStatusItem>(woStatusQuery.data);
    return raw.map((item) => ({
      status: item.status,
      count: Number(item.count) || 0,
    }));
  }, [woStatusQuery.data]);

  const assetStatus = useMemo<AssetStatusItem[]>(() => {
    const raw = unwrapArray<AssetStatusItem>(assetStatusQuery.data);
    return raw.map((item) => ({
      status: item.status,
      count: Number(item.count) || 0,
    }));
  }, [assetStatusQuery.data]);

  // Derived high-signal summary metrics
  const summary = useMemo<AnalyticsSummary>(() => {
    // 1. Work Order metrics
    const totalWorkOrders = woStatus.reduce((acc, curr) => acc + curr.count, 0);

    const openWorkOrders = woStatus
      .filter((item) => item.status === "open")
      .reduce((acc, curr) => acc + curr.count, 0);

    const inProgressWorkOrders = woStatus
      .filter((item) => item.status === "in_progress")
      .reduce((acc, curr) => acc + curr.count, 0);

    const onHoldWorkOrders = woStatus
      .filter((item) => item.status === "on_hold")
      .reduce((acc, curr) => acc + curr.count, 0);

    const completedWorkOrders = woStatus
      .filter((item) => item.status === "complete")
      .reduce((acc, curr) => acc + curr.count, 0);

    const cancelledWorkOrders = woStatus
      .filter((item) => item.status === "cancelled")
      .reduce((acc, curr) => acc + curr.count, 0);

    const activeWorkOrders = openWorkOrders + inProgressWorkOrders + onHoldWorkOrders;
    const activeRate = totalWorkOrders > 0 ? Math.round((activeWorkOrders / totalWorkOrders) * 100) : 0;
    const openRate = totalWorkOrders > 0 ? Math.round((openWorkOrders / totalWorkOrders) * 100) : 0;

    // 2. Cost & spend metrics
    const totalCostsByType = costsByType.reduce((acc, curr) => acc + curr.total, 0);
    const totalCostsOverTime = costsOverTime.reduce((acc, curr) => acc + curr.total, 0);
    const totalCosts = totalCostsByType > 0 ? totalCostsByType : totalCostsOverTime;

    // Find dominant cost type
    let dominantType = costsByType.length > 0 ? costsByType[0] : { type: "labor", total: 0 };
    for (const item of costsByType) {
      if (item.total > dominantType.total) {
        dominantType = item;
      }
    }
    const dominantPercentage = totalCosts > 0 ? Math.round((dominantType.total / totalCosts) * 100) : 0;
    const dominantCostType = {
      type: dominantType.type,
      label: COST_LABEL_MAP[dominantType.type] ?? dominantType.type,
      total: dominantType.total,
      percentage: dominantPercentage,
    };

    // Find peak spend month & average
    let peakItem = costsOverTime.length > 0 ? costsOverTime[0] : { month: "", total: 0 };
    for (const item of costsOverTime) {
      if (item.total > peakItem.total) {
        peakItem = item;
      }
    }
    const monthsTrackedCount = costsOverTime.length;
    const monthlyAverageSpend = monthsTrackedCount > 0 ? totalCosts / monthsTrackedCount : 0;
    const peakToAverageRatio =
      monthlyAverageSpend > 0 ? Number((peakItem.total / monthlyAverageSpend).toFixed(1)) : 1.0;

    const peakSpendMonth = {
      month: peakItem.month,
      formattedMonth: formatMonthLabel(peakItem.month),
      total: peakItem.total,
    };

    // 3. Asset metrics
    const totalAssets = assetStatus.reduce((acc, curr) => acc + curr.count, 0);
    const onlineAssets = assetStatus
      .filter((item) => item.status === "online")
      .reduce((acc, curr) => acc + curr.count, 0);
    const offlineAssets = assetStatus
      .filter((item) => item.status === "offline_planned" || item.status === "offline_unplanned")
      .reduce((acc, curr) => acc + curr.count, 0);
    const decommissionedAssets = assetStatus
      .filter((item) => item.status === "decommissioned")
      .reduce((acc, curr) => acc + curr.count, 0);

    const assetOnlineRate = totalAssets > 0 ? Math.round((onlineAssets / totalAssets) * 100) : 100;

    return {
      totalWorkOrders,
      activeWorkOrders,
      openWorkOrders,
      inProgressWorkOrders,
      onHoldWorkOrders,
      completedWorkOrders,
      cancelledWorkOrders,
      activeRate,
      openRate,

      totalCosts,
      dominantCostType,
      peakSpendMonth,
      monthlyAverageSpend,
      peakToAverageRatio,
      monthsTrackedCount,

      totalAssets,
      onlineAssets,
      offlineAssets,
      decommissionedAssets,
      assetOnlineRate,
    };
  }, [woStatus, costsByType, costsOverTime, assetStatus]);

  // Generate deterministic operational signals only when conditions exist
  const signals = useMemo<OperationalSignal[]>(() => {
    const list: OperationalSignal[] = [];

    // Condition 1: Open backlog orders exist
    if (summary.openWorkOrders > 0) {
      list.push({
        id: "open-backlog",
        level: "warning",
        headline: `${summary.openWorkOrders} work ${summary.openWorkOrders === 1 ? 'order remains' : 'orders remain'} open`,
        detail: `Unstarted work represents ${summary.openRate}% of all recorded maintenance orders.`,
        ctaLabel: "View Open Orders",
        ctaHref: "/work-orders?status=open",
      });
    }

    // Condition 2: Work orders paused on hold
    if (summary.onHoldWorkOrders > 0) {
      const count = summary.onHoldWorkOrders;
      const isSingular = count === 1;
      list.push({
        id: "on-hold",
        level: "warning",
        headline: `${count} work ${isSingular ? "order is" : "orders are"} currently on hold`,
        detail: `${count} work ${isSingular ? "order is" : "orders are"} currently paused awaiting spare parts, vendor dispatch, or supervisor clearance.`,
        ctaLabel: "Review On-Hold",
        ctaHref: "/work-orders?status=on_hold",
      });
    }

    // Condition 3: Peak spend significantly exceeds average
    if (summary.peakToAverageRatio >= 2.0 && summary.peakSpendMonth.total > 0) {
      list.push({
        id: "spend-spike",
        level: "info",
        headline: `${summary.peakSpendMonth.formattedMonth} spend was ${summary.peakToAverageRatio}× the monthly average`,
        detail: `$${summary.peakSpendMonth.total.toLocaleString()} logged in peak month vs $${Math.round(
          summary.monthlyAverageSpend
        ).toLocaleString()} 6-month average across labor and inventory parts.`,
        ctaLabel: "View Work Orders",
        ctaHref: "/work-orders",
      });
    }

    return list;
  }, [summary]);

  const isLoading =
    costsByTypeQuery.isLoading ||
    costsOverTimeQuery.isLoading ||
    woStatusQuery.isLoading ||
    assetStatusQuery.isLoading;

  const isError =
    costsByTypeQuery.isError ||
    costsOverTimeQuery.isError ||
    woStatusQuery.isError ||
    assetStatusQuery.isError;

  const error =
    costsByTypeQuery.error ||
    costsOverTimeQuery.error ||
    woStatusQuery.error ||
    assetStatusQuery.error;

  const isEmpty =
    !isLoading &&
    !isError &&
    costsByType.length === 0 &&
    costsOverTime.length === 0 &&
    woStatus.length === 0 &&
    assetStatus.length === 0;

  const refetch = useCallback(() => {
    costsByTypeQuery.refetch();
    costsOverTimeQuery.refetch();
    woStatusQuery.refetch();
    assetStatusQuery.refetch();
  }, [costsByTypeQuery, costsOverTimeQuery, woStatusQuery, assetStatusQuery]);

  return {
    costsByType,
    costsOverTime,
    woStatus,
    assetStatus,
    summary,
    signals,
    isLoading,
    isError,
    error,
    isEmpty,
    refetch,

    // Advanced KPI endpoints (M-21)
    kpis: kpisQuery.data,
    isLoadingKpis: kpisQuery.isLoading,
    mttrMtbf: mttrMtbfQuery.data,
    isLoadingMttrMtbf: mttrMtbfQuery.isLoading,
    pmCompliance: pmComplianceQuery.data,
    isLoadingPmCompliance: pmComplianceQuery.isLoading,
    assetCostRollups: assetCostRollupsQuery.data,
    isLoadingAssetCostRollups: assetCostRollupsQuery.isLoading,
  };
}

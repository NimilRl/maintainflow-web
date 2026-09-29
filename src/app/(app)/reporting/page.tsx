/**
 * @file page.tsx
 * @description MaintainFlow Maintenance Pulse & Operational Reporting Dashboard.
 * Answers 4 core operational questions using REAL live backend data across 4 information layers:
 * Layer A: Maintenance Pulse (Backlog pressure, Asset readiness, Spend concentration, Spending trajectory)
 * Layer B: Operational Signals (Fact-based alerts needing attention with direct navigation)
 * Layer C: Operational Breakdowns (Horizontal work order status pipeline & Asset readiness card)
 * Layer D: Spending Analysis (Primary expenditure over time chart & Costs by type breakdown)
 * Per rules.md: strictly typed, zero 'any', design tokens only.
 */
"use client";

import React, { useState } from "react";
import { BarChart3, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/states/EmptyState";
import { ErrorState } from "@/components/states/ErrorState";
import {
  useAnalytics,
  MaintenancePulse,
  OperationalSignals,
  WorkOrdersStatusDistribution,
  AssetReadinessCard,
  CostsOverTimeChart,
  CostsByTypeChart,
  ReportingSkeleton,
} from "@/features/analytics";

export default function ReportingPage() {
  const {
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
  } = useAnalytics();

  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      refetch();
    } finally {
      setTimeout(() => setIsRefreshing(false), 500);
    }
  };

  const errorMessage =
    error instanceof Error
      ? error.message
      : typeof error === "object" && error !== null && "message" in error
        ? String((error as { message: unknown }).message)
        : "Failed to load reporting analytics from backend";

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-foreground">
            Maintenance Pulse &amp; Reporting
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Operational signals, backlog pressure, and maintenance expenditure overview
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            disabled={isLoading || isRefreshing}
            className="gap-1.5 cursor-pointer text-xs h-8"
          >
            <RotateCcw
              className={`w-3.5 h-3.5 text-muted-foreground ${
                isRefreshing ? "animate-spin" : ""
              }`}
            />
            <span>Refresh</span>
          </Button>
        </div>
      </div>

      {/* 4 States Handling */}
      {isLoading ? (
        <ReportingSkeleton />
      ) : isError ? (
        <ErrorState
          title="Unable to load reporting data"
          message={errorMessage}
          onRetry={refetch}
          className="max-w-xl mx-auto my-8"
        />
      ) : isEmpty ? (
        <EmptyState
          title="No analytics recorded yet"
          description="Analytics visualizations will display here as work orders, asset statuses, and maintenance costs are logged."
          icon={BarChart3}
        />
      ) : (
        <div className="space-y-6 animate-fade-in">
          {/* Layer A: Maintenance Pulse (Top 4 Insight Cards) */}
          <MaintenancePulse summary={summary} />

          {/* Layer B: Operational Signals (Needs Attention Panel) */}
          <OperationalSignals signals={signals} />

          {/* Layer C: Operational Breakdowns (Pipeline & Asset Readiness) */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <WorkOrdersStatusDistribution data={woStatus} />
            <AssetReadinessCard data={assetStatus} />
          </div>

          {/* Layer D: Spending Analysis (Primary Trajectory & Secondary Breakdown) */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2">
              <CostsOverTimeChart data={costsOverTime} />
            </div>
            <div className="lg:col-span-1">
              <CostsByTypeChart data={costsByType} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

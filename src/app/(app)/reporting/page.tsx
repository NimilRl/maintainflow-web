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
import { BarChart3, RotateCcw, CalendarCheck, Users, DollarSign } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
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
import { useReports } from "@/features/reports/hooks/useReports";
import { cn } from "@/lib/utils";

function KpiCard({ label, value, sub }: { label: string; value: string | number; sub?: string }) {
  return (
    <div className="rounded-lg border border-border bg-card px-4 py-3 space-y-0.5">
      <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="text-2xl font-bold tabular-nums">{value}</p>
      {sub && <p className="text-xs text-muted-foreground">{sub}</p>}
    </div>
  );
}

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

  const {
    pmCompliance,
    isLoadingPmCompliance,
    techProductivity,
    isLoadingTechProductivity,
    costSummary,
    isLoadingCostSummary,
    refetch: refetchReports,
  } = useReports();

  const [activeTab, setActiveTab] = useState<"overview" | "advanced">("overview");
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      refetch();
      refetchReports();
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

  const advancedLoading = isLoadingPmCompliance || isLoadingTechProductivity || isLoadingCostSummary;

  return (
    <div className="space-y-4 max-w-7xl mx-auto">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-foreground">
            Maintenance pulse &amp; reporting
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

      {/* Tab selector */}
      <div className="flex items-center gap-1 border-b border-border pb-0">
        {(["overview", "advanced"] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setActiveTab(tab)}
            className={cn(
              "flex items-center gap-1.5 px-3 pb-2 text-xs font-medium border-b-2 transition-colors capitalize",
              activeTab === tab
                ? "border-primary text-primary"
                : "border-transparent text-muted-foreground hover:text-foreground"
            )}
          >
            {tab === "overview" ? (
              <BarChart3 className="h-3.5 w-3.5" />
            ) : (
              <CalendarCheck className="h-3.5 w-3.5" />
            )}
            {tab === "overview" ? "Overview" : "Advanced reports"}
          </button>
        ))}
      </div>

      {/* Overview tab */}
      {activeTab === "overview" && (
        isLoading ? (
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
            <MaintenancePulse summary={summary} />
            <OperationalSignals signals={signals} />
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <WorkOrdersStatusDistribution data={woStatus} />
              <AssetReadinessCard data={assetStatus} />
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2">
                <CostsOverTimeChart data={costsOverTime} />
              </div>
              <div className="lg:col-span-1">
                <CostsByTypeChart data={costsByType} />
              </div>
            </div>
          </div>
        )
      )}

      {/* Advanced reports tab */}
      {activeTab === "advanced" && (
        advancedLoading ? (
          <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[1,2,3,4].map((n) => <Skeleton key={n} className="h-20 w-full rounded-lg" />)}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {[1,2,3,4,5].map((n) => <Skeleton key={n} className="h-20 w-full rounded-lg" />)}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[1,2,3,4].map((n) => <Skeleton key={n} className="h-20 w-full rounded-lg" />)}
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {/* PM Compliance */}
            <section>
              <div className="flex items-center gap-2 mb-3">
                <CalendarCheck className="h-4 w-4 text-primary" />
                <h2 className="text-sm font-semibold">PM compliance</h2>
              </div>
              {pmCompliance ? (
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                  <KpiCard label="Compliance rate" value={`${pmCompliance.summary.complianceRate.toFixed(1)}%`} />
                  <KpiCard label="Scheduled" value={pmCompliance.summary.scheduledCount} />
                  <KpiCard label="Completed" value={pmCompliance.summary.completedCount} />
                  <KpiCard label="On time" value={pmCompliance.summary.completedOnTimeCount} />
                  <KpiCard label="Overdue" value={pmCompliance.summary.overdueCount} />
                </div>
              ) : (
                <EmptyState icon={CalendarCheck} title="No PM compliance data" description="Run scheduled work orders to see compliance metrics." />
              )}
            </section>

            {/* Technician productivity */}
            <section>
              <div className="flex items-center gap-2 mb-3">
                <Users className="h-4 w-4 text-primary" />
                <h2 className="text-sm font-semibold">Technician productivity</h2>
              </div>
              {techProductivity ? (
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                  <KpiCard label="On-time rate" value={`${techProductivity.summary.fleetOnTimeRate.toFixed(1)}%`} />
                  <KpiCard label="Technicians" value={techProductivity.summary.totalTechnicians} />
                  <KpiCard label="Hours logged" value={techProductivity.summary.totalHoursLogged.toFixed(1)} />
                  <KpiCard label="WOs completed" value={techProductivity.summary.totalWorkOrdersCompleted} />
                  <KpiCard label="Avg hrs / WO" value={techProductivity.summary.fleetAvgCompletionHours.toFixed(1)} />
                </div>
              ) : (
                <EmptyState icon={Users} title="No technician productivity data" description="Complete work orders with time tracking to see productivity metrics." />
              )}
            </section>

            {/* Cost summary */}
            <section>
              <div className="flex items-center gap-2 mb-3">
                <DollarSign className="h-4 w-4 text-primary" />
                <h2 className="text-sm font-semibold">Cost summary</h2>
              </div>
              {costSummary ? (
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                  <KpiCard label="Grand total" value={`$${costSummary.summary.grandTotalCost.toLocaleString()}`} />
                  <KpiCard label="Labor" value={`$${costSummary.summary.totalLaborCost.toLocaleString()}`} />
                  <KpiCard label="Parts" value={`$${costSummary.summary.totalPartsCost.toLocaleString()}`} />
                  <KpiCard label="Downtime" value={`$${costSummary.summary.totalDowntimeCost.toLocaleString()}`} />
                  <KpiCard label="Other" value={`$${costSummary.summary.totalOtherCost.toLocaleString()}`} />
                </div>
              ) : (
                <EmptyState icon={DollarSign} title="No cost data" description="Log labor, parts, and costs on work orders to see cost summary." />
              )}
            </section>
          </div>
        )
      )}
    </div>
  );
}

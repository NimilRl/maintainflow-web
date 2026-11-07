"use client";

import React from "react";
import {
  CheckCircle2,
  Clock,
  Activity,
  Layers,
  AlertOctagon,
  Calendar,
  ArrowRight,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
} from "recharts";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ErrorState } from "@/components/states/ErrorState";
import {
  DashboardKpiSkeleton,
  DashboardChartSkeleton,
  DashboardTableSkeleton,
} from "./DashboardSkeleton";
import { WidgetErrorBoundary } from "./WidgetErrorBoundary";
import { useManagerDashboard } from "../hooks/useManagerDashboard";
import { useIsMounted } from "../hooks/useIsMounted";
import { DashboardFilterState } from "../types";

const DAYS_OF_WEEK = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function ManagerDashboardView({ filters }: { filters: DashboardFilterState }) {
  const isMounted = useIsMounted();
  const { data, isLoading, isError, error, refetch } = useManagerDashboard(filters);

  if (isLoading) {
    return (
      <div className="space-y-6">
        <DashboardKpiSkeleton count={5} />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <DashboardChartSkeleton />
          <DashboardChartSkeleton />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <DashboardChartSkeleton />
          <DashboardChartSkeleton />
        </div>
      </div>
    );
  }

  if (isError || !data) {
    return (
      <ErrorState
        title="Failed to load Manager Dashboard"
        description={(error as Error)?.message || "Could not retrieve performance metrics"}
        onRetry={() => refetch()}
      />
    );
  }

  const {
    kpis,
    mttrMtbfTrend,
    topAssetsByDowntime,
    topAssetsByCost,
    technicianWorkload,
    failureHeatmap,
    upcomingScheduledMaintenance,
    overdueWorkOrders,
  } = data;

  // Build 7x24 heatmap matrix
  const heatmapMatrix: number[][] = Array.from({ length: 7 }, () => Array(24).fill(0));
  let maxHeat = 1;
  failureHeatmap.forEach((cell) => {
    if (cell.dayOfWeek >= 0 && cell.dayOfWeek < 7 && cell.hourOfDay >= 0 && cell.hourOfDay < 24) {
      heatmapMatrix[cell.dayOfWeek][cell.hourOfDay] = cell.incidentCount;
      if (cell.incidentCount > maxHeat) maxHeat = cell.incidentCount;
    }
  });

  return (
    <div className="space-y-6">
      {/* ─── 1. PERFORMANCE KPI CARDS ──────────────────────────────────────── */}
      <WidgetErrorBoundary title="Performance KPIs">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
        {/* PM Compliance */}
        <div className="rounded-xl border border-border bg-card p-4 space-y-1 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              PM Compliance
            </span>
            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
          </div>
          <div className="text-2xl font-bold tracking-tight text-emerald-600 dark:text-emerald-400">
            {kpis.pmComplianceRate}%
          </div>
          <div className="flex items-center justify-between text-[11px] text-muted-foreground">
            <span>Target: {kpis.pmComplianceTarget}%</span>
            <span
              className={
                kpis.pmComplianceRate >= kpis.pmComplianceTarget
                  ? "text-emerald-600 font-semibold"
                  : "text-amber-500 font-semibold"
              }
            >
              {kpis.pmComplianceRate >= kpis.pmComplianceTarget ? "On Track" : "Action Needed"}
            </span>
          </div>
        </div>

        {/* MTTR */}
        <div className="rounded-xl border border-border bg-card p-4 space-y-1 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              MTTR (Repair)
            </span>
            <Clock className="h-4 w-4 text-blue-500" />
          </div>
          <div className="text-2xl font-bold tracking-tight">{kpis.mttrHours}h</div>
          <p className="text-[11px] text-muted-foreground">Mean Time to Repair</p>
        </div>

        {/* MTBF */}
        <div className="rounded-xl border border-border bg-card p-4 space-y-1 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              MTBF (Between)
            </span>
            <Activity className="h-4 w-4 text-purple-500" />
          </div>
          <div className="text-2xl font-bold tracking-tight">{kpis.mtbfHours.toLocaleString()}h</div>
          <p className="text-[11px] text-muted-foreground">Operating hours per failure</p>
        </div>

        {/* Backlog Count */}
        <div className="rounded-xl border border-border bg-card p-4 space-y-1 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              WO Backlog
            </span>
            <Layers className="h-4 w-4 text-amber-500" />
          </div>
          <div className="text-2xl font-bold tracking-tight text-amber-600 dark:text-amber-400">
            {kpis.backlogCount.toLocaleString()}
          </div>
          <p className="text-[11px] text-muted-foreground">Active in queue</p>
        </div>

        {/* SLA Breaches / Overdue */}
        <div className="rounded-xl border border-border bg-card p-4 space-y-1 shadow-2xs col-span-2 sm:col-span-1">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              SLA Breaches
            </span>
            <AlertOctagon className="h-4 w-4 text-destructive" />
          </div>
          <div className="text-2xl font-bold tracking-tight text-destructive">
            {kpis.slaBreachesCount.toLocaleString()}
          </div>
          <p className="text-[11px] text-muted-foreground">Overdue resolution target</p>
        </div>
        </div>
      </WidgetErrorBoundary>

      {/* ─── 2. CHARTS LAYER 1: MTTR/MTBF TREND & TECHNICIAN WORKLOAD ────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* MTTR and MTBF Trailing Trend */}
        <WidgetErrorBoundary title="Reliability Trendlines">
          <div className="rounded-xl border border-border bg-card p-5 space-y-3 shadow-2xs">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-foreground">Reliability Trendlines</h3>
              <p className="text-xs text-muted-foreground">MTTR (hours) & MTBF (hours) progression</p>
            </div>
            <Badge variant="outline" className="text-[11px]">Trailing 6 Mo</Badge>
          </div>
          <div className="h-[280px] w-full pt-2">
            {isMounted ? (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={mttrMtbfTrend} margin={{ top: 10, right: 20, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} opacity={0.2} />
                <XAxis
                  dataKey="period"
                  tickLine={false}
                  axisLine={false}
                  tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }}
                />
                <YAxis
                  yAxisId="left"
                  tickLine={false}
                  axisLine={false}
                  tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }}
                  unit="h"
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "hsl(var(--card))",
                    borderColor: "hsl(var(--border))",
                    borderRadius: "0.5rem",
                    fontSize: "12px",
                  }}
                />
                <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }} />
                <Line
                  yAxisId="left"
                  type="monotone"
                  dataKey="mttrHours"
                  name="MTTR (Hours)"
                  stroke="#ef4444"
                  strokeWidth={2.5}
                  dot={{ r: 3 }}
                />
                <Line
                  yAxisId="left"
                  type="monotone"
                  dataKey="mtbfHours"
                  name="MTBF (Hours)"
                  stroke="#3b82f6"
                  strokeWidth={2.5}
                  dot={{ r: 3 }}
                />
              </LineChart>
            </ResponsiveContainer>
            ) : <div className="h-full" />}
          </div>
          </div>
        </WidgetErrorBoundary>

        {/* Technician Workload Distribution */}
        <WidgetErrorBoundary title="Technician Workload">
          <div className="rounded-xl border border-border bg-card p-5 space-y-3 shadow-2xs">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-foreground">Technician Workload Balance</h3>
              <p className="text-xs text-muted-foreground">Active assignments vs completed this week</p>
            </div>
            <Badge variant="outline" className="text-[11px]">Staffing Capacity</Badge>
          </div>
          <div className="h-[280px] w-full pt-2">
            {technicianWorkload.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-muted-foreground">
                No active technician assignments found
              </div>
            ) : isMounted ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={technicianWorkload} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} opacity={0.2} />
                  <XAxis
                    dataKey="name"
                    tickLine={false}
                    axisLine={false}
                    tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }}
                    interval={0}
                  />
                  <YAxis
                    tickLine={false}
                    axisLine={false}
                    tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }}
                    allowDecimals={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "hsl(var(--card))",
                      borderColor: "hsl(var(--border))",
                      borderRadius: "0.5rem",
                      fontSize: "12px",
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }} />
                  <Bar dataKey="open" name="Open" stackId="w" fill="#f59e0b" />
                  <Bar dataKey="inProgress" name="In Progress" stackId="w" fill="#3b82f6" />
                  <Bar dataKey="completedThisWeek" name="Completed This Week" stackId="w" fill="#10b981" />
                </BarChart>
              </ResponsiveContainer>
            ) : <div className="h-full" />}
          </div>
          </div>
        </WidgetErrorBoundary>
      </div>

      {/* ─── 3. CHARTS LAYER 2: TOP ASSETS BY DOWNTIME & COST ───────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top 10 Assets by Downtime */}
        <WidgetErrorBoundary title="Top Assets by Downtime">
          <div className="rounded-xl border border-border bg-card p-5 space-y-3 shadow-2xs">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-foreground">Top Assets by Downtime</h3>
              <p className="text-xs text-muted-foreground">Critical equipment causing highest lost production</p>
            </div>
            <Badge variant="outline" className="text-[11px]">Cumulative Hours</Badge>
          </div>
          <div className="h-[280px] w-full pt-2">
            {topAssetsByDowntime.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-muted-foreground">
                Zero equipment downtime events in observation window
              </div>
            ) : isMounted ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={topAssetsByDowntime}
                  layout="vertical"
                  margin={{ top: 10, right: 20, left: 10, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} opacity={0.2} />
                  <XAxis
                    type="number"
                    tickLine={false}
                    axisLine={false}
                    unit="h"
                    tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }}
                  />
                  <YAxis
                    type="category"
                    dataKey="assetName"
                    tickLine={false}
                    axisLine={false}
                    width={110}
                    tick={{ fontSize: 11, fill: "hsl(var(--foreground))" }}
                  />
                  <Tooltip
                    formatter={(val: any) => [`${val} hours`, "Downtime"]}
                    contentStyle={{
                      backgroundColor: "hsl(var(--card))",
                      borderColor: "hsl(var(--border))",
                      borderRadius: "0.5rem",
                      fontSize: "12px",
                    }}
                  />
                  <Bar dataKey="downtimeHours" fill="#ef4444" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : <div className="h-full" />}
          </div>
          </div>
        </WidgetErrorBoundary>

        {/* Top 10 Assets by Maintenance Cost */}
        <WidgetErrorBoundary title="Top Assets by Spend">
          <div className="rounded-xl border border-border bg-card p-5 space-y-3 shadow-2xs">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-foreground">Top Assets by Spend</h3>
              <p className="text-xs text-muted-foreground">Equipment with highest maintenance expenditures</p>
            </div>
            <Badge variant="outline" className="text-[11px]">Parts & Labor</Badge>
          </div>
          <div className="h-[280px] w-full pt-2">
            {topAssetsByCost.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-muted-foreground">
                No asset cost records in observation window
              </div>
            ) : isMounted ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={topAssetsByCost}
                  layout="vertical"
                  margin={{ top: 10, right: 20, left: 10, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} opacity={0.2} />
                  <XAxis
                    type="number"
                    tickLine={false}
                    axisLine={false}
                    tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }}
                    tickFormatter={(val) => `$${val >= 1000 ? `${(val / 1000).toFixed(0)}k` : val}`}
                  />
                  <YAxis
                    type="category"
                    dataKey="assetName"
                    tickLine={false}
                    axisLine={false}
                    width={110}
                    tick={{ fontSize: 11, fill: "hsl(var(--foreground))" }}
                  />
                  <Tooltip
                    formatter={(val: any) => [`$${Number(val).toLocaleString()}`, "Total Spend"]}
                    contentStyle={{
                      backgroundColor: "hsl(var(--card))",
                      borderColor: "hsl(var(--border))",
                      borderRadius: "0.5rem",
                      fontSize: "12px",
                    }}
                  />
                  <Bar dataKey="totalCost" fill="#f59e0b" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : <div className="h-full" />}
          </div>
          </div>
        </WidgetErrorBoundary>
      </div>

      {/* ─── 4. HEATMAP: FAILURES BY DAY OF WEEK & HOUR ─────────────────────── */}
      <WidgetErrorBoundary title="Incident Pattern Heatmap">
        <div className="rounded-xl border border-border bg-card p-4 sm:p-5 space-y-4 shadow-2xs">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-foreground">Incident Pattern Heatmap</h3>
            <p className="text-xs text-muted-foreground">Failures and emergency repairs by day and hour</p>
          </div>
          <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
            <span>Low</span>
            <div className="h-3 w-3 rounded-xs bg-muted" />
            <div className="h-3 w-3 rounded-xs bg-amber-200 dark:bg-amber-950" />
            <div className="h-3 w-3 rounded-xs bg-amber-400 dark:bg-amber-700" />
            <div className="h-3 w-3 rounded-xs bg-rose-500" />
            <span>High</span>
          </div>
        </div>

        {/* Heatmap Grid */}
        <div className="overflow-x-auto pb-2">
          <div className="min-w-[650px] space-y-1.5">
            {/* Hour Headers */}
            <div className="flex items-center pl-10 text-[9px] text-muted-foreground font-mono">
              {Array.from({ length: 24 }).map((_, h) => (
                <div key={h} className="flex-1 text-center">
                  {h % 3 === 0 ? `${h}h` : ""}
                </div>
              ))}
            </div>

            {/* Day rows */}
            {DAYS_OF_WEEK.map((dayName, dIdx) => (
              <div key={dayName} className="flex items-center gap-1">
                <span className="w-8 text-[11px] font-medium text-muted-foreground shrink-0">
                  {dayName}
                </span>
                <div className="flex-1 flex items-center gap-1">
                  {Array.from({ length: 24 }).map((_, h) => {
                    const count = heatmapMatrix[dIdx][h];
                    let bg = "bg-muted/50";
                    if (count > 0) {
                      const ratio = count / maxHeat;
                      if (ratio > 0.66) bg = "bg-rose-500 text-white font-bold";
                      else if (ratio > 0.33) bg = "bg-amber-400 dark:bg-amber-600 text-foreground";
                      else bg = "bg-amber-200 dark:bg-amber-900/60 text-foreground";
                    }

                    return (
                      <div
                        key={h}
                        className={`flex-1 h-6 rounded-xs flex items-center justify-center text-[9px] transition-colors ${bg}`}
                        title={`${dayName} at ${h}:00 - ${count} incident(s)`}
                      >
                        {count > 0 ? count : ""}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
        </div>
      </WidgetErrorBoundary>

      {/* ─── 5. TABLES LAYER: UPCOMING SCHEDULED PM & OVERDUE WORK ORDERS ──── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Upcoming Scheduled Maintenance Calendar/List */}
        <WidgetErrorBoundary title="Upcoming Scheduled Maintenance">
          <div className="rounded-xl border border-border bg-card p-4 sm:p-5 space-y-3 shadow-2xs flex flex-col">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-foreground">Upcoming Scheduled Maintenance</h3>
                <p className="text-xs text-muted-foreground">Next 30 days of planned preventative routines</p>
              </div>
              <Link href="/plans" className="text-xs text-primary hover:underline flex items-center gap-0.5">
                View PMs <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
            <div className="divide-y divide-border/60 overflow-y-auto max-h-[300px] pr-1">
              {upcomingScheduledMaintenance.length === 0 ? (
                <div className="py-8 text-center text-xs text-muted-foreground">
                  No scheduled maintenance in next 30 days
                </div>
              ) : (
                upcomingScheduledMaintenance.map((item) => (
                  <div key={item.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="min-w-0 space-y-0.5">
                      <div className="text-xs font-semibold text-foreground truncate">{item.title}</div>
                      <div className="text-[11px] text-muted-foreground flex items-center gap-2">
                        {item.assetName && <span>Asset: {item.assetName}</span>}
                        {item.assigneeName && <span>Tech: {item.assigneeName}</span>}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <Badge variant="outline" className="text-[10px]">
                        {new Date(item.scheduledDate).toLocaleDateString([], { month: "short", day: "numeric" })}
                      </Badge>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </WidgetErrorBoundary>

        {/* Overdue Work Orders Backlog Table */}
        <WidgetErrorBoundary title="Overdue Work Orders Backlog">
          <div className="rounded-xl border border-border bg-card p-4 sm:p-5 space-y-3 shadow-2xs flex flex-col">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-foreground">Overdue Work Orders Backlog</h3>
                <p className="text-xs text-muted-foreground">Tasks needing immediate supervisor escalation</p>
              </div>
              <Link
                href="/work-orders"
                className="text-xs text-primary hover:underline flex items-center gap-0.5"
              >
                All WOs <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
            <div className="divide-y divide-border/60 overflow-y-auto max-h-[300px] pr-1">
              {overdueWorkOrders.length === 0 ? (
                <div className="py-8 text-center text-xs text-muted-foreground">
                  Zero overdue work orders! All clear.
                </div>
              ) : (
                overdueWorkOrders.map((wo) => (
                  <div key={wo.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-[10px] text-muted-foreground font-semibold">
                          {wo.woNumber}
                        </span>
                        <span className="text-xs font-semibold text-foreground truncate">{wo.title}</span>
                      </div>
                      <div className="text-[11px] text-muted-foreground">
                        Assigned to: {wo.assigneeName || "Unassigned"}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Badge
                        variant="destructive"
                        className="text-[10px] font-semibold"
                      >
                        {wo.daysOverdue}d overdue
                      </Badge>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </WidgetErrorBoundary>
      </div>
    </div>
  );
}

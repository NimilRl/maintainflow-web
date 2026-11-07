"use client";

import React from "react";
import {
  Boxes,
  ClipboardList,
  AlertTriangle,
  Users,
  DollarSign,
  TrendingUp,
  TrendingDown,
  Clock,
  ArrowRight,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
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
import { EmptyState } from "@/components/states/EmptyState";
import {
  DashboardKpiSkeleton,
  DashboardChartSkeleton,
  DashboardTableSkeleton,
} from "./DashboardSkeleton";
import { WidgetErrorBoundary } from "./WidgetErrorBoundary";
import { useAdminDashboard } from "../hooks/useAdminDashboard";
import { useIsMounted } from "../hooks/useIsMounted";
import { DashboardFilterState } from "../types";

const ASSET_STATUS_COLORS: Record<string, string> = {
  online: "#10b981", // Emerald
  offline_planned: "#f59e0b", // Amber
  offline_unplanned: "#ef4444", // Rose
  decommissioned: "#64748b", // Slate
};

const WO_TYPE_COLORS = {
  corrective: "#3b82f6", // Blue
  preventive: "#10b981", // Emerald
  emergency: "#ef4444", // Red
  inspection: "#8b5cf6", // Purple
  other: "#94a3b8", // Gray
};

export function AdminDashboardView({ filters }: { filters: DashboardFilterState }) {
  const isMounted = useIsMounted();
  const { data, isLoading, isError, error, refetch } = useAdminDashboard(filters);

  if (isLoading) {
    return (
      <div className="space-y-6">
        <DashboardKpiSkeleton count={5} />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <DashboardChartSkeleton />
          <DashboardChartSkeleton />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <DashboardChartSkeleton />
          <DashboardTableSkeleton rows={5} />
        </div>
      </div>
    );
  }

  if (isError || !data) {
    return (
      <ErrorState
        title="Failed to load Admin Dashboard"
        description={(error as Error)?.message || "Could not retrieve operational metrics"}
        onRetry={() => refetch()}
      />
    );
  }

  const { kpis, createdVsCompleted, workOrdersByType, assetStatus, costBySite, recentActivity } = data;

  const totalAssetCount = assetStatus.reduce((acc, curr) => acc + curr.count, 0);

  return (
    <div className="space-y-6">
      {/* ─── 1. TOP KPI CARDS ────────────────────────────────────────────── */}
      <WidgetErrorBoundary title="Operational KPIs">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
        {/* Total Assets */}
        <div className="rounded-xl border border-border bg-card p-4 space-y-1 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Total Assets
            </span>
            <Boxes className="h-4 w-4 text-primary" />
          </div>
          <div className="text-2xl font-bold tracking-tight">{kpis.totalAssets.toLocaleString()}</div>
          <p className="text-[11px] text-muted-foreground">Registered in system</p>
        </div>

        {/* Open Work Orders */}
        <div className="rounded-xl border border-border bg-card p-4 space-y-1 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Open Work Orders
            </span>
            <ClipboardList className="h-4 w-4 text-blue-500" />
          </div>
          <div className="text-2xl font-bold tracking-tight text-blue-600 dark:text-blue-400">
            {kpis.openWorkOrders.toLocaleString()}
          </div>
          <p className="text-[11px] text-muted-foreground">Pending execution</p>
        </div>

        {/* Overdue Percentage */}
        <div className="rounded-xl border border-border bg-card p-4 space-y-1 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Overdue Rate
            </span>
            <AlertTriangle
              className={`h-4 w-4 ${kpis.overduePercentage > 15 ? "text-destructive" : "text-amber-500"}`}
            />
          </div>
          <div
            className={`text-2xl font-bold tracking-tight ${
              kpis.overduePercentage > 15 ? "text-destructive" : "text-amber-500"
            }`}
          >
            {kpis.overduePercentage}%
          </div>
          <p className="text-[11px] text-muted-foreground">Of active work orders</p>
        </div>

        {/* Active Users */}
        <div className="rounded-xl border border-border bg-card p-4 space-y-1 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Active Users
            </span>
            <Users className="h-4 w-4 text-emerald-500" />
          </div>
          <div className="text-2xl font-bold tracking-tight">{kpis.activeUsers.toLocaleString()}</div>
          <p className="text-[11px] text-muted-foreground">Technicians & managers</p>
        </div>

        {/* Total Maintenance Cost */}
        <div className="rounded-xl border border-border bg-card p-4 space-y-1 shadow-2xs col-span-2 sm:col-span-1">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Maintenance Spend
            </span>
            <DollarSign className="h-4 w-4 text-emerald-500" />
          </div>
          <div className="text-2xl font-bold tracking-tight">
            ${kpis.totalMaintenanceCost.toLocaleString(undefined, { minimumFractionDigits: 2 })}
          </div>
          <div className="flex items-center gap-1 text-[11px]">
            {kpis.costTrendPercentage >= 0 ? (
              <span className="flex items-center text-amber-600 dark:text-amber-400 font-medium">
                <TrendingUp className="h-3 w-3 mr-0.5" />+{kpis.costTrendPercentage}%
              </span>
            ) : (
              <span className="flex items-center text-emerald-600 dark:text-emerald-400 font-medium">
                <TrendingDown className="h-3 w-3 mr-0.5" />
                {kpis.costTrendPercentage}%
              </span>
            )}
            <span className="text-muted-foreground">vs prev period</span>
          </div>
        </div>
      </div>
    </WidgetErrorBoundary>

      {/* ─── 2. CHARTS LAYER 1: CREATED VS COMPLETED & WORK ORDERS BY TYPE ─ */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Created vs Completed Area Chart */}
        <WidgetErrorBoundary title="Throughput Velocity">
          <div className="rounded-xl border border-border bg-card p-4 sm:p-5 space-y-3 shadow-2xs">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-foreground">Throughput Velocity</h3>
              <p className="text-xs text-muted-foreground">Work orders created vs completed</p>
            </div>
            <Badge variant="outline" className="text-[11px]">Daily Snapshot</Badge>
          </div>
          <div className="h-[280px] w-full pt-2">
            {createdVsCompleted.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-muted-foreground">
                No activity data recorded in selected window
              </div>
            ) : isMounted ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={createdVsCompleted} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="createdGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.0} />
                    </linearGradient>
                    <linearGradient id="completedGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} opacity={0.2} />
                  <XAxis
                    dataKey="date"
                    tickLine={false}
                    axisLine={false}
                    tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }}
                    tickFormatter={(val) => val.slice(5)} // MM-DD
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
                  <Area
                    type="monotone"
                    dataKey="created"
                    name="Created"
                    stroke="#3b82f6"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#createdGrad)"
                  />
                  <Area
                    type="monotone"
                    dataKey="completed"
                    name="Completed"
                    stroke="#10b981"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#completedGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : <div className="h-full" />}
          </div>
        </div>
      </WidgetErrorBoundary>

      {/* Work Orders by Type Stacked Bar Chart */}
      <WidgetErrorBoundary title="Work Orders by Category">
        <div className="rounded-xl border border-border bg-card p-4 sm:p-5 space-y-3 shadow-2xs">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-foreground">Work Orders by Maintenance Type</h3>
              <p className="text-xs text-muted-foreground">Monthly distribution across categories</p>
            </div>
            <Badge variant="outline" className="text-[11px]">Trailing 6 Mo</Badge>
          </div>
          <div className="h-[280px] w-full pt-2">
            {isMounted ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={workOrdersByType} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} opacity={0.2} />
                <XAxis
                  dataKey="month"
                  tickLine={false}
                  axisLine={false}
                  tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }}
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
                <Bar dataKey="preventive" name="Preventive" stackId="a" fill={WO_TYPE_COLORS.preventive} />
                <Bar dataKey="corrective" name="Corrective" stackId="a" fill={WO_TYPE_COLORS.corrective} />
                <Bar dataKey="emergency" name="Emergency" stackId="a" fill={WO_TYPE_COLORS.emergency} />
                <Bar dataKey="inspection" name="Inspection" stackId="a" fill={WO_TYPE_COLORS.inspection} />
              </BarChart>
            </ResponsiveContainer>
            ) : <div className="h-full" />}
          </div>
        </div>
      </WidgetErrorBoundary>
    </div>

    {/* ─── 3. CHARTS LAYER 2: ASSET STATUS, SPEND BY SITE & AUDIT TABLE ─ */}
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      {/* Asset Status Distribution Donut */}
      <WidgetErrorBoundary title="Asset Fleet Health">
        <div className="rounded-xl border border-border bg-card p-4 sm:p-5 space-y-3 shadow-2xs flex flex-col">
          <div>
            <h3 className="text-sm font-semibold text-foreground">Asset Fleet Health</h3>
            <p className="text-xs text-muted-foreground">Current equipment operational status</p>
          </div>
          <div className="h-[260px] w-full relative flex items-center justify-center">
            {assetStatus.length === 0 ? (
              <div className="text-xs text-muted-foreground">No assets found</div>
            ) : isMounted ? (
              <>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={assetStatus}
                      dataKey="count"
                      nameKey="status"
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={85}
                      paddingAngle={3}
                    >
                      {assetStatus.map((entry, index) => (
                        <Cell
                          key={`cell-${index}`}
                          fill={ASSET_STATUS_COLORS[entry.status] || "#94a3b8"}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "hsl(var(--card))",
                        borderColor: "hsl(var(--border))",
                        borderRadius: "0.5rem",
                        fontSize: "12px",
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: "11px", paddingTop: "4px" }} />
                  </PieChart>
                </ResponsiveContainer>
                {/* Center Summary */}
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none pb-6">
                  <span className="text-2xl font-bold text-foreground">{totalAssetCount}</span>
                  <span className="text-[10px] text-muted-foreground uppercase tracking-wider">Total</span>
                </div>
              </>
            ) : <div className="h-full" />}
          </div>
        </div>
      </WidgetErrorBoundary>

      {/* Maintenance Cost by Site */}
      <WidgetErrorBoundary title="Spend by Facility">
        <div className="rounded-xl border border-border bg-card p-4 sm:p-5 space-y-3 shadow-2xs flex flex-col">
          <div>
            <h3 className="text-sm font-semibold text-foreground">Spend by Facility</h3>
            <p className="text-xs text-muted-foreground">Maintenance cost distribution across sites</p>
          </div>
          <div className="h-[260px] w-full pt-2">
            {costBySite.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-muted-foreground">
                No facility cost ledger entries recorded
              </div>
            ) : isMounted ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={costBySite} layout="vertical" margin={{ top: 10, right: 15, left: 10, bottom: 0 }}>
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
                    dataKey="siteName"
                    tickLine={false}
                    axisLine={false}
                    width={80}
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
                  <Bar dataKey="totalCost" fill="#10b981" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : <div className="h-full" />}
          </div>
        </div>
      </WidgetErrorBoundary>

      {/* Recent Audit & System Activity Table */}
      <WidgetErrorBoundary title="Recent Audit Activity">
        <div className="rounded-xl border border-border bg-card p-4 sm:p-5 space-y-3 shadow-2xs flex flex-col">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-foreground">Recent Audit Activity</h3>
              <p className="text-xs text-muted-foreground">Latest user actions & transitions</p>
            </div>
            <Link
              href="/audit-log"
              className="text-xs text-primary hover:underline flex items-center gap-0.5"
            >
              View all <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
          <div className="divide-y divide-border/60 overflow-y-auto max-h-[260px] pr-1">
            {recentActivity.length === 0 ? (
              <div className="py-8 text-center text-xs text-muted-foreground">No recent activity</div>
            ) : (
              recentActivity.map((act) => (
                <div key={act.id} className="py-2.5 flex items-start gap-2.5">
                  <Avatar className="h-7 w-7 mt-0.5">
                    <AvatarImage src={act.userAvatar || undefined} />
                    <AvatarFallback className="text-[10px]">
                      {act.userName.slice(0, 2).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-medium text-foreground truncate">
                      {act.userName}
                    </div>
                    <div className="text-[11px] text-muted-foreground truncate">
                      <span className="font-semibold text-foreground/80">{act.action}</span> on{" "}
                      <span className="text-primary">{act.entityType}</span>
                    </div>
                  </div>
                  <span className="text-[10px] text-muted-foreground shrink-0 flex items-center gap-1">
                    <Clock className="h-2.5 w-2.5" />
                    {new Date(act.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                  </span>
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

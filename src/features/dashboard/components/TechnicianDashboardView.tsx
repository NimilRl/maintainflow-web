"use client";

import React, { useState } from "react";
import {
  ClipboardList,
  Calendar,
  AlertTriangle,
  CheckCircle2,
  Play,
  Check,
  MapPin,
  Boxes,
  ArrowRight,
  Sparkles,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
} from "recharts";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ErrorState } from "@/components/states/ErrorState";
import {
  DashboardKpiSkeleton,
  DashboardChartSkeleton,
  DashboardTableSkeleton,
} from "./DashboardSkeleton";
import { WidgetErrorBoundary } from "./WidgetErrorBoundary";
import {
  useTechnicianDashboard,
  useQuickUpdateWorkOrderStatus,
} from "../hooks/useTechnicianDashboard";
import { useIsMounted } from "../hooks/useIsMounted";

const PRIORITY_BADGES: Record<string, { label: string; className: string }> = {
  high: { label: "High", className: "bg-red-500/10 text-red-600 border-red-500/20" },
  medium: { label: "Medium", className: "bg-amber-500/10 text-amber-600 border-amber-500/20" },
  low: { label: "Low", className: "bg-blue-500/10 text-blue-600 border-blue-500/20" },
  none: { label: "None", className: "bg-muted text-muted-foreground border-border" },
};

export function TechnicianDashboardView({ technicianIdOverride }: { technicianIdOverride?: string }) {
  const isMounted = useIsMounted();
  const { data, isLoading, isError, error, refetch } = useTechnicianDashboard(technicianIdOverride);
  const updateStatusMutation = useQuickUpdateWorkOrderStatus();
  const [updatingWoId, setUpdatingWoId] = useState<string | null>(null);

  if (isLoading) {
    return (
      <div className="space-y-6">
        <DashboardKpiSkeleton count={4} />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <DashboardTableSkeleton rows={6} />
          </div>
          <div className="space-y-6">
            <DashboardChartSkeleton height="h-[160px]" />
            <DashboardTableSkeleton rows={4} />
          </div>
        </div>
      </div>
    );
  }

  if (isError || !data) {
    return (
      <ErrorState
        title="Failed to load Technician Dashboard"
        description={(error as Error)?.message || "Could not retrieve assigned tasks"}
        onRetry={() => refetch()}
      />
    );
  }

  const { kpis, tasks, completedTrend, upcomingPms, lowStockPartsForAssignedWork } = data;

  const handleQuickStatus = async (woId: string, currentStatus: string) => {
    setUpdatingWoId(woId);
    try {
      const nextStatus = currentStatus === "open" ? "in_progress" : "complete";
      await updateStatusMutation.mutateAsync({ id: woId, status: nextStatus });
    } finally {
      setUpdatingWoId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* ─── 1. TOP MOBILE-FRIENDLY KPI CARDS ──────────────────────────────── */}
      <WidgetErrorBoundary title="KPI Summary">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
          {/* Open Tasks */}
          <div className="rounded-xl border border-border bg-card p-4 space-y-1 shadow-2xs">
            <div className="flex items-center justify-between">
              <span className="text-[10px] sm:text-xs font-semibold text-muted-foreground uppercase tracking-wider truncate">
                My Open Tasks
              </span>
              <ClipboardList className="h-4 w-4 text-blue-500 shrink-0" />
            </div>
            <div className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">{kpis.myOpenTasks}</div>
            <p className="text-[11px] text-muted-foreground">Ready to start</p>
          </div>

          {/* Due Today */}
          <div className="rounded-xl border border-border bg-card p-4 space-y-1 shadow-2xs">
            <div className="flex items-center justify-between">
              <span className="text-[10px] sm:text-xs font-semibold text-muted-foreground uppercase tracking-wider truncate">
                Due Today
              </span>
              <Calendar className="h-4 w-4 text-amber-500 shrink-0" />
            </div>
            <div className="text-2xl sm:text-3xl font-bold tracking-tight text-amber-600 dark:text-amber-400">
              {kpis.dueToday}
            </div>
            <p className="text-[11px] text-muted-foreground">Requires attention today</p>
          </div>

          {/* Overdue */}
          <div className="rounded-xl border border-border bg-card p-4 space-y-1 shadow-2xs">
            <div className="flex items-center justify-between">
              <span className="text-[10px] sm:text-xs font-semibold text-muted-foreground uppercase tracking-wider truncate">
                Overdue
              </span>
              <AlertTriangle
                className={`h-4 w-4 shrink-0 ${kpis.overdue > 0 ? "text-destructive" : "text-muted-foreground"}`}
              />
            </div>
            <div
              className={`text-2xl sm:text-3xl font-bold tracking-tight ${
                kpis.overdue > 0 ? "text-destructive" : "text-foreground"
              }`}
            >
              {kpis.overdue}
            </div>
            <p className="text-[11px] text-muted-foreground">Past scheduled due date</p>
          </div>

          {/* Completed This Week */}
          <div className="rounded-xl border border-border bg-card p-4 space-y-1 shadow-2xs">
            <div className="flex items-center justify-between">
              <span className="text-[10px] sm:text-xs font-semibold text-muted-foreground uppercase tracking-wider truncate">
                Completed
              </span>
              <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
            </div>
            <div className="text-2xl sm:text-3xl font-bold tracking-tight text-emerald-600 dark:text-emerald-400">
              {kpis.completedThisWeek}
            </div>
            <p className="text-[11px] text-muted-foreground">Finished this week</p>
          </div>
        </div>
      </WidgetErrorBoundary>

      {/* ─── 2. MAIN WORKSPACE: PRIORITIZED TASKS & SIDEBAR ─────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column (2/3): Prioritized Actionable Task List */}
        <div className="lg:col-span-2 space-y-4">
          <WidgetErrorBoundary title="Actionable Work Orders">
            <div className="rounded-xl border border-border bg-card p-4 sm:p-5 space-y-4 shadow-2xs">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-foreground">Actionable Work Orders</h3>
                  <p className="text-xs text-muted-foreground">Prioritized by urgency and schedule</p>
                </div>
                <Badge variant="outline" className="text-xs">
                  {tasks.length} Assigned
                </Badge>
              </div>

              {tasks.length === 0 ? (
                <div className="py-12 text-center space-y-2">
                  <CheckCircle2 className="h-10 w-10 text-emerald-500 mx-auto" />
                  <h4 className="text-sm font-medium text-foreground">All tasks completed!</h4>
                  <p className="text-xs text-muted-foreground">No active work orders currently assigned.</p>
                </div>
              ) : (
                <div className="divide-y divide-border/60">
                  {tasks.map((task) => {
                    const priorityConfig = PRIORITY_BADGES[task.priority] || PRIORITY_BADGES.none;
                    const isUpdating = updatingWoId === task.id;

                    const isOverdue = task.dueDate && new Date(task.dueDate) < new Date();

                    return (
                      <div
                        key={task.id}
                        className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="space-y-1.5 min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-mono text-xs font-semibold text-primary">
                              {task.woNumber}
                            </span>
                            <span className={`px-2 py-0.5 text-[10px] font-semibold rounded-full border ${priorityConfig.className}`}>
                              {priorityConfig.label}
                            </span>
                            {task.status === "in_progress" ? (
                              <Badge variant="secondary" className="text-[10px] bg-blue-500/10 text-blue-600">
                                In Progress
                              </Badge>
                            ) : (
                              <Badge variant="outline" className="text-[10px]">
                                Open
                              </Badge>
                            )}
                            {isOverdue && (
                              <Badge variant="destructive" className="text-[10px]">
                                Overdue
                              </Badge>
                            )}
                          </div>

                          <Link
                            href={`/work-orders/${task.id}`}
                            className="text-sm font-semibold text-foreground hover:text-primary transition-colors block truncate"
                          >
                            {task.title}
                          </Link>

                          <div className="flex items-center gap-3 sm:gap-4 text-xs text-muted-foreground flex-wrap">
                            {task.assetName && (
                              <span className="flex items-center gap-1">
                                <Boxes className="h-3 w-3" />
                                {task.assetName}
                              </span>
                            )}
                            {task.locationName && (
                              <span className="flex items-center gap-1">
                                <MapPin className="h-3 w-3" />
                                {task.locationName}
                              </span>
                            )}
                            {task.dueDate && (
                              <span className="flex items-center gap-1">
                                <Calendar className="h-3 w-3" />
                                {new Date(task.dueDate).toLocaleDateString([], { month: "short", day: "numeric" })}
                              </span>
                            )}
                          </div>
                        </div>

                        {/* One-Tap Action Button (min 44px touch target on mobile) */}
                        <div className="flex items-center gap-2 shrink-0 self-stretch sm:self-center w-full sm:w-auto">
                          {task.status === "open" && (
                            <Button
                              size="sm"
                              onClick={() => handleQuickStatus(task.id, task.status)}
                              disabled={isUpdating}
                              className="min-h-[44px] w-full sm:w-auto px-4 text-xs font-medium gap-1.5 bg-blue-600 hover:bg-blue-700 text-white min-w-[100px]"
                            >
                              <Play className="h-3.5 w-3.5 fill-current" />
                              {isUpdating ? "Starting..." : "Start Task"}
                            </Button>
                          )}
                          {task.status === "in_progress" && (
                            <Button
                              size="sm"
                              onClick={() => handleQuickStatus(task.id, task.status)}
                              disabled={isUpdating}
                              className="min-h-[44px] w-full sm:w-auto px-4 text-xs font-medium gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white min-w-[100px]"
                            >
                              <Check className="h-4 w-4" />
                              {isUpdating ? "Saving..." : "Complete"}
                            </Button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </WidgetErrorBoundary>
        </div>

        {/* Right Column (1/3): Velocity Sparkline, PM Checklist & Low-Stock Alerts */}
        <div className="space-y-6">
          {/* 7-Day Completion Velocity Sparkline */}
          <WidgetErrorBoundary title="Completion Velocity">
            <div className="rounded-xl border border-border bg-card p-4 space-y-2 shadow-2xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-foreground">7-Day Completion Velocity</span>
                <Sparkles className="h-3.5 w-3.5 text-primary" />
              </div>
              <p className="text-[11px] text-muted-foreground">Daily work orders finished</p>
              <div className="h-[120px] w-full pt-2">
                {isMounted ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={completedTrend} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
                    <XAxis
                      dataKey="date"
                      tickLine={false}
                      axisLine={false}
                      tick={{ fontSize: 9, fill: "hsl(var(--muted-foreground))" }}
                      tickFormatter={(val) => val.slice(8)} // Day only (DD)
                    />
                    <YAxis
                      tickLine={false}
                      axisLine={false}
                      tick={{ fontSize: 9, fill: "hsl(var(--muted-foreground))" }}
                      allowDecimals={false}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "hsl(var(--card))",
                        borderColor: "hsl(var(--border))",
                        borderRadius: "0.375rem",
                        fontSize: "11px",
                      }}
                    />
                    <Bar dataKey="count" name="Completed" fill="#10b981" radius={[3, 3, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
                ) : <div className="h-full" />}
              </div>
            </div>
          </WidgetErrorBoundary>

          {/* Low Stock Parts Warning Card */}
          {lowStockPartsForAssignedWork.length > 0 && (
            <WidgetErrorBoundary title="Low-Stock Parts">
              <div className="rounded-xl border border-amber-500/30 bg-amber-50/40 dark:bg-amber-950/20 p-4 space-y-3 shadow-2xs">
                <div className="flex items-center gap-2 text-amber-700 dark:text-amber-400">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  <span className="text-xs font-semibold">Low-Stock Spare Parts Alert</span>
                </div>
                <p className="text-[11px] text-muted-foreground">
                  Parts needed for your active work orders are low or depleted in inventory:
                </p>
                <div className="divide-y divide-amber-200/50 dark:divide-amber-800/30">
                  {lowStockPartsForAssignedWork.map((part) => (
                    <div key={part.partId} className="py-2 flex items-center justify-between text-xs">
                      <div>
                        <div className="font-medium text-foreground">{part.partName}</div>
                        <div className="text-[10px] text-muted-foreground font-mono">
                          {part.workOrderNumber} {part.sku ? `• SKU: ${part.sku}` : ""}
                        </div>
                      </div>
                      <Badge variant="destructive" className="text-[10px]">
                        {part.quantityOnHand} left (min: {part.minimumQuantity})
                      </Badge>
                    </div>
                  ))}
                </div>
              </div>
            </WidgetErrorBoundary>
          )}

          {/* Upcoming PM Checklist */}
          <WidgetErrorBoundary title="Upcoming PM Checklist">
            <div className="rounded-xl border border-border bg-card p-4 space-y-3 shadow-2xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-foreground">Upcoming PM Checklist</span>
                <Badge variant="outline" className="text-[10px]">Next 7 Days</Badge>
              </div>
              <div className="divide-y divide-border/60">
                {upcomingPms.length === 0 ? (
                  <div className="py-4 text-center text-xs text-muted-foreground">
                    No upcoming PM routines scheduled this week
                  </div>
                ) : (
                  upcomingPms.map((pm) => (
                    <div key={pm.id} className="py-2.5 flex items-start gap-2.5">
                      <div className="h-4 w-4 rounded border border-border mt-0.5 flex items-center justify-center shrink-0">
                        <div className="h-2 w-2 rounded-xs bg-muted-foreground/30" />
                      </div>
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="text-xs font-medium text-foreground truncate">{pm.title}</div>
                        <div className="text-[10px] text-muted-foreground">
                          {pm.assetName || "Unassigned asset"} •{" "}
                          {new Date(pm.nextRunAt).toLocaleDateString([], { month: "short", day: "numeric" })}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </WidgetErrorBoundary>
        </div>
      </div>
    </div>
  );
}

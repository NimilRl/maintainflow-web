/**
 * @file WorkOrderWorkloadView.tsx
 * @description Master Workload View component for CMMS Work Orders.
 * Displays capacity vs. assigned work per technician across week or month periods,
 * row/column totals, utilization heat indicators, "Unassigned" row, and live reassignment.
 */
"use client";

import React, { useState, useMemo } from "react";
import { Users, Info, FilterX, AlertTriangle } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { ErrorState } from "@/components/states/ErrorState";
import { EmptyState } from "@/components/states/EmptyState";
import { ACCESS_COPY } from "@/features/auth/accessCopy";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import type { WorkOrderSummary } from "../../types";
import { useUsers } from "@/features/users/hooks/useUsers";
import { useRescheduleWorkOrder } from "../../hooks/useRescheduleWorkOrder";
import {
  workOrdersControllerAssign,
  getWorkOrdersControllerFindAllQueryKey,
} from "@/lib/api/generated/work-orders/work-orders";
import {
  WorkloadPeriod,
  WorkloadCellData,
  computeWorkloadMatrix,
  navigateWorkloadDate,
  getUtilizationStyles,
} from "./workloadUtils";
import { WorkloadHeader } from "./WorkloadHeader";
import { WorkloadCell } from "./WorkloadCell";
import { WorkloadCellDrawer } from "./WorkloadCellDrawer";
import { UnscheduledWorkOrdersDrawer } from "../calendar/UnscheduledWorkOrdersDrawer";

export interface WorkOrderWorkloadViewProps {
  workOrders: WorkOrderSummary[];
  isLoading?: boolean;
  isError?: boolean;
  error?: unknown;
  onRetry?: () => void;
  onSelectWorkOrder: (workOrder: WorkOrderSummary) => void;
  onEditWorkOrder?: (workOrder: WorkOrderSummary) => void;
  currentDate: Date;
  onDateChange: (date: Date) => void;
  period?: WorkloadPeriod;
  onPeriodChange?: (period: WorkloadPeriod) => void;
  hasActiveFilters?: boolean;
  onResetFilters?: () => void;
  onCreateWorkOrder?: () => void;
  className?: string;
}

export function WorkOrderWorkloadView({
  workOrders,
  isLoading = false,
  isError = false,
  error,
  onRetry,
  onSelectWorkOrder,
  onEditWorkOrder,
  currentDate,
  onDateChange,
  period: controlledPeriod,
  onPeriodChange: setControlledPeriod,
  hasActiveFilters = false,
  onResetFilters,
  onCreateWorkOrder,
  className = "",
}: WorkOrderWorkloadViewProps) {
  const [internalPeriod, setInternalPeriod] = useState<WorkloadPeriod>("week");
  const [unscheduledOpen, setUnscheduledOpen] = useState(false);
  const period = controlledPeriod || internalPeriod;
  const setPeriod = setControlledPeriod || setInternalPeriod;

  const unscheduledWorkOrders = useMemo(() => {
    return workOrders.filter((wo) => !wo.dueDate && !wo.startDate);
  }, [workOrders]);

  const { reschedule } = useRescheduleWorkOrder();

  const handleReschedule = async (workOrderId: string, targetDate: Date) => {
    await reschedule({
      workOrderId,
      newDueDate: targetDate.toISOString(),
    });
  };

  // Selected cell for drawer inspection
  const [selectedCellInfo, setSelectedCellInfo] = useState<{
    cell: WorkloadCellData;
    technicianName: string;
    technicianId: string;
  } | null>(null);

  // Fetch known users/technicians to populate all teammate rows even if they have 0 assignments
  const { users } = useUsers({ pageSize: 50 });
  const knownTechnicians = useMemo(() => {
    return (users || []).map((u) => ({
      id: u.id,
      name: `${u.firstName || ""} ${u.lastName || ""}`.trim() || u.email,
      email: u.email,
    }));
  }, [users]);

  // Compute workload aggregation matrix
  const matrix = useMemo(() => {
    return computeWorkloadMatrix(workOrders, knownTechnicians, period, currentDate);
  }, [workOrders, knownTechnicians, period, currentDate]);

  const queryClient = useQueryClient();

  const handleNavigate = (direction: "prev" | "next" | "today") => {
    const nextDate = navigateWorkloadDate(currentDate, period, direction);
    onDateChange(nextDate);
  };

  // Reassignment mutation using POST /api/v1/work-orders/{id}/assign
  const handleReassign = async (workOrderId: string, newUserId: string) => {
    try {
      await workOrdersControllerAssign(workOrderId, {
        userIds: [newUserId],
      });
      await queryClient.invalidateQueries({
        queryKey: getWorkOrdersControllerFindAllQueryKey(),
      });
      toast.success("Work order reassigned successfully");
      // Close drawer after reassign
      setSelectedCellInfo(null);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Failed to reassign work order";
      toast.error(message);
    }
  };

  // ── 1. Error State ─────────────────────────────────────────────
  if (isError) {
    return (
      <ErrorState
        title="Failed to load workload data"
        message={
          error instanceof Error
            ? error.message
            : "Could not retrieve maintenance assignments for the selected period. Please retry."
        }
        onRetry={onRetry}
      />
    );
  }

  // ── 2. Loading State ───────────────────────────────────────────
  if (isLoading) {
    return (
      <div className="space-y-3">
        <div className="h-14 bg-card border border-border rounded-xl p-3 flex items-center justify-between">
          <Skeleton className="h-8 w-44" />
          <Skeleton className="h-8 w-48" />
        </div>
        <div className="border border-border rounded-xl bg-card overflow-hidden p-3 space-y-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-16 w-full rounded-lg" />
          ))}
        </div>
      </div>
    );
  }

  // ── 3. Empty State ─────────────────────────────────────────────
  if (!isLoading && workOrders.length === 0) {
    if (hasActiveFilters) {
      return (
        <EmptyState
          icon={FilterX}
          title="No work orders match your filters"
          description="None of your filtered work orders have assignments or scheduled dates. Try loosening your filters."
          actionLabel="Reset filters"
          onAction={onResetFilters}
        />
      );
    }

    return (
      <EmptyState
        icon={Users}
        title="No work orders recorded"
        description={
          onCreateWorkOrder
            ? "There are currently no maintenance work orders recorded in this facility. Create your first work order to evaluate technician workloads."
            : ACCESS_COPY.workOrders.emptyNoCreate
        }
        actionLabel="New work order"
        onAction={onCreateWorkOrder}
      />
    );
  }

  // ── 4. Success / Interactive Matrix ────────────────────────────
  return (
    <div className={`space-y-3 ${className}`}>
      {/* Workload Toolbar */}
      <WorkloadHeader
        currentDate={currentDate}
        period={period}
        onNavigate={handleNavigate}
        onPeriodChange={setPeriod}
      />

      {/* Aggregation Limitation Notice */}
      <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-muted/40 border border-border/60 text-xs text-muted-foreground">
        <Info className="w-3.5 h-3.5 shrink-0 text-muted-foreground" />
        <span>
          Aggregated client-side from visible range records ({matrix.grandTotalWorkOrders} work orders, {matrix.grandTotalHours}h total estimated labor). Server-side grouping endpoint deferred per API spec.
        </span>
      </div>

      {/* Unscheduled Work Orders Banner */}
      {unscheduledWorkOrders.length > 0 && (
        <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-500 shadow-2xs">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 text-amber-500" />
            <span>
              <strong>
                {unscheduledWorkOrders.length} work order
                {unscheduledWorkOrders.length > 1 ? "s" : ""}
              </strong>{" "}
              {unscheduledWorkOrders.length > 1 ? "have" : "has"} no scheduled due date and cannot be placed on the technician timeline.
            </span>
          </div>

          <Button
            variant="ghost"
            size="xs"
            onClick={() => setUnscheduledOpen(true)}
            className="h-6 px-2 text-xs font-semibold text-amber-500 hover:text-amber-400 hover:bg-amber-500/20 cursor-pointer shrink-0"
          >
            View & Schedule ({unscheduledWorkOrders.length})
          </Button>
        </div>
      )}

      {/* Matrix Table Container */}
      <div className="border border-border rounded-xl bg-card overflow-x-auto shadow-2xs scroll-thin">
        <table className="w-full text-left border-collapse min-w-[760px]">
          {/* Column Headers */}
          <thead>
            <tr className="border-b border-border bg-muted/40">
              <th className="py-2.5 px-3.5 text-xs font-semibold text-foreground w-[200px] sticky left-0 bg-muted/90 backdrop-blur-xs z-10 border-r border-border">
                Technician / Team
              </th>

              {matrix.columns.map((col) => (
                <th
                  key={col.key}
                  className="py-2.5 px-2 text-center border-r border-border/60 min-w-[100px]"
                >
                  <span className="text-[11px] uppercase font-semibold text-muted-foreground block tracking-wider">
                    {col.label}
                  </span>
                  <span className="text-xs font-mono font-medium text-foreground tabular-nums">
                    {col.subLabel}
                  </span>
                </th>
              ))}

              <th className="py-2.5 px-3 text-center text-xs font-semibold text-foreground w-[120px]">
                Total / Capacity
              </th>
            </tr>
          </thead>

          {/* Rows Body */}
          <tbody className="divide-y divide-border/60">
            {matrix.rows.map((row) => {
              const isUnassigned = row.userId === "unassigned";
              const rowStyles = getUtilizationStyles(row.status, row.totalHours);

              return (
                <tr
                  key={row.userId}
                  className={cn(
                    "hover:bg-muted/30 transition-colors",
                    isUnassigned && "bg-muted/15"
                  )}
                >
                  {/* Technician Info Column (Sticky) */}
                  <td className="py-2.5 px-3.5 sticky left-0 bg-card z-10 border-r border-border">
                    <div className="flex items-center gap-2">
                      <div
                        className={cn(
                          "w-7 h-7 rounded-full flex items-center justify-center font-bold text-xs shrink-0",
                          isUnassigned
                            ? "bg-muted text-muted-foreground"
                            : "bg-primary/10 text-primary border border-primary/20"
                        )}
                      >
                        {isUnassigned ? "?" : row.name.slice(0, 2).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <span
                          className={cn(
                            "text-xs font-medium block truncate",
                            isUnassigned ? "text-muted-foreground font-semibold" : "text-foreground"
                          )}
                        >
                          {row.name}
                        </span>
                        {row.email && (
                          <span className="text-[10px] text-muted-foreground block truncate">
                            {row.email}
                          </span>
                        )}
                      </div>
                    </div>
                  </td>

                  {/* Day / Week Cells */}
                  {row.cells.map((cell) => (
                    <td key={cell.key} className="p-1.5 border-r border-border/60">
                      <WorkloadCell
                        cell={cell}
                        technicianName={row.name}
                        onClick={(c) =>
                          setSelectedCellInfo({
                            cell: c,
                            technicianName: row.name,
                            technicianId: row.userId,
                          })
                        }
                      />
                    </td>
                  ))}

                  {/* Row Total Summary */}
                  <td className="p-2 text-center">
                    <div
                      className={cn(
                        "flex flex-col items-center justify-center p-1.5 rounded-lg border",
                        rowStyles.bg,
                        rowStyles.border
                      )}
                    >
                      <span className={cn("text-xs font-mono font-bold tabular-nums", rowStyles.text)}>
                        {row.totalHours}h
                      </span>
                      <span className="text-[10px] text-muted-foreground font-mono tabular-nums">
                        {row.totalWorkOrders} WOs
                      </span>
                      {row.totalCapacity > 0 && (
                        <span
                          className={cn(
                            "text-[9px] font-mono font-semibold px-1 rounded mt-0.5",
                            row.status === "over" && "text-danger bg-danger/10",
                            row.status === "optimal" && "text-success bg-success/10"
                          )}
                        >
                          {row.totalUtilization}%
                        </span>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>

          {/* Column Totals Footer */}
          <tfoot>
            <tr className="border-t-2 border-border bg-muted/30 font-semibold">
              <td className="py-2.5 px-3.5 text-xs text-foreground sticky left-0 bg-muted/90 z-10 border-r border-border">
                Total Allocated
              </td>

              {matrix.columnTotals.map((colTotal) => (
                <td key={colTotal.key} className="p-2 text-center border-r border-border/60">
                  <div className="flex flex-col items-center justify-center">
                    <span className="text-xs font-mono font-bold text-foreground tabular-nums">
                      {colTotal.hours}h
                    </span>
                    <span className="text-[10px] text-muted-foreground font-mono tabular-nums">
                      {colTotal.workOrderCount} WOs
                    </span>
                  </div>
                </td>
              ))}

              {/* Grand Total */}
              <td className="p-2 text-center bg-muted/60">
                <div className="flex flex-col items-center justify-center">
                  <span className="text-xs font-mono font-bold text-primary tabular-nums">
                    {matrix.grandTotalHours}h
                  </span>
                  <span className="text-[10px] text-muted-foreground font-mono tabular-nums">
                    {matrix.grandTotalWorkOrders} WOs
                  </span>
                </div>
              </td>
            </tr>
          </tfoot>
        </table>
      </div>

      {/* Inspection Drawer */}
      <WorkloadCellDrawer
        open={Boolean(selectedCellInfo)}
        onOpenChange={(open) => {
          if (!open) setSelectedCellInfo(null);
        }}
        technicianName={selectedCellInfo?.technicianName || ""}
        technicianId={selectedCellInfo?.technicianId || ""}
        cell={selectedCellInfo?.cell || null}
        technicians={knownTechnicians}
        onSelectWorkOrder={onSelectWorkOrder}
        onEditWorkOrder={onEditWorkOrder}
        onReassignWorkOrder={handleReassign}
      />

      {/* Unscheduled Work Orders Drawer */}
      <UnscheduledWorkOrdersDrawer
        open={unscheduledOpen}
        onOpenChange={setUnscheduledOpen}
        workOrders={unscheduledWorkOrders}
        onSelectWorkOrder={onSelectWorkOrder}
        onEditWorkOrder={onEditWorkOrder}
        onScheduleDate={handleReschedule}
      />
    </div>
  );
}

export default WorkOrderWorkloadView;

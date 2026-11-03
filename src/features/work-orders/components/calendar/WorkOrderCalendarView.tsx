/**
 * @file WorkOrderCalendarView.tsx
 * @description Master Calendar View component for Work Orders.
 * Supports Month, Week, Day, and Agenda modes, drag-and-drop rescheduling,
 * URL-synchronized date navigation, responsive layout, and full 4-state lifecycle.
 */
"use client";

import React, { useState, useMemo } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/states/ErrorState";
import { EmptyState } from "@/components/states/EmptyState";
import { ACCESS_COPY } from "@/features/auth/accessCopy";
import { Button } from "@/components/ui/button";
import { Calendar as CalendarIcon, FilterX, AlertTriangle } from "lucide-react";
import type { WorkOrderSummary } from "../../types";
import { useRescheduleWorkOrder } from "../../hooks/useRescheduleWorkOrder";
import { CalendarMode, navigateDate } from "./calendarUtils";
import { CalendarHeader } from "./CalendarHeader";
import { CalendarMonthView } from "./CalendarMonthView";
import { CalendarWeekView } from "./CalendarWeekView";
import { CalendarDayView } from "./CalendarDayView";
import { CalendarAgendaView } from "./CalendarAgendaView";
import { UnscheduledWorkOrdersDrawer } from "./UnscheduledWorkOrdersDrawer";

export interface WorkOrderCalendarViewProps {
  workOrders: WorkOrderSummary[];
  isLoading?: boolean;
  isError?: boolean;
  error?: unknown;
  onRetry?: () => void;
  onSelectWorkOrder: (workOrder: WorkOrderSummary) => void;
  onEditWorkOrder?: (workOrder: WorkOrderSummary) => void;
  currentDate: Date;
  onDateChange: (date: Date) => void;
  mode?: CalendarMode;
  onModeChange?: (mode: CalendarMode) => void;
  hasActiveFilters?: boolean;
  onResetFilters?: () => void;
  onCreateWorkOrder?: () => void;
  className?: string;
}

export function WorkOrderCalendarView({
  workOrders,
  isLoading = false,
  isError = false,
  error,
  onRetry,
  onSelectWorkOrder,
  onEditWorkOrder,
  currentDate,
  onDateChange,
  mode: controlledMode,
  onModeChange: setControlledMode,
  hasActiveFilters = false,
  onResetFilters,
  onCreateWorkOrder,
  className = "",
}: WorkOrderCalendarViewProps) {
  // Local mode state if not controlled externally
  const [internalMode, setInternalMode] = useState<CalendarMode>("month");
  const [unscheduledOpen, setUnscheduledOpen] = useState(false);
  const mode = controlledMode || internalMode;
  const setMode = setControlledMode || setInternalMode;

  const unscheduledWorkOrders = useMemo(() => {
    return workOrders.filter((wo) => !wo.dueDate && !wo.startDate);
  }, [workOrders]);

  const { reschedule } = useRescheduleWorkOrder();

  const handleNavigate = (direction: "prev" | "next" | "today") => {
    const nextDate = navigateDate(currentDate, mode, direction);
    onDateChange(nextDate);
  };

  const handleReschedule = async (workOrderId: string, targetDate: Date) => {
    // Keep target day with standard 17:00:00 (5 PM) or midnight
    const newDueDateIso = targetDate.toISOString();
    await reschedule({
      workOrderId,
      newDueDate: newDueDateIso,
    });
  };

  // ── 1. Error State ─────────────────────────────────────────────
  if (isError) {
    return (
      <ErrorState
        title="Failed to load calendar events"
        message={
          error instanceof Error
            ? error.message
            : "Could not load work orders for the selected calendar range. Please try again."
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
        <div className="border border-border rounded-xl bg-card overflow-hidden p-2 grid grid-cols-7 gap-2">
          {Array.from({ length: 35 }).map((_, i) => (
            <Skeleton key={i} className="h-24 w-full rounded-lg" />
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
          description="None of your filtered work orders have scheduled dates. Try loosening your filters."
          actionLabel="Reset filters"
          onAction={onResetFilters}
        />
      );
    }

    return (
      <EmptyState
        icon={CalendarIcon}
        title="No work orders scheduled"
        description={
          onCreateWorkOrder
            ? "There are currently no maintenance work orders recorded. Create your first work order with a due date to view it on the calendar."
            : ACCESS_COPY.workOrders.emptyNoCreate
        }
        actionLabel="New work order"
        onAction={onCreateWorkOrder}
      />
    );
  }

  // ── 4. Interactive Calendar ────────────────────────────────────
  return (
    <div className={`space-y-3 ${className}`}>
      <CalendarHeader
        currentDate={currentDate}
        mode={mode}
        onNavigate={handleNavigate}
        onModeChange={setMode}
        unscheduledCount={unscheduledWorkOrders.length}
        onToggleUnscheduled={() => setUnscheduledOpen(true)}
      />

      {/* Unscheduled notification banner */}
      {unscheduledWorkOrders.length > 0 && (
        <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-500 shadow-2xs">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 text-amber-500" />
            <span>
              <strong>
                {unscheduledWorkOrders.length} work order
                {unscheduledWorkOrders.length > 1 ? "s" : ""}
              </strong>{" "}
              {unscheduledWorkOrders.length > 1 ? "are" : "is"} unscheduled (no
              due date set) and not placed on the calendar dates below.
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

      {mode === "month" && (
        <CalendarMonthView
          currentDate={currentDate}
          workOrders={workOrders}
          onSelectWorkOrder={onSelectWorkOrder}
          onReschedule={handleReschedule}
        />
      )}

      {mode === "week" && (
        <CalendarWeekView
          currentDate={currentDate}
          workOrders={workOrders}
          onSelectWorkOrder={onSelectWorkOrder}
          onReschedule={handleReschedule}
        />
      )}

      {mode === "day" && (
        <CalendarDayView
          currentDate={currentDate}
          workOrders={workOrders}
          onSelectWorkOrder={onSelectWorkOrder}
          onReschedule={handleReschedule}
        />
      )}

      {mode === "agenda" && (
        <CalendarAgendaView
          currentDate={currentDate}
          workOrders={workOrders}
          onSelectWorkOrder={onSelectWorkOrder}
        />
      )}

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

export default WorkOrderCalendarView;

/**
 * @file CalendarDayView.tsx
 * @description Single-day breakdown for work orders calendar.
 * Shows high-visibility cards with assignees, priority badges, estimates, and daily summary statistics.
 */
"use client";

import React, { useState } from "react";
import { format, isToday } from "date-fns";
import { Clock, User, Calendar as CalendarIcon, CheckCircle2, AlertTriangle, Layers } from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { WorkOrderStatusBadge } from "../WorkOrderStatusBadge";
import { PriorityBadge } from "../PriorityBadge";
import type { WorkOrderSummary } from "../../types";
import {
  formatDateKey,
  groupWorkOrdersByDate,
  isWorkOrderOverdue,
  getPriorityStyles,
} from "./calendarUtils";

export interface CalendarDayViewProps {
  currentDate: Date;
  workOrders: WorkOrderSummary[];
  onSelectWorkOrder: (workOrder: WorkOrderSummary) => void;
  onReschedule: (workOrderId: string, targetDate: Date) => void;
  className?: string;
}

export function CalendarDayView({
  currentDate,
  workOrders,
  onSelectWorkOrder,
  onReschedule,
  className = "",
}: CalendarDayViewProps) {
  const dateKey = formatDateKey(currentDate);
  const groupedWos = groupWorkOrdersByDate(workOrders);
  const dayWos = groupedWos[dateKey] || [];

  const [isDragOver, setIsDragOver] = useState(false);

  // Compute daily metrics
  const totalEstimatedHours = dayWos.reduce((acc, wo) => acc + (wo.estimatedHours || 0), 0);
  const overdueCount = dayWos.filter((wo) => isWorkOrderOverdue(wo)).length;
  const completeCount = dayWos.filter((wo) => wo.status === "complete").length;

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);

    try {
      const dataStr = e.dataTransfer.getData("application/json");
      if (!dataStr) return;
      const data = JSON.parse(dataStr);
      if (data && data.id) {
        onReschedule(data.id, currentDate);
      }
    } catch {
      // Ignored
    }
  };

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = "move";
        setIsDragOver(true);
      }}
      onDragLeave={() => setIsDragOver(false)}
      onDrop={handleDrop}
      className={cn(
        "flex flex-col border border-border rounded-xl bg-card p-4 shadow-2xs transition-colors",
        isDragOver && "ring-2 ring-cta bg-cta/5",
        className
      )}
    >
      {/* Day Overview Summary Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 mb-4 border-b border-border">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-base font-bold text-foreground">
              {format(currentDate, "EEEE, MMMM d, yyyy")}
            </h3>
            {isToday(currentDate) && (
              <Badge variant="default" className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5">
                Today
              </Badge>
            )}
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">
            {dayWos.length} assigned {dayWos.length === 1 ? "work order" : "work orders"} for this day
          </p>
        </div>

        {/* Quick KPI Pills */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-muted/60 border border-border">
            <Clock className="w-3.5 h-3.5 text-muted-foreground" />
            <span className="font-mono font-semibold tabular-nums text-foreground">
              {totalEstimatedHours}h
            </span>
            <span className="text-muted-foreground">estimated</span>
          </div>

          {overdueCount > 0 && (
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-danger/10 border border-danger/20 text-danger">
              <AlertTriangle className="w-3.5 h-3.5" />
              <span className="font-mono font-semibold tabular-nums">
                {overdueCount}
              </span>
              <span>overdue</span>
            </div>
          )}

          {completeCount > 0 && (
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-success/10 border border-success/20 text-success">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span className="font-mono font-semibold tabular-nums">
                {completeCount}
              </span>
              <span>completed</span>
            </div>
          )}
        </div>
      </div>

      {/* Events List */}
      {dayWos.length === 0 ? (
        <div className="py-16 text-center border border-dashed border-border rounded-lg bg-muted/20">
          <CalendarIcon className="w-8 h-8 mx-auto text-muted-foreground/60 mb-2" />
          <h4 className="text-sm font-semibold text-foreground">
            No work orders on this date
          </h4>
          <p className="text-xs text-muted-foreground mt-1 max-w-xs mx-auto">
            Drag a work order here to reschedule it to this day, or create a new assignment.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {dayWos.map((wo) => {
            const isOverdue = isWorkOrderOverdue(wo);
            const priorityStyles = getPriorityStyles(wo.priority);

            return (
              <div
                key={wo.id}
                role="button"
                tabIndex={0}
                onClick={() => onSelectWorkOrder(wo)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onSelectWorkOrder(wo);
                  }
                }}
                className={cn(
                  "flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-lg border border-border bg-card",
                  "hover:bg-muted/50 hover:shadow-2xs transition-all cursor-pointer border-l-4 text-left",
                  priorityStyles.cardBorder,
                  isOverdue && "bg-danger/5 border-danger/40"
                )}
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-mono text-xs font-bold text-foreground">
                      {wo.woNumber || "WO"}
                    </span>
                    <WorkOrderStatusBadge status={wo.status} variant="compact" />
                    <PriorityBadge priority={wo.priority} variant="compact" />
                    {isOverdue && (
                      <Badge variant="destructive" className="text-[10px] h-5 px-1.5 py-0 font-medium">
                        Overdue
                      </Badge>
                    )}
                  </div>

                  <h4 className="text-sm font-semibold text-foreground truncate">
                    {wo.title}
                  </h4>

                  {wo.description && (
                    <p className="text-xs text-muted-foreground line-clamp-1 mt-0.5">
                      {wo.description}
                    </p>
                  )}
                </div>

                {/* Right Meta Column */}
                <div className="flex items-center gap-3 shrink-0 text-xs text-muted-foreground">
                  {wo.assignees && wo.assignees.length > 0 && wo.assignees[0].user && (
                    <div className="flex items-center gap-1.5">
                      <User className="w-3.5 h-3.5" />
                      <span className="font-medium text-foreground">
                        {wo.assignees[0].user.firstName} {wo.assignees[0].user.lastName}
                      </span>
                    </div>
                  )}

                  {wo.assets && wo.assets.length > 0 && wo.assets[0].asset && (
                    <div className="flex items-center gap-1.5">
                      <Layers className="w-3.5 h-3.5" />
                      <span>{wo.assets[0].asset.name}</span>
                    </div>
                  )}

                  {wo.estimatedHours ? (
                    <div className="flex items-center gap-1 font-mono font-medium tabular-nums text-foreground">
                      <Clock className="w-3.5 h-3.5" />
                      <span>{wo.estimatedHours}h</span>
                    </div>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default CalendarDayView;

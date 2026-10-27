/**
 * @file CalendarEventCard.tsx
 * @description Compact draggable event card representing a work order in the calendar.
 * Features priority border accents, status indicator dot, overdue badge, and full keyboard accessibility.
 */
"use client";

import React from "react";
import { AlertCircle, Clock, GripVertical } from "lucide-react";
import { cn } from "@/lib/utils";
import type { WorkOrderSummary } from "../../types";
import { getPriorityStyles, isWorkOrderOverdue } from "./calendarUtils";

export interface CalendarEventCardProps {
  workOrder: WorkOrderSummary;
  onSelect: (workOrder: WorkOrderSummary) => void;
  isDraggable?: boolean;
  compact?: boolean;
  className?: string;
}

export function CalendarEventCard({
  workOrder,
  onSelect,
  isDraggable = true,
  compact = false,
  className = "",
}: CalendarEventCardProps) {
  const priorityStyles = getPriorityStyles(workOrder.priority);
  const isOverdue = isWorkOrderOverdue(workOrder);

  const handleDragStart = (e: React.DragEvent) => {
    if (!isDraggable) return;
    e.dataTransfer.setData(
      "application/json",
      JSON.stringify({
        id: workOrder.id,
        currentDueDate: workOrder.dueDate,
        title: workOrder.title,
      })
    );
    e.dataTransfer.effectAllowed = "move";
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onSelect(workOrder);
    }
  };

  return (
    <div
      role="button"
      tabIndex={0}
      draggable={isDraggable}
      onDragStart={handleDragStart}
      onClick={() => onSelect(workOrder)}
      onKeyDown={handleKeyDown}
      className={cn(
        "group relative flex items-start gap-1.5 rounded-md border border-border/80 bg-card p-1.5 text-left transition-all",
        "hover:bg-muted/60 hover:shadow-2xs hover:border-border cursor-pointer select-none",
        "focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
        "border-l-3",
        priorityStyles.cardBorder,
        isOverdue && "bg-danger/5 border-danger/40",
        className
      )}
      aria-label={`${workOrder.woNumber || "Work order"}: ${workOrder.title}, Priority: ${workOrder.priority}, Status: ${workOrder.status}${isOverdue ? ", Overdue" : ""}`}
    >
      {/* Subtle Drag Handle (visible on hover) */}
      {isDraggable && (
        <span className="opacity-0 group-hover:opacity-60 transition-opacity text-muted-foreground shrink-0 cursor-grab active:cursor-grabbing -ml-0.5 mt-0.5">
          <GripVertical className="w-2.5 h-2.5" />
        </span>
      )}

      <div className="flex-1 min-w-0">
        {/* Top Meta Line: WO # and Time or Overdue Warning */}
        <div className="flex items-center justify-between gap-1 mb-0.5">
          <span className="font-mono text-[10px] font-semibold text-muted-foreground tabular-nums truncate">
            {workOrder.woNumber || "WO"}
          </span>

          {isOverdue ? (
            <span
              className="flex items-center gap-0.5 text-[9px] font-medium text-danger bg-danger/10 px-1 py-0.2 rounded"
              title="Overdue work order"
            >
              <AlertCircle className="w-2.5 h-2.5 shrink-0" />
              <span>Overdue</span>
            </span>
          ) : workOrder.estimatedHours ? (
            <span className="flex items-center gap-0.5 text-[9px] text-muted-foreground font-mono tabular-nums">
              <Clock className="w-2.5 h-2.5 shrink-0" />
              {workOrder.estimatedHours}h
            </span>
          ) : null}
        </div>

        {/* Title */}
        <p
          className={cn(
            "text-xs font-medium text-foreground leading-snug truncate",
            compact ? "line-clamp-1" : "line-clamp-2"
          )}
        >
          {workOrder.title}
        </p>

        {/* Assignee / Category Footer if not compact */}
        {!compact && (workOrder.category?.name || (workOrder.assignees && workOrder.assignees.length > 0)) && (
          <div className="flex items-center gap-1.5 mt-1 text-[10px] text-muted-foreground truncate">
            {workOrder.category?.name && (
              <span className="truncate max-w-[80px] bg-muted/60 px-1 py-0.2 rounded">
                {workOrder.category.name}
              </span>
            )}
            {workOrder.assignees && workOrder.assignees.length > 0 && workOrder.assignees[0].user && (
              <span className="truncate">
                {workOrder.assignees[0].user.firstName}
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default CalendarEventCard;

/**
 * @file CalendarWeekView.tsx
 * @description 7-day column view for the work orders calendar.
 * Offers detailed event cards, drag-and-drop between columns, and clear daily workload insight.
 */
"use client";

import React, { useState } from "react";
import { isToday, isWeekend, format } from "date-fns";
import { cn } from "@/lib/utils";
import type { WorkOrderSummary } from "../../types";
import {
  getWeekDays,
  formatDateKey,
  groupWorkOrdersByDate,
} from "./calendarUtils";
import { CalendarEventCard } from "./CalendarEventCard";

export interface CalendarWeekViewProps {
  currentDate: Date;
  workOrders: WorkOrderSummary[];
  onSelectWorkOrder: (workOrder: WorkOrderSummary) => void;
  onReschedule: (workOrderId: string, targetDate: Date) => void;
  className?: string;
}

export function CalendarWeekView({
  currentDate,
  workOrders,
  onSelectWorkOrder,
  onReschedule,
  className = "",
}: CalendarWeekViewProps) {
  const weekDays = getWeekDays(currentDate);
  const groupedWos = groupWorkOrdersByDate(workOrders);

  const [dragOverDateKey, setDragOverDateKey] = useState<string | null>(null);

  const handleDragOver = (e: React.DragEvent, dateKey: string) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    if (dragOverDateKey !== dateKey) {
      setDragOverDateKey(dateKey);
    }
  };

  const handleDragLeave = (e: React.DragEvent, dateKey: string) => {
    e.preventDefault();
    if (dragOverDateKey === dateKey) {
      setDragOverDateKey(null);
    }
  };

  const handleDrop = (e: React.DragEvent, targetDay: Date) => {
    e.preventDefault();
    setDragOverDateKey(null);

    try {
      const dataStr = e.dataTransfer.getData("application/json");
      if (!dataStr) return;
      const data = JSON.parse(dataStr);
      if (data && data.id) {
        onReschedule(data.id, targetDay);
      }
    } catch {
      // Ignored
    }
  };

  return (
    <div className={cn("flex flex-col border border-border rounded-xl bg-card overflow-hidden shadow-2xs", className)}>
      {/* 7 Columns Container */}
      <div className="grid grid-cols-1 sm:grid-cols-7 divide-y sm:divide-y-0 sm:divide-x divide-border">
        {weekDays.map((day) => {
          const dateKey = formatDateKey(day);
          const dayWos = groupedWos[dateKey] || [];
          const isCurrentDay = isToday(day);
          const isWeekendDay = isWeekend(day);
          const isDragTarget = dragOverDateKey === dateKey;

          return (
            <div
              key={dateKey}
              onDragOver={(e) => handleDragOver(e, dateKey)}
              onDragLeave={(e) => handleDragLeave(e, dateKey)}
              onDrop={(e) => handleDrop(e, day)}
              className={cn(
                "min-h-[400px] flex flex-col p-2.5 transition-colors",
                isWeekendDay && "bg-muted/15",
                isCurrentDay && "bg-primary/5 ring-1 ring-inset ring-primary/30",
                isDragTarget && "bg-cta/15 ring-2 ring-inset ring-cta"
              )}
            >
              {/* Day Header */}
              <div className="flex items-center justify-between pb-2 mb-2 border-b border-border/60">
                <div>
                  <span className="text-[11px] uppercase font-semibold text-muted-foreground block tracking-wider">
                    {format(day, "EEE")}
                  </span>
                  <span
                    className={cn(
                      "text-sm font-mono font-bold tabular-nums inline-block",
                      isCurrentDay ? "text-primary" : "text-foreground"
                    )}
                  >
                    {format(day, "MMM d")}
                  </span>
                </div>

                <span className="text-xs font-mono font-semibold text-muted-foreground bg-muted/60 px-1.5 py-0.5 rounded-full">
                  {dayWos.length}
                </span>
              </div>

              {/* Work Order Event Cards List */}
              <div className="space-y-2 flex-1 overflow-y-auto">
                {dayWos.length === 0 ? (
                  <div className="h-32 flex items-center justify-center text-center p-3 border border-dashed border-border/60 rounded-lg">
                    <span className="text-[11px] text-muted-foreground">
                      No assignments
                    </span>
                  </div>
                ) : (
                  dayWos.map((wo) => (
                    <CalendarEventCard
                      key={wo.id}
                      workOrder={wo}
                      onSelect={onSelectWorkOrder}
                      compact={false}
                    />
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default CalendarWeekView;

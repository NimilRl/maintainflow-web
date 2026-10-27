/**
 * @file CalendarMonthView.tsx
 * @description 7-column monthly grid for work orders calendar.
 * Supports HTML5 drag-and-drop rescheduling, "+N more" overflow, today highlight,
 * and subtle weekend styling.
 */
"use client";

import React, { useState } from "react";
import { isSameMonth, isToday, isWeekend, format } from "date-fns";
import { cn } from "@/lib/utils";
import type { WorkOrderSummary } from "../../types";
import {
  getMonthDays,
  formatDateKey,
  groupWorkOrdersByDate,
} from "./calendarUtils";
import { CalendarEventCard } from "./CalendarEventCard";
import { DayEventsDialog } from "./DayEventsDialog";

export interface CalendarMonthViewProps {
  currentDate: Date;
  workOrders: WorkOrderSummary[];
  onSelectWorkOrder: (workOrder: WorkOrderSummary) => void;
  onReschedule: (workOrderId: string, targetDate: Date) => void;
  className?: string;
}

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function CalendarMonthView({
  currentDate,
  workOrders,
  onSelectWorkOrder,
  onReschedule,
  className = "",
}: CalendarMonthViewProps) {
  const days = getMonthDays(currentDate);
  const groupedWos = groupWorkOrdersByDate(workOrders);

  // Drag over state for visual drop targets
  const [dragOverDateKey, setDragOverDateKey] = useState<string | null>(null);

  // Overflow dialog state
  const [overflowDialogDate, setOverflowDialogDate] = useState<Date | null>(null);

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
      {/* Weekday Header */}
      <div className="grid grid-cols-7 border-b border-border bg-muted/40 text-center">
        {WEEKDAYS.map((dayName, idx) => (
          <div
            key={dayName}
            className={cn(
              "py-2 text-[11px] font-semibold tracking-wider uppercase text-muted-foreground",
              idx === 0 || idx === 6 ? "bg-muted/30" : ""
            )}
          >
            {dayName}
          </div>
        ))}
      </div>

      {/* Days Grid */}
      <div className="grid grid-cols-7 divide-x divide-y divide-border/60 auto-rows-fr">
        {days.map((day) => {
          const dateKey = formatDateKey(day);
          const dayWos = groupedWos[dateKey] || [];
          const isCurrentMonth = isSameMonth(day, currentDate);
          const isCurrentDay = isToday(day);
          const isWeekendDay = isWeekend(day);
          const isDragTarget = dragOverDateKey === dateKey;

          const visibleWos = dayWos.slice(0, 3);
          const overflowCount = dayWos.length - visibleWos.length;

          return (
            <div
              key={dateKey}
              onDragOver={(e) => handleDragOver(e, dateKey)}
              onDragLeave={(e) => handleDragLeave(e, dateKey)}
              onDrop={(e) => handleDrop(e, day)}
              className={cn(
                "min-h-[110px] md:min-h-[130px] p-1.5 flex flex-col transition-colors relative",
                !isCurrentMonth && "bg-muted/15 text-muted-foreground/50",
                isWeekendDay && isCurrentMonth && "bg-muted/20",
                isCurrentDay && "bg-primary/5 ring-1 ring-inset ring-primary/30",
                isDragTarget && "bg-cta/15 ring-2 ring-inset ring-cta"
              )}
            >
              {/* Day Header */}
              <div className="flex items-center justify-between mb-1">
                <span
                  className={cn(
                    "text-xs font-mono font-medium inline-flex items-center justify-center rounded-full h-5 w-5",
                    isCurrentDay
                      ? "bg-primary text-primary-foreground font-bold shadow-2xs"
                      : isCurrentMonth
                      ? "text-foreground"
                      : "text-muted-foreground/60"
                  )}
                >
                  {format(day, "d")}
                </span>

                {dayWos.length > 0 && (
                  <span className="text-[10px] text-muted-foreground font-mono tabular-nums px-1">
                    {dayWos.length}
                  </span>
                )}
              </div>

              {/* Work Order Cards */}
              <div className="space-y-1 flex-1 overflow-hidden">
                {visibleWos.map((wo) => (
                  <CalendarEventCard
                    key={wo.id}
                    workOrder={wo}
                    onSelect={onSelectWorkOrder}
                    compact={true}
                  />
                ))}

                {/* +N More Overflow Button */}
                {overflowCount > 0 && (
                  <button
                    type="button"
                    onClick={() => setOverflowDialogDate(day)}
                    className="w-full text-center text-[11px] font-semibold text-cta hover:text-cta/80 hover:bg-cta/10 rounded py-0.5 transition-colors cursor-pointer"
                  >
                    +{overflowCount} more
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Overflow Dialog */}
      <DayEventsDialog
        open={Boolean(overflowDialogDate)}
        onOpenChange={(open) => {
          if (!open) setOverflowDialogDate(null);
        }}
        date={overflowDialogDate}
        workOrders={overflowDialogDate ? groupedWos[formatDateKey(overflowDialogDate)] || [] : []}
        onSelectWorkOrder={onSelectWorkOrder}
      />
    </div>
  );
}

export default CalendarMonthView;

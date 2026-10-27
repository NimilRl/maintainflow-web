/**
 * @file CalendarHeader.tsx
 * @description Calendar toolbar containing navigation (Prev, Today, Next),
 * title/period display, view mode switcher (Month, Week, Day, Agenda), and priority legend.
 */
"use client";

import React from "react";
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, AlertTriangle, CalendarClock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  CalendarMode,
  formatCalendarTitle,
} from "./calendarUtils";

export interface CalendarHeaderProps {
  currentDate: Date;
  mode: CalendarMode;
  onNavigate: (direction: "prev" | "next" | "today") => void;
  onModeChange: (mode: CalendarMode) => void;
  unscheduledCount?: number;
  onToggleUnscheduled?: () => void;
  className?: string;
}

export function CalendarHeader({
  currentDate,
  mode,
  onNavigate,
  onModeChange,
  unscheduledCount = 0,
  onToggleUnscheduled,
  className = "",
}: CalendarHeaderProps) {
  const modes: { id: CalendarMode; label: string }[] = [
    { id: "month", label: "Month" },
    { id: "week", label: "Week" },
    { id: "day", label: "Day" },
    { id: "agenda", label: "Agenda" },
  ];

  return (
    <div
      className={cn(
        "flex flex-col md:flex-row md:items-center justify-between gap-3 p-3 bg-card border border-border rounded-xl shadow-2xs",
        className
      )}
    >
      {/* Navigation & Period Title */}
      <div className="flex items-center gap-2">
        <div className="flex items-center rounded-lg border border-border bg-background p-0.5 shadow-2xs">
          <Button
            variant="ghost"
            size="xs"
            onClick={() => onNavigate("prev")}
            className="h-7 w-7 p-0 cursor-pointer text-muted-foreground hover:text-foreground"
            aria-label="Previous period"
          >
            <ChevronLeft className="w-4 h-4" />
          </Button>

          <Button
            variant="ghost"
            size="xs"
            onClick={() => onNavigate("today")}
            className="h-7 px-2.5 text-xs font-medium cursor-pointer text-foreground hover:bg-muted"
          >
            Today
          </Button>

          <Button
            variant="ghost"
            size="xs"
            onClick={() => onNavigate("next")}
            className="h-7 w-7 p-0 cursor-pointer text-muted-foreground hover:text-foreground"
            aria-label="Next period"
          >
            <ChevronRight className="w-4 h-4" />
          </Button>
        </div>

        <h2 className="text-sm font-semibold tracking-tight text-foreground flex items-center gap-2 pl-1">
          <CalendarIcon className="w-4 h-4 text-muted-foreground shrink-0" />
          <span>{formatCalendarTitle(currentDate, mode)}</span>
        </h2>
      </div>

      {/* Mode Switcher & Priority Legend */}
      <div className="flex flex-wrap items-center gap-3">
        {/* Priority Legend */}
        <div className="hidden lg:flex items-center gap-2.5 text-[11px] text-muted-foreground border-r border-border pr-3">
          <span className="font-medium text-foreground">Priority:</span>
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-danger" /> High
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-warning" /> Med
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-info" /> Low
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-muted-foreground/60" /> None
          </span>
          <span className="flex items-center gap-1 text-danger font-medium ml-1">
            <AlertTriangle className="w-3 h-3" /> Overdue
          </span>
        </div>

        {/* Unscheduled Work Orders Toggle Button */}
        {unscheduledCount > 0 && onToggleUnscheduled && (
          <Button
            variant="outline"
            size="xs"
            onClick={onToggleUnscheduled}
            className="h-7 px-2.5 text-xs gap-1.5 border-warning/40 bg-warning/10 text-warning hover:bg-warning/20 hover:border-warning/60 font-medium cursor-pointer shadow-2xs transition-all"
            title="View work orders without a scheduled date"
          >
            <CalendarClock className="w-3.5 h-3.5" />
            <span>Unscheduled ({unscheduledCount})</span>
          </Button>
        )}

        {/* View Mode Segmented Controls */}
        <div className="inline-flex items-center rounded-lg border border-border bg-muted/40 p-0.5">
          {modes.map(({ id, label }) => (
            <Button
              key={id}
              variant="ghost"
              size="xs"
              onClick={() => onModeChange(id)}
              className={cn(
                "h-7 px-2.5 text-xs font-medium rounded-md transition-all cursor-pointer",
                mode === id
                  ? "bg-card text-foreground shadow-2xs font-semibold"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {label}
            </Button>
          ))}
        </div>
      </div>
    </div>
  );
}

export default CalendarHeader;

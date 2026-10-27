/**
 * @file WorkloadHeader.tsx
 * @description Toolbar for Workload View: period navigation (Prev, Today, Next),
 * week vs month period switcher, capacity utilization legend, and server aggregation disclosure.
 */
"use client";

import React from "react";
import { ChevronLeft, ChevronRight, LayoutGrid } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  WorkloadPeriod,
  formatWorkloadTitle,
} from "./workloadUtils";

export interface WorkloadHeaderProps {
  currentDate: Date;
  period: WorkloadPeriod;
  onNavigate: (direction: "prev" | "next" | "today") => void;
  onPeriodChange: (period: WorkloadPeriod) => void;
  className?: string;
}

export function WorkloadHeader({
  currentDate,
  period,
  onNavigate,
  onPeriodChange,
  className = "",
}: WorkloadHeaderProps) {
  return (
    <div
      className={cn(
        "flex flex-col lg:flex-row lg:items-center justify-between gap-3 p-3 bg-card border border-border rounded-xl shadow-2xs",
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
          <LayoutGrid className="w-4 h-4 text-muted-foreground shrink-0" />
          <span>{formatWorkloadTitle(currentDate, period)}</span>
        </h2>
      </div>

      {/* Utilization Legend & Period Switcher */}
      <div className="flex flex-wrap items-center gap-3">
        {/* Utilization Scale Legend */}
        <div className="hidden sm:flex items-center gap-3 text-[11px] text-muted-foreground border-r border-border pr-3">
          <span className="font-medium text-foreground">Capacity:</span>
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-muted-foreground/40" />
            <span>&lt;75% (Under)</span>
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-success" />
            <span className="text-success font-medium">75–100% (Optimal)</span>
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-danger" />
            <span className="text-danger font-medium">&gt;100% (Over)</span>
          </span>
        </div>

        {/* Period Selector (Week / Month) */}
        <div className="inline-flex items-center rounded-lg border border-border bg-muted/40 p-0.5">
          <Button
            variant="ghost"
            size="xs"
            onClick={() => onPeriodChange("week")}
            className={cn(
              "h-7 px-2.5 text-xs font-medium rounded-md transition-all cursor-pointer",
              period === "week"
                ? "bg-card text-foreground shadow-2xs font-semibold"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            Week
          </Button>
          <Button
            variant="ghost"
            size="xs"
            onClick={() => onPeriodChange("month")}
            className={cn(
              "h-7 px-2.5 text-xs font-medium rounded-md transition-all cursor-pointer",
              period === "month"
                ? "bg-card text-foreground shadow-2xs font-semibold"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            Month
          </Button>
        </div>
      </div>
    </div>
  );
}

export default WorkloadHeader;

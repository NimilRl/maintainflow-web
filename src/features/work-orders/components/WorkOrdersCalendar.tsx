/**
 * @file WorkOrdersCalendar.tsx
 * @description Read-only month view of work orders by due date (site time zone). Click a work order to open it.
 * Month is URL-persisted by the page (?month=yyyy-MM). Shows its own loading, error, empty and success states.
 */
"use client";

import React, { useMemo } from "react";
import { ChevronLeft, ChevronRight, CalendarX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/states/EmptyState";
import { ErrorState } from "@/components/states/ErrorState";
import { cn } from "@/lib/utils";
import { monthGrid, groupByDueDay, shiftMonth } from "../calendarRules";
import type { WorkOrder } from "../types";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MAX_CHIPS = 3;

export interface WorkOrdersCalendarProps {
  month: string;
  today: string;
  siteZone: string;
  workOrders: WorkOrder[];
  total: number;
  truncated: boolean;
  isLoading: boolean;
  isError: boolean;
  error?: unknown;
  onRetry: () => void;
  onMonthChange: (month: string) => void;
  onOpen: (workOrder: WorkOrder) => void;
}

function monthTitle(month: string): string {
  const [y, m] = month.split("-").map(Number);
  return new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(Date.UTC(y, m - 1, 1))
  );
}

export function WorkOrdersCalendar({
  month, today, siteZone, workOrders, total, truncated, isLoading, isError, error,
  onRetry, onMonthChange, onOpen,
}: WorkOrdersCalendarProps) {
  const weeks = useMemo(() => monthGrid(month), [month]);
  const { byDay, undated } = useMemo(() => groupByDueDay(workOrders, siteZone), [workOrders, siteZone]);
  const inMonthCount = weeks.flat().filter((c) => c.inMonth).reduce((n, c) => n + (byDay.get(c.date)?.length ?? 0), 0);

  if (isError) {
    return (
      <ErrorState
        title="Failed to load the calendar"
        message={error instanceof Error ? error.message : "Unable to retrieve work orders. Please retry."}
        onRetry={onRetry}
      />
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-foreground">{monthTitle(month)}</h2>
        <div className="flex items-center gap-1">
          <Button variant="outline" size="icon" className="h-7 w-7" aria-label="Previous month" onClick={() => onMonthChange(shiftMonth(month, -1))}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button variant="outline" size="sm" className="h-7 text-xs" onClick={() => onMonthChange(today.slice(0, 7))}>
            Today
          </Button>
          <Button variant="outline" size="icon" className="h-7 w-7" aria-label="Next month" onClick={() => onMonthChange(shiftMonth(month, 1))}>
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {truncated && (
        <p className="text-xs text-warning" role="status">
          Showing the first {workOrders.length} of {total} work orders. Narrow the filters to see the rest.
        </p>
      )}

      {isLoading ? (
        <Skeleton className="h-96 w-full rounded-lg" />
      ) : inMonthCount === 0 ? (
        <EmptyState
          icon={CalendarX}
          title="No work orders due this month"
          description={undated > 0 ? `${undated} work orders have no due date and are not shown here.` : "Nothing is due in this month with the current filters."}
        />
      ) : (
        <div className="rounded-lg border border-border bg-card overflow-hidden">
          <div className="grid grid-cols-7 border-b border-border bg-muted/40 text-[11px] font-medium text-muted-foreground">
            {WEEKDAYS.map((d) => <div key={d} className="px-2 py-1.5">{d}</div>)}
          </div>
          {weeks.map((week, i) => (
            <div key={i} className="grid grid-cols-7 border-b border-border last:border-b-0">
              {week.map((cell) => {
                const items = byDay.get(cell.date) ?? [];
                return (
                  <div key={cell.date} className={cn("min-h-24 border-r border-border last:border-r-0 p-1.5 space-y-1", !cell.inMonth && "bg-muted/30 text-muted-foreground")}>
                    <span className={cn("inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[11px] tabular-nums", cell.date === today && "bg-primary text-primary-foreground font-semibold")}>
                      {Number(cell.date.slice(8))}
                    </span>
                    {cell.inMonth && items.slice(0, MAX_CHIPS).map((wo) => (
                      <button key={wo.id} type="button" onClick={() => onOpen(wo)} title={`${wo.woNumber} ${wo.title}`}
                        className="block w-full truncate rounded border border-border bg-background px-1.5 py-0.5 text-left text-[11px] hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer">
                        <span className="font-mono text-muted-foreground">{wo.woNumber}</span> {wo.title}
                      </button>
                    ))}
                    {cell.inMonth && items.length > MAX_CHIPS && (
                      <p className="px-1 text-[11px] text-muted-foreground">+{items.length - MAX_CHIPS} more</p>
                    )}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default WorkOrdersCalendar;

/**
 * @file CalendarAgendaView.tsx
 * @description Chronological agenda list view grouping work orders by date headings.
 * Ideal for dense schedule scanning, mobile screens, and quick status assessments.
 */
"use client";

import React from "react";
import { format, parseISO, isValid } from "date-fns";
import { Calendar as CalendarIcon, Clock, User, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { WorkOrderStatusBadge } from "../WorkOrderStatusBadge";
import { PriorityBadge } from "../PriorityBadge";
import type { WorkOrderSummary } from "../../types";
import {
  groupWorkOrdersByDate,
  isWorkOrderOverdue,
  getPriorityStyles,
} from "./calendarUtils";

export interface CalendarAgendaViewProps {
  currentDate: Date;
  workOrders: WorkOrderSummary[];
  onSelectWorkOrder: (workOrder: WorkOrderSummary) => void;
  className?: string;
}

export function CalendarAgendaView({
  workOrders,
  onSelectWorkOrder,
  className = "",
}: CalendarAgendaViewProps) {
  const groupedWos = groupWorkOrdersByDate(workOrders);
  const sortedDates = Object.keys(groupedWos).sort();

  if (sortedDates.length === 0) {
    return (
      <div className={cn("p-12 text-center border border-dashed border-border rounded-xl bg-card", className)}>
        <CalendarIcon className="w-8 h-8 mx-auto text-muted-foreground/60 mb-2" />
        <h4 className="text-sm font-semibold text-foreground">
          No scheduled work orders in this period
        </h4>
        <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">
          There are no maintenance tasks with due dates or scheduled starts recorded.
        </p>
      </div>
    );
  }

  return (
    <div className={cn("space-y-6", className)}>
      {sortedDates.map((dateKey) => {
        const items = groupedWos[dateKey];
        let dateObj = new Date();
        try {
          const parsed = parseISO(dateKey);
          if (isValid(parsed)) dateObj = parsed;
        } catch {
          // fallback
        }

        return (
          <div key={dateKey} className="space-y-2">
            {/* Date Section Header */}
            <div className="flex items-center justify-between pb-1.5 border-b border-border">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-sm text-foreground">
                  {format(dateObj, "EEEE, MMMM d, yyyy")}
                </span>
              </div>
              <span className="text-xs font-mono font-medium text-muted-foreground">
                {items.length} {items.length === 1 ? "work order" : "work orders"}
              </span>
            </div>

            {/* List of items for this date */}
            <div className="space-y-2">
              {items.map((wo) => {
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
                      "flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-lg border border-border bg-card",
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
                          <span className="flex items-center gap-0.5 text-[10px] text-danger font-semibold bg-danger/10 px-1.5 py-0.2 rounded">
                            <AlertCircle className="w-2.5 h-2.5" /> Overdue
                          </span>
                        )}
                      </div>

                      <p className="text-sm font-medium text-foreground truncate">
                        {wo.title}
                      </p>
                    </div>

                    <div className="flex items-center gap-3 text-xs text-muted-foreground shrink-0">
                      {wo.assignees && wo.assignees.length > 0 && wo.assignees[0].user && (
                        <div className="flex items-center gap-1.5">
                          <User className="w-3.5 h-3.5" />
                          <span className="text-foreground">
                            {wo.assignees[0].user.firstName} {wo.assignees[0].user.lastName}
                          </span>
                        </div>
                      )}

                      {wo.estimatedHours ? (
                        <div className="flex items-center gap-1 font-mono text-xs text-foreground">
                          <Clock className="w-3.5 h-3.5" />
                          <span>{wo.estimatedHours}h</span>
                        </div>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default CalendarAgendaView;

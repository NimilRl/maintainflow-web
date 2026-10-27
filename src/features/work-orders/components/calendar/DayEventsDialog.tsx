/**
 * @file DayEventsDialog.tsx
 * @description Dialog displaying all work orders scheduled for a specific calendar day.
 * Triggered by clicking "+N more" overflow button or day cell.
 */
"use client";

import React from "react";
import { format } from "date-fns";
import { Calendar as CalendarIcon, Clock, User } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { WorkOrderStatusBadge } from "../WorkOrderStatusBadge";
import { PriorityBadge } from "../PriorityBadge";
import type { WorkOrderSummary } from "../../types";
import { isWorkOrderOverdue } from "./calendarUtils";

export interface DayEventsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  date: Date | null;
  workOrders: WorkOrderSummary[];
  onSelectWorkOrder: (workOrder: WorkOrderSummary) => void;
}

export function DayEventsDialog({
  open,
  onOpenChange,
  date,
  workOrders,
  onSelectWorkOrder,
}: DayEventsDialogProps) {
  if (!date) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md p-5">
        <DialogHeader className="pb-3 border-b border-border">
          <DialogTitle className="text-base font-semibold flex items-center gap-2">
            <CalendarIcon className="w-4 h-4 text-muted-foreground" />
            <span>{format(date, "EEEE, MMMM d, yyyy")}</span>
            <Badge variant="secondary" className="ml-auto font-mono text-xs">
              {workOrders.length} {workOrders.length === 1 ? "order" : "orders"}
            </Badge>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-2 max-h-[60vh] overflow-y-auto pt-2 scroll-thin">
          {workOrders.length === 0 ? (
            <p className="text-xs text-muted-foreground text-center py-6">
              No work orders scheduled for this date.
            </p>
          ) : (
            workOrders.map((wo) => {
              const isOverdue = isWorkOrderOverdue(wo);

              return (
                <div
                  key={wo.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => {
                    onOpenChange(false);
                    onSelectWorkOrder(wo);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      onOpenChange(false);
                      onSelectWorkOrder(wo);
                    }
                  }}
                  className="flex flex-col gap-1.5 p-3 rounded-lg border border-border bg-card hover:bg-muted/60 transition-all cursor-pointer text-left focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-foreground">
                      {wo.woNumber || "WO"}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <WorkOrderStatusBadge status={wo.status} variant="compact" />
                      <PriorityBadge priority={wo.priority} variant="compact" />
                    </div>
                  </div>

                  <p className="text-sm font-medium text-foreground line-clamp-2">
                    {wo.title}
                  </p>

                  <div className="flex items-center justify-between text-xs text-muted-foreground pt-1 border-t border-border/50">
                    <div className="flex items-center gap-1 truncate">
                      <User className="w-3 h-3 shrink-0" />
                      <span className="truncate">
                        {wo.assignees && wo.assignees.length > 0 && wo.assignees[0].user
                          ? `${wo.assignees[0].user.firstName} ${wo.assignees[0].user.lastName}`
                          : "Unassigned"}
                      </span>
                    </div>

                    {wo.estimatedHours ? (
                      <span className="flex items-center gap-1 font-mono text-[11px] shrink-0">
                        <Clock className="w-3 h-3" />
                        {wo.estimatedHours}h
                      </span>
                    ) : null}

                    {isOverdue && (
                      <span className="text-[10px] text-danger font-semibold bg-danger/10 px-1.5 py-0.5 rounded">
                        Overdue
                      </span>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default DayEventsDialog;

/**
 * @file UnscheduledWorkOrdersDrawer.tsx
 * @description Drawer / side sheet displaying work orders that lack a scheduled due date.
 * Enables quick scheduling via date picker, drag-and-drop onto calendar, or editing.
 * Strictly typed, zero 'any'.
 */
"use client";

import React, { useState } from "react";
import {
  CalendarClock,
  Pencil,
  Calendar as CalendarIcon,
  GripVertical,
  ExternalLink,
} from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { WorkOrderStatusBadge } from "../WorkOrderStatusBadge";
import { PriorityBadge } from "../PriorityBadge";
import { DatePicker } from "@/components/shared/DatePicker";
import type { WorkOrderSummary } from "../../types";

export interface UnscheduledWorkOrdersDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  workOrders: WorkOrderSummary[];
  onSelectWorkOrder: (workOrder: WorkOrderSummary) => void;
  onEditWorkOrder?: (workOrder: WorkOrderSummary) => void;
  onScheduleDate?: (workOrderId: string, targetDate: Date) => Promise<void>;
}

export function UnscheduledWorkOrdersDrawer({
  open,
  onOpenChange,
  workOrders,
  onSelectWorkOrder,
  onEditWorkOrder,
  onScheduleDate,
}: UnscheduledWorkOrdersDrawerProps) {
  // Active quick-scheduling work order id
  const [schedulingWoId, setSchedulingWoId] = useState<string | null>(null);

  const handleDragStart = (e: React.DragEvent, woId: string) => {
    e.dataTransfer.setData("text/plain", woId);
    e.dataTransfer.effectAllowed = "move";
  };

  const handleQuickSchedule = async (woId: string, dateStr: string | null) => {
    if (!dateStr || !onScheduleDate) return;
    try {
      const parsedDate = new Date(dateStr);
      await onScheduleDate(woId, parsedDate);
      setSchedulingWoId(null);
    } catch {
      // Error handled by reschedule mutation toast
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="w-full sm:max-w-md flex flex-col p-0 gap-0 bg-card border-border"
      >
        <SheetHeader className="p-4 border-b border-border bg-muted/20">
          <SheetTitle className="flex items-center gap-2 text-base font-semibold">
            <CalendarClock className="w-4 h-4 text-warning" />
            <span>Unscheduled Work Orders</span>
            <span className="text-xs font-mono font-medium px-2 py-0.5 rounded-full bg-warning/15 text-warning border border-warning/30">
              {workOrders.length}
            </span>
          </SheetTitle>
          <SheetDescription className="text-xs text-muted-foreground mt-1">
            Work orders without a due date. Drag any card onto a calendar day, or
            click Schedule to assign a date immediately.
          </SheetDescription>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {workOrders.length === 0 ? (
            <div className="text-center py-12 px-4 space-y-2">
              <div className="w-10 h-10 rounded-full bg-emerald-500/10 text-emerald-500 mx-auto flex items-center justify-center">
                <CalendarIcon className="w-5 h-5" />
              </div>
              <p className="text-sm font-medium text-foreground">All caught up!</p>
              <p className="text-xs text-muted-foreground">
                All maintenance work orders have scheduled due dates.
              </p>
            </div>
          ) : (
            workOrders.map((wo) => {
              const isScheduling = schedulingWoId === wo.id;

              return (
                <div
                  key={wo.id}
                  draggable
                  onDragStart={(e) => handleDragStart(e, wo.id)}
                  className="group relative rounded-xl border border-border bg-background p-3.5 shadow-2xs hover:border-primary/50 hover:shadow-xs transition-all cursor-grab active:cursor-grabbing"
                >
                  <div className="flex items-start justify-between gap-2 mb-1.5">
                    <div className="flex items-center gap-1.5">
                      <GripVertical className="w-3.5 h-3.5 text-muted-foreground/40 group-hover:text-muted-foreground transition-colors shrink-0 -ml-1" />
                      <span className="font-mono text-xs font-semibold tabular-nums text-foreground">
                        {wo.woNumber || "WO"}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <WorkOrderStatusBadge status={wo.status} variant="compact" />
                      <PriorityBadge priority={wo.priority} variant="compact" />
                    </div>
                  </div>

                  <h3
                    onClick={() => onSelectWorkOrder(wo)}
                    className="text-xs font-medium text-foreground hover:text-primary transition-colors cursor-pointer line-clamp-2 mb-2"
                  >
                    {wo.title}
                  </h3>

                  {wo.category?.name && (
                    <p className="text-[11px] text-muted-foreground mb-2.5">
                      Category: {wo.category.name}
                    </p>
                  )}

                  {isScheduling ? (
                    <div className="pt-2 border-t border-border/60 space-y-2">
                      <DatePicker
                        id={`schedule-${wo.id}`}
                        label="Assign Due Date"
                        value={null}
                        onChange={(val) => handleQuickSchedule(wo.id, val)}
                        placeholder="Pick due date..."
                      />
                      <Button
                        variant="ghost"
                        size="xs"
                        onClick={() => setSchedulingWoId(null)}
                        className="text-xs h-6 px-2 text-muted-foreground hover:text-foreground cursor-pointer"
                      >
                        Cancel
                      </Button>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between pt-2 border-t border-border/40 text-xs">
                      <Button
                        variant="outline"
                        size="xs"
                        onClick={() => setSchedulingWoId(wo.id)}
                        className="h-7 px-2.5 gap-1.5 text-xs text-foreground cursor-pointer hover:bg-primary/10 hover:text-primary hover:border-primary/30"
                      >
                        <CalendarIcon className="w-3 h-3" />
                        <span>Schedule date</span>
                      </Button>

                      <div className="flex items-center gap-1">
                        {onEditWorkOrder && (
                          <Button
                            variant="ghost"
                            size="xs"
                            onClick={() => onEditWorkOrder(wo)}
                            className="h-7 w-7 p-0 text-muted-foreground hover:text-foreground cursor-pointer"
                            title="Edit work order"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            <span className="sr-only">Edit</span>
                          </Button>
                        )}

                        <Button
                          variant="ghost"
                          size="xs"
                          onClick={() => onSelectWorkOrder(wo)}
                          className="h-7 w-7 p-0 text-muted-foreground hover:text-foreground cursor-pointer"
                          title="View work order details"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span className="sr-only">View</span>
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}

export default UnscheduledWorkOrdersDrawer;

/**
 * @file WorkloadCellDrawer.tsx
 * @description Detail inspection dialog/drawer for a selected workload cell or technician row.
 * Displays all assigned work orders with live reassignment capabilities and direct links to work order details.
 */
"use client";

import React, { useState } from "react";
import { Clock, User, ArrowRightLeft, ExternalLink, Calendar as CalendarIcon, Pencil } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { WorkOrderStatusBadge } from "../WorkOrderStatusBadge";
import { PriorityBadge } from "../PriorityBadge";
import type { WorkOrderSummary } from "../../types";
import type { WorkloadCellData, KnownTechnician } from "./workloadUtils";
import { getUtilizationStyles } from "./workloadUtils";

export interface WorkloadCellDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  technicianName: string;
  technicianId: string;
  cell: WorkloadCellData | null;
  technicians: KnownTechnician[];
  onSelectWorkOrder: (workOrder: WorkOrderSummary) => void;
  onEditWorkOrder?: (workOrder: WorkOrderSummary) => void;
  onReassignWorkOrder?: (workOrderId: string, newUserId: string) => Promise<void>;
}

export function WorkloadCellDrawer({
  open,
  onOpenChange,
  technicianName,
  technicianId,
  cell,
  technicians,
  onSelectWorkOrder,
  onEditWorkOrder,
  onReassignWorkOrder,
}: WorkloadCellDrawerProps) {
  const [reassigningWoId, setReassigningWoId] = useState<string | null>(null);
  const [targetTechId, setTargetTechId] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!cell) return null;

  const styles = getUtilizationStyles(cell.status, cell.hours);

  const handleStartReassign = (wo: WorkOrderSummary) => {
    setReassigningWoId(wo.id);
    setTargetTechId(technicianId === "unassigned" ? (technicians[0]?.id || "") : "");
  };

  const handleConfirmReassign = async (workOrderId: string) => {
    if (!targetTechId || !onReassignWorkOrder) return;
    setIsSubmitting(true);
    try {
      await onReassignWorkOrder(workOrderId, targetTechId);
      setReassigningWoId(null);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg p-5">
        <DialogHeader className="pb-3 border-b border-border">
          <div className="flex items-start justify-between gap-3">
            <div>
              <DialogTitle className="text-base font-bold text-foreground flex items-center gap-2">
                <User className="w-4 h-4 text-muted-foreground" />
                <span>{technicianName}</span>
              </DialogTitle>
              <p className="text-xs text-muted-foreground mt-0.5 flex items-center gap-1.5">
                <CalendarIcon className="w-3.5 h-3.5" />
                <span>{cell.label}</span>
              </p>
            </div>

            {/* Capacity KPI Badge */}
            <div className="text-right">
              <span className="font-mono text-xs font-bold text-foreground tabular-nums block">
                {cell.hours}h / {cell.capacity > 0 ? `${cell.capacity}h` : "∞"}
              </span>
              <span
                className={`inline-block font-mono text-[10px] font-semibold px-1.5 py-0.5 rounded mt-0.5 ${styles.bg} ${styles.text}`}
              >
                {cell.capacity > 0 ? `${cell.utilization}% capacity` : "Unassigned"}
              </span>
            </div>
          </div>
        </DialogHeader>

        {/* Work Orders List */}
        <div className="space-y-3 max-h-[60vh] overflow-y-auto pt-2 scroll-thin">
          {cell.workOrders.length === 0 ? (
            <p className="text-xs text-muted-foreground text-center py-8">
              No work orders assigned for this period.
            </p>
          ) : (
            cell.workOrders.map((wo) => (
              <div
                key={wo.id}
                className="flex flex-col gap-2 p-3 rounded-lg border border-border bg-card shadow-2xs hover:border-border/80 transition-all"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-foreground">
                      {wo.woNumber || "WO"}
                    </span>
                    <WorkOrderStatusBadge status={wo.status} variant="compact" />
                    <PriorityBadge priority={wo.priority} variant="compact" />
                  </div>

                  <div className="flex items-center gap-1">
                    {onEditWorkOrder && (
                      <Button
                        variant="ghost"
                        size="xs"
                        onClick={() => {
                          onOpenChange(false);
                          onEditWorkOrder(wo);
                        }}
                        className="h-6 w-6 p-0 text-muted-foreground hover:text-foreground cursor-pointer"
                        title="Edit work order"
                      >
                        <Pencil className="w-3 h-3" />
                        <span className="sr-only">Edit</span>
                      </Button>
                    )}

                    <Button
                      variant="ghost"
                      size="xs"
                      onClick={() => {
                        onOpenChange(false);
                        onSelectWorkOrder(wo);
                      }}
                      className="h-6 px-1.5 text-xs text-muted-foreground hover:text-foreground cursor-pointer gap-1"
                    >
                      <span>View</span>
                      <ExternalLink className="w-3 h-3" />
                    </Button>
                  </div>
                </div>

                <p className="text-xs font-semibold text-foreground line-clamp-2">
                  {wo.title}
                </p>

                <div className="flex items-center justify-between text-xs text-muted-foreground pt-1.5 border-t border-border/50">
                  <div className="flex items-center gap-1.5 font-mono text-[11px]">
                    <Clock className="w-3 h-3" />
                    <span>{wo.estimatedHours ? `${wo.estimatedHours}h` : "1h (est)"}</span>
                  </div>

                  {/* Reassign Action */}
                  {onReassignWorkOrder && (
                    reassigningWoId === wo.id ? (
                      <div className="flex items-center gap-1.5">
                        <select
                          value={targetTechId}
                          onChange={(e) => setTargetTechId(e.target.value)}
                          disabled={isSubmitting}
                          className="h-7 text-xs rounded border border-border bg-background px-2 font-medium"
                        >
                          <option value="" disabled>Select technician...</option>
                          {technicians
                            .filter((t) => t.id !== technicianId && t.id !== "unassigned")
                            .map((t) => (
                              <option key={t.id} value={t.id}>
                                {t.name}
                              </option>
                            ))}
                        </select>
                        <Button
                          size="xs"
                          variant="default"
                          onClick={() => handleConfirmReassign(wo.id)}
                          disabled={!targetTechId || isSubmitting}
                          className="h-7 px-2 text-xs"
                        >
                          {isSubmitting ? "..." : "Save"}
                        </Button>
                        <Button
                          size="xs"
                          variant="ghost"
                          onClick={() => setReassigningWoId(null)}
                          className="h-7 px-1.5 text-xs text-muted-foreground"
                        >
                          Cancel
                        </Button>
                      </div>
                    ) : (
                      <Button
                        variant="outline"
                        size="xs"
                        onClick={() => handleStartReassign(wo)}
                        className="h-6 px-2 text-[11px] font-medium gap-1 text-muted-foreground hover:text-foreground cursor-pointer"
                      >
                        <ArrowRightLeft className="w-3 h-3" />
                        <span>Reassign</span>
                      </Button>
                    )
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default WorkloadCellDrawer;

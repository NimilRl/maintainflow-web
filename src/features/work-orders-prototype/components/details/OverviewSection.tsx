/**
 * @file OverviewSection.tsx
 * @description Section A: Overview of manufacturing work order requirements,
 * operational impact, production schedules, and departmental context.
 */
import React from "react";
import { format, parseISO } from "date-fns";
import {
  FileText,
  AlertTriangle,
  Clock,
  Calendar,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { PrototypeWorkOrder } from "../../types";

export interface OverviewSectionProps {
  workOrder: PrototypeWorkOrder;
}

export function OverviewSection({ workOrder }: OverviewSectionProps) {
  return (
    <Card className="border border-border bg-card">
      <CardHeader className="p-4 pb-2 border-b border-border/60">
        <CardTitle className="text-sm font-semibold flex items-center gap-2 text-foreground">
          <FileText className="w-4 h-4 text-primary" />
          Section A: Operational Overview & Impact
        </CardTitle>
      </CardHeader>

      <CardContent className="p-4 space-y-4">
        {/* Description Block */}
        <div className="space-y-1">
          <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
            Work Description & Symptoms
          </span>
          <p className="text-xs sm:text-sm text-foreground leading-relaxed whitespace-pre-wrap">
            {workOrder.description || "No specific detailed description provided."}
          </p>
        </div>

        {/* Operational Impact Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3 rounded-lg bg-muted/40 border border-border">
          <div className="space-y-0.5">
            <span className="text-[11px] text-muted-foreground block">Production Impact</span>
            <div className="flex items-center gap-1.5">
              {workOrder.isProductionStopped ? (
                <span className="text-xs font-bold text-danger flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-danger animate-pulse" />
                  Stopped
                </span>
              ) : workOrder.productionImpact === "reduced_production" ? (
                <span className="text-xs font-semibold text-warning">Reduced Output</span>
              ) : (
                <span className="text-xs font-medium text-success">No Disruption</span>
              )}
            </div>
          </div>

          <div className="space-y-0.5">
            <span className="text-[11px] text-muted-foreground block">Equipment Status</span>
            <span className="text-xs font-medium capitalize text-foreground">
              {workOrder.equipmentStatus.replace("_", " ")}
            </span>
          </div>

          <div className="space-y-0.5">
            <span className="text-[11px] text-muted-foreground block">Expected Downtime</span>
            <span className="text-xs font-mono font-bold text-foreground">
              {workOrder.expectedDowntimeHours} hours
            </span>
          </div>

          <div className="space-y-0.5">
            <span className="text-[11px] text-muted-foreground block">Estimated Labor</span>
            <span className="text-xs font-mono font-bold text-foreground">
              {workOrder.estimatedLaborHours} hours
            </span>
          </div>
        </div>

        {/* Schedule & Request Details */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="p-2.5 rounded border border-border bg-card space-y-1">
            <span className="text-muted-foreground flex items-center gap-1 text-[11px]">
              <Calendar className="w-3 h-3" />
              Requested Information
            </span>
            <div className="font-medium text-foreground">{workOrder.requestedBy}</div>
            <div className="text-muted-foreground text-[11px]">
              Dept: {workOrder.department} • Site: {workOrder.site}
            </div>
          </div>

          <div className="p-2.5 rounded border border-border bg-card space-y-1">
            <span className="text-muted-foreground flex items-center gap-1 text-[11px]">
              <Clock className="w-3 h-3" />
              Scheduled Window
            </span>
            <div className="font-mono text-foreground font-medium">
              {workOrder.scheduledStart
                ? format(parseISO(workOrder.scheduledStart), "MMM dd, yyyy HH:mm")
                : "Not Scheduled"}
            </div>
            <div className="text-muted-foreground text-[11px]">
              End: {workOrder.scheduledEnd ? format(parseISO(workOrder.scheduledEnd), "HH:mm") : "Flexible"}
            </div>
          </div>

          <div className="p-2.5 rounded border border-border bg-card space-y-1">
            <span className="text-muted-foreground flex items-center gap-1 text-[11px]">
              <AlertTriangle className="w-3 h-3" />
              Target Due Date
            </span>
            <div className="font-mono text-foreground font-bold">
              {format(parseISO(workOrder.dueDate), "MMM dd, yyyy")}
            </div>
            <div className="text-muted-foreground text-[11px]">
              Created: {format(parseISO(workOrder.createdDate), "MMM dd, yyyy")}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

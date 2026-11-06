"use client";

import React from "react";
import {
  Boxes,
  Zap,
  Activity,
  Pencil,
  Trash2,
  Link2,
  Unlink,
  Clock,
  Gauge,
  User,
  AlertTriangle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { Meter } from "../types";

interface MeterCardProps {
  meter: Meter;
  onSubmitReading: (meter: Meter) => void;
  onEdit: (meter: Meter) => void;
  onDelete: (meter: Meter) => void;
  onLinkEquipment: (meter: Meter) => void;
  onUnlinkEquipment: (meter: Meter) => void;
}

export function MeterCard({
  meter,
  onSubmitReading,
  onEdit,
  onDelete,
  onLinkEquipment,
  onUnlinkEquipment,
}: MeterCardProps) {
  const isTriggerActive = Boolean(meter.triggerEnabled);

  // Next target calculation for cumulative / recurring meters
  let nextTriggerTarget: number | null = null;
  if (isTriggerActive && meter.triggerCondition === "every_n_units" && meter.triggerThreshold) {
    nextTriggerTarget = (meter.lastTriggerValue ?? 0) + meter.triggerThreshold;
  }

  const getPriorityBadgeVariant = (priority?: string | null) => {
    switch (priority) {
      case "critical":
        return "bg-destructive/15 text-destructive border-destructive/30";
      case "high":
        return "bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/30";
      case "medium":
        return "bg-blue-500/15 text-blue-700 dark:text-blue-400 border-blue-500/30";
      default:
        return "bg-muted text-muted-foreground border-border";
    }
  };

  return (
    <div className="flex flex-col rounded-xl border border-border bg-card p-4 sm:p-5 gap-4 shadow-2xs hover:border-primary/30 transition-all text-left">
      {/* Top Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div className="space-y-1.5 flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="text-base font-semibold text-foreground truncate">
              {meter.name}
            </h3>
            <Badge variant="outline" className="text-xs h-5 font-mono px-2">
              {meter.unitOfMeasure}
            </Badge>
            <Badge variant="secondary" className="text-xs h-5 capitalize px-2">
              {meter.type?.toLowerCase()}
            </Badge>
            {meter.isCumulative && (
              <Badge variant="outline" className="text-[11px] h-5 px-2 bg-muted/40">
                Cumulative
              </Badge>
            )}
          </div>

          {/* Bound Equipment / Asset */}
          <div className="flex items-center gap-2 flex-wrap pt-0.5">
            {meter.asset ? (
              <div className="inline-flex items-center gap-2 text-xs font-medium bg-primary/10 text-primary px-2.5 py-1 rounded-md border border-primary/20">
                <Boxes className="w-3.5 h-3.5 shrink-0" />
                <span>
                  Equipment: <strong>{meter.asset.name}</strong>
                  {meter.asset.assetTag ? ` (${meter.asset.assetTag})` : ""}
                </span>
                <div className="flex items-center gap-1 border-l border-primary/30 pl-1.5 ml-1">
                  <button
                    type="button"
                    onClick={() => onLinkEquipment(meter)}
                    title="Change Equipment"
                    className="hover:underline cursor-pointer text-[11px] opacity-80 hover:opacity-100"
                  >
                    Change
                  </button>
                  <span className="text-primary/40">•</span>
                  <button
                    type="button"
                    onClick={() => onUnlinkEquipment(meter)}
                    title="Unlink Equipment"
                    className="hover:text-destructive cursor-pointer text-[11px] opacity-80 hover:opacity-100"
                  >
                    Unlink
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => onLinkEquipment(meter)}
                className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground font-medium border border-dashed border-border rounded-md px-2.5 py-1 hover:bg-muted/50 transition-colors cursor-pointer"
              >
                <Link2 className="w-3.5 h-3.5 text-primary" />
                <span>+ Link to Equipment</span>
              </button>
            )}

            {meter.frequency && (
              <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                <Clock className="w-3 h-3" />
                Inspection: Every {meter.frequency}
              </span>
            )}
          </div>
        </div>

        {/* Quick Actions */}
        <div className="flex items-center gap-2 shrink-0 self-start sm:self-center">
          <Button
            size="sm"
            variant="default"
            className="gap-1.5 h-8 text-xs cursor-pointer shadow-xs"
            onClick={() => onSubmitReading(meter)}
          >
            <Activity className="h-3.5 w-3.5" />
            Record Reading
          </Button>

          <Button
            size="sm"
            variant="outline"
            className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground cursor-pointer"
            onClick={() => onEdit(meter)}
            title="Edit Meter & PM Rules"
          >
            <Pencil className="h-3.5 w-3.5" />
            <span className="sr-only">Edit</span>
          </Button>

          <Button
            size="sm"
            variant="outline"
            className="h-8 w-8 p-0 text-muted-foreground hover:text-destructive cursor-pointer"
            onClick={() => onDelete(meter)}
            title="Delete Meter"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span className="sr-only">Delete</span>
          </Button>
        </div>
      </div>

      {/* Condition-Based Preventive Maintenance (PM) Trigger Banner */}
      {isTriggerActive ? (
        <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 dark:bg-amber-950/20 p-3 sm:p-3.5 space-y-2">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 dark:text-amber-300 bg-amber-500/15 px-2 py-0.5 rounded border border-amber-500/25">
                <Zap className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                PM Trigger Active
              </span>

              <span className="text-xs text-muted-foreground">
                {meter.triggerCondition === "every_n_units" && (
                  <>
                    Condition: Every{" "}
                    <strong className="text-foreground">
                      {meter.triggerThreshold} {meter.unitOfMeasure}
                    </strong>
                  </>
                )}
                {meter.triggerCondition === "greater_than" && (
                  <>
                    Condition: Reading &gt;{" "}
                    <strong className="text-foreground">
                      {meter.triggerThreshold} {meter.unitOfMeasure}
                    </strong>
                  </>
                )}
                {meter.triggerCondition === "less_than" && (
                  <>
                    Condition: Reading &lt;{" "}
                    <strong className="text-foreground">
                      {meter.triggerThreshold} {meter.unitOfMeasure}
                    </strong>
                  </>
                )}
              </span>
            </div>

            {nextTriggerTarget !== null && (
              <span className="text-xs font-medium text-foreground bg-card border border-border/80 px-2 py-0.5 rounded shadow-2xs">
                Next PM Work Order at:{" "}
                <span className="font-mono font-bold text-primary">
                  {nextTriggerTarget.toLocaleString()} {meter.unitOfMeasure}
                </span>
                {meter.lastTriggerValue !== null && (
                  <span className="text-muted-foreground text-[11px] ml-1.5 font-normal">
                    (Last: {meter.lastTriggerValue} {meter.unitOfMeasure})
                  </span>
                )}
              </span>
            )}
          </div>

          {/* Generated Work Order Details */}
          <div className="flex flex-wrap items-center gap-3 text-xs pt-1 border-t border-amber-500/20 text-muted-foreground">
            <div className="flex items-center gap-1.5 text-foreground font-medium">
              <span>Auto-Generates:</span>
              <span className="underline decoration-muted-foreground/50">
                {meter.pmTitle || "Preventive Maintenance Work Order"}
              </span>
            </div>

            {meter.pmPriority && (
              <span
                className={`text-[10px] font-semibold px-1.5 py-0.5 rounded border capitalize ${getPriorityBadgeVariant(
                  meter.pmPriority
                )}`}
              >
                {meter.pmPriority} Priority
              </span>
            )}

            {meter.pmAssignee && (
              <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                <User className="h-3 w-3" />
                Assignee: {meter.pmAssignee.firstName} {meter.pmAssignee.lastName}
              </span>
            )}

            <button
              type="button"
              onClick={() => onEdit(meter)}
              className="text-[11px] text-primary hover:underline font-medium ml-auto cursor-pointer"
            >
              Configure Rule →
            </button>
          </div>
        </div>
      ) : (
        <div className="rounded-lg border border-dashed border-border bg-muted/20 px-3.5 py-2.5 flex items-center justify-between text-xs text-muted-foreground">
          <span>No condition-based PM trigger configured for this meter.</span>
          <button
            type="button"
            onClick={() => onEdit(meter)}
            className="inline-flex items-center gap-1 text-primary hover:underline font-medium cursor-pointer"
          >
            <Zap className="h-3.5 w-3.5 text-amber-500" />
            + Configure PM Trigger
          </button>
        </div>
      )}
    </div>
  );
}

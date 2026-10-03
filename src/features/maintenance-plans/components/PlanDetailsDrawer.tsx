/**
 * @file PlanDetailsDrawer.tsx
 * @description Slide-over details drawer for a Planned Maintenance schedule.
 * Opens upon row click in the Maintenance Plans table.
 * Includes:
 * - Header hierarchy with title, active switch, priority badge, and edit/delete actions
 * - Calm 2-column metadata overview (Schedule, Asset, Assignee, Next Run, Last Run)
 * - Next 5 projected runs preview (via computeNextRuns)
 * - "Generated work orders" tab / list with pmId filter and link to WO detail
 * Follows rules.md: design tokens only, mono tabular-nums, sentence case.
 */
"use client";

import React from "react";
import { Edit2, Trash2 } from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { PriorityBadge } from "@/features/work-orders/components/PriorityBadge";
import { formatDate } from "@/lib/utils/formatters";
import { NextRunsPreview } from "./NextRunsPreview";
import { GeneratedWorkOrdersTab } from "./GeneratedWorkOrdersTab";
import type { MaintenancePlan } from "../types";

export interface PlanDetailsDrawerProps {
  plan: MaintenancePlan | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onEdit: (plan: MaintenancePlan) => void;
  onDelete: (plan: MaintenancePlan) => void;
  onToggle: (plan: MaintenancePlan) => Promise<void>;
  isToggling?: boolean;
  canManage?: boolean;
}

export function PlanDetailsDrawer({
  plan,
  open,
  onOpenChange,
  onEdit,
  onDelete,
  onToggle,
  isToggling = false,
  canManage = true,
}: PlanDetailsDrawerProps) {
  if (!plan) return null;

  const scheduleLabel =
    plan.frequency === "daily"
      ? "Daily"
      : plan.frequency === "weekly"
      ? "Weekly"
      : plan.frequency === "monthly"
      ? "Monthly"
      : `Every ${plan.intervalDays || 1} days`;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="data-[side=right]:w-full data-[side=right]:max-w-full sm:data-[side=right]:w-[520px] sm:data-[side=right]:max-w-[520px] overflow-y-auto p-6 space-y-6"
      >
        {/* Header section */}
        <SheetHeader className="p-0 space-y-3.5">
          <div className="pr-8">
            <SheetTitle className="text-lg font-bold tracking-tight text-foreground leading-snug">
              {plan.title}
            </SheetTitle>
            <SheetDescription className="sr-only">
              Maintenance plan details and scheduled work order history for {plan.title}
            </SheetDescription>
            {plan.description && (
              <p className="mt-1 text-xs text-muted-foreground leading-relaxed">
                {plan.description}
              </p>
            )}

            <div className="mt-3 flex items-center gap-3 flex-wrap">
              <PriorityBadge priority={plan.priority} variant="compact" />

              <div className="flex items-center gap-2 pl-1">
                <Switch
                  checked={plan.isActive}
                  onCheckedChange={() => onToggle(plan)}
                  disabled={!canManage || isToggling}
                  aria-label={plan.isActive ? "Deactivate plan" : "Activate plan"}
                />
                <span className="text-xs font-medium text-foreground">
                  {plan.isActive ? "Active" : "Paused"}
                </span>
              </div>
            </div>
          </div>

          {/* Grouped Actions near Header */}
          {canManage && (
            <div className="flex items-center gap-2 pt-1">
              <Button
                variant="outline"
                size="sm"
                className="h-8 gap-1.5 text-xs font-medium cursor-pointer"
                onClick={() => onEdit(plan)}
                aria-label={`Edit ${plan.title}`}
              >
                <Edit2 className="size-3.5" aria-hidden="true" />
                Edit plan
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="h-8 gap-1.5 text-xs font-medium text-danger hover:text-danger hover:bg-danger/10 border-danger/30 cursor-pointer"
                onClick={() => onDelete(plan)}
                aria-label={`Delete ${plan.title}`}
              >
                <Trash2 className="size-3.5" aria-hidden="true" />
                Delete
              </Button>
            </div>
          )}
        </SheetHeader>

        <Separator />

        {/* Overview — 2-column metadata */}
        <div className="space-y-3">
          <h3 className="text-xs font-semibold text-muted-foreground">
            Overview
          </h3>
          <div className="grid grid-cols-2 gap-x-4 gap-y-3.5 text-xs">
            <div>
              <span className="block text-[11px] text-muted-foreground font-medium">Schedule</span>
              <span className="font-medium text-foreground mt-0.5 block">{scheduleLabel}</span>
            </div>

            <div>
              <span className="block text-[11px] text-muted-foreground font-medium">Asset</span>
              <span className="font-medium text-foreground mt-0.5 block truncate">
                {plan.asset ? plan.asset.name : "None (General)"}
              </span>
            </div>

            <div>
              <span className="block text-[11px] text-muted-foreground font-medium">Assigned to</span>
              <span className="font-medium text-foreground mt-0.5 block truncate">
                {plan.assignee ? `${plan.assignee.firstName} ${plan.assignee.lastName}` : "Unassigned"}
              </span>
            </div>

            <div>
              <span className="block text-[11px] text-muted-foreground font-medium">Next run</span>
              <span className="font-mono tabular-nums text-foreground mt-0.5 block font-medium">
                {plan.nextRunAt ? formatDate(plan.nextRunAt) : "–"}
              </span>
            </div>

            <div>
              <span className="block text-[11px] text-muted-foreground font-medium">Last run</span>
              <span className="font-mono tabular-nums text-foreground mt-0.5 block">
                {plan.lastRunAt ? formatDate(plan.lastRunAt) : "Never"}
              </span>
            </div>

            <div>
              <span className="block text-[11px] text-muted-foreground font-medium">Created</span>
              <span className="font-mono tabular-nums text-muted-foreground mt-0.5 block">
                {formatDate(plan.createdAt)}
              </span>
            </div>
          </div>
        </div>

        <Separator />

        {/* Next runs projection */}
        <div className="space-y-2">
          <h3 className="text-xs font-semibold text-muted-foreground">
            Schedule projection
          </h3>
          <NextRunsPreview
            frequency={plan.frequency}
            intervalDays={plan.intervalDays}
            baseDate={plan.nextRunAt || new Date()}
            includeBaseDate={Boolean(plan.nextRunAt)}
            title="Next 5 scheduled runs"
          />
        </div>

        <Separator />

        {/* Generated Work Orders */}
        <div className="space-y-3 pb-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold text-muted-foreground">
              Generated work orders
            </h3>
          </div>
          <GeneratedWorkOrdersTab planId={plan.id} />
        </div>
      </SheetContent>
    </Sheet>
  );
}

export default PlanDetailsDrawer;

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

import React, { useEffect } from "react";
import Link from "next/link";
import { Edit2, Trash2, SkipForward, Play } from "lucide-react";
import { toast } from "sonner";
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
import { WorkOrderStatusBadge } from "@/features/work-orders/components/WorkOrderStatusBadge";
import type { WorkOrderStatus } from "@/features/work-orders/types";
import { formatDate } from "@/lib/utils/formatters";
import { NextRunsPreview } from "./NextRunsPreview";
import { SchedulePreview } from "./SchedulePreview";
import { GeneratedWorkOrdersTab } from "./GeneratedWorkOrdersTab";
import type { MaintenancePlan, MaintenancePlanDetail } from "../types";
import { useMaintenancePlanDetail } from "../hooks/useMaintenancePlanDetail";
import { formatScheduleSummary } from "../scheduleSummary";
import { formatInZoneWithAbbr } from "../tzHelpers";

export interface PlanDetailsDrawerProps {
  plan: MaintenancePlan | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onEdit: (plan: MaintenancePlan) => void;
  onDelete: (plan: MaintenancePlan) => void;
  onToggle: (plan: MaintenancePlan) => Promise<void>;
  onRunNow?: (plan: MaintenancePlan) => void;
  onSkipNext?: (plan: MaintenancePlan) => void;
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
  onRunNow,
  onSkipNext,
  isToggling = false,
  canManage = true,
}: PlanDetailsDrawerProps) {
  const { plan: detailedPlan, isError } = useMaintenancePlanDetail(
    open && plan?.id ? plan.id : null
  );

  useEffect(() => {
    if (isError && open) {
      toast.error("Plan not found or has been deleted");
      onOpenChange(false);
    }
  }, [isError, open, onOpenChange]);

  if (!plan) return null;

  const effectivePlan = (detailedPlan || plan) as MaintenancePlanDetail;
  const canRunNow = Boolean(effectivePlan.isActive);
  const runNowTooltip = !effectivePlan.isActive
    ? "Plan is paused"
    : "Run plan now";

  const canSkipNext = Boolean(effectivePlan.isActive && effectivePlan.nextRunAt);
  const skipTooltip = !effectivePlan.isActive
    ? "Plan is paused"
    : !effectivePlan.nextRunAt
    ? "Plan has no scheduled runs remaining"
    : "Skip the next scheduled run";

  const scheduleSummaryText = plan.schedule
    ? formatScheduleSummary(plan.schedule)
    : plan.frequency === "daily"
    ? "Every day"
    : plan.frequency === "weekly"
    ? "Every week"
    : plan.frequency === "monthly"
    ? "Every month"
    : `Every ${plan.intervalDays || 1} days`;

  const dueWindowText = plan.dueInHours
    ? plan.dueInHours % 24 === 0
      ? `${plan.dueInHours / 24} days (${plan.dueInHours} hours)`
      : `${plan.dueInHours} hours`
    : "7 days (default)";

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="data-[side=right]:w-full data-[side=right]:max-w-full sm:data-[side=right]:w-[520px] sm:data-[side=right]:max-w-[520px] overflow-y-auto scroll-thin p-6 space-y-6"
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
            <div className="flex items-center gap-2 pt-1 flex-wrap">
              <Button
                variant="outline"
                size="sm"
                className="h-8 gap-1.5 text-xs font-medium cursor-pointer"
                onClick={() => onRunNow?.(effectivePlan)}
                disabled={!canRunNow}
                title={runNowTooltip}
                aria-label={`Run now for ${effectivePlan.title}`}
              >
                <Play className="size-3.5" aria-hidden="true" />
                Run now
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="h-8 gap-1.5 text-xs font-medium cursor-pointer"
                onClick={() => onSkipNext?.(effectivePlan)}
                disabled={!canSkipNext}
                title={skipTooltip}
                aria-label={`Skip next run for ${effectivePlan.title}`}
              >
                <SkipForward className="size-3.5" aria-hidden="true" />
                Skip next run
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="h-8 gap-1.5 text-xs font-medium cursor-pointer"
                onClick={() => onEdit(effectivePlan)}
                aria-label={`Edit ${effectivePlan.title}`}
              >
                <Edit2 className="size-3.5" aria-hidden="true" />
                Edit plan
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="h-8 gap-1.5 text-xs font-medium text-danger hover:text-danger hover:bg-danger/10 border-danger/30 cursor-pointer"
                onClick={() => onDelete(effectivePlan)}
                aria-label={`Delete ${effectivePlan.title}`}
              >
                <Trash2 className="size-3.5" aria-hidden="true" />
                Delete
              </Button>
            </div>
          )}
        </SheetHeader>

        <Separator />

        {/* Overview — metadata */}
        <div className="space-y-3">
          <h3 className="text-xs font-semibold text-muted-foreground">
            Overview
          </h3>
          <div className="grid grid-cols-2 gap-x-4 gap-y-3.5 text-xs">
            <div className="col-span-2">
              <span className="block text-[11px] text-muted-foreground font-medium">Schedule</span>
              <span className="font-medium text-foreground mt-0.5 block leading-relaxed">
                {scheduleSummaryText}
              </span>
            </div>

            <div>
              <span className="block text-[11px] text-muted-foreground font-medium">Asset</span>
              <span className="font-medium text-foreground mt-0.5 block truncate">
                {effectivePlan.asset ? effectivePlan.asset.name : "None (General)"}
              </span>
            </div>

            <div>
              <span className="block text-[11px] text-muted-foreground font-medium">Assigned to</span>
              <span className="font-medium text-foreground mt-0.5 block truncate">
                {effectivePlan.assignee ? `${effectivePlan.assignee.firstName} ${effectivePlan.assignee.lastName}` : "Unassigned"}
              </span>
            </div>

            <div>
              <span className="block text-[11px] text-muted-foreground font-medium">Next run</span>
              <span className="font-mono tabular-nums text-foreground mt-0.5 block font-medium">
                {effectivePlan.nextRunAt ? formatInZoneWithAbbr(effectivePlan.nextRunAt, effectivePlan.schedule?.timezone) : "–"}
              </span>
            </div>

            <div>
              <span className="block text-[11px] text-muted-foreground font-medium">Last run</span>
              <span className="font-mono tabular-nums text-foreground mt-0.5 block">
                {effectivePlan.lastRunAt ? formatInZoneWithAbbr(effectivePlan.lastRunAt, effectivePlan.schedule?.timezone) : "Never"}
              </span>
            </div>

            <div>
              <span className="block text-[11px] text-muted-foreground font-medium">Last work order</span>
              {effectivePlan.lastWorkOrder ? (
                <div className="flex items-center gap-1.5 mt-0.5">
                  <Link
                    href={`/work-orders/${effectivePlan.lastWorkOrder.id}`}
                    className="font-mono tabular-nums text-xs font-semibold text-foreground hover:underline"
                  >
                    {effectivePlan.lastWorkOrder.woNumber}
                  </Link>
                  <WorkOrderStatusBadge
                    status={effectivePlan.lastWorkOrder.status as WorkOrderStatus}
                    variant="compact"
                  />
                </div>
              ) : (
                <span className="font-mono tabular-nums text-muted-foreground mt-0.5 block text-xs">
                  None yet
                </span>
              )}
            </div>

            <div>
              <span className="block text-[11px] text-muted-foreground font-medium">Work order due after</span>
              <span className="font-medium text-foreground mt-0.5 block">
                {dueWindowText}
              </span>
            </div>

            <div>
              <span className="block text-[11px] text-muted-foreground font-medium">Skip if open</span>
              <span className="font-medium text-foreground mt-0.5 block">
                {effectivePlan.skipIfOpen ? "Enabled" : "Disabled"}
              </span>
            </div>

            {effectivePlan.schedule?.maxRuns && (
              <div>
                <span className="block text-[11px] text-muted-foreground font-medium">Runs</span>
                <span className="font-mono tabular-nums text-foreground mt-0.5 block font-medium">
                  {effectivePlan.runsCount ?? 0} of {effectivePlan.schedule.maxRuns}
                </span>
              </div>
            )}

            <div>
              <span className="block text-[11px] text-muted-foreground font-medium">Created</span>
              <span className="font-mono tabular-nums text-muted-foreground mt-0.5 block">
                {formatDate(effectivePlan.createdAt)}
              </span>
            </div>
          </div>
        </div>

        <Separator />

        {/* Schedule projection */}
        <div className="space-y-2">
          <h3 className="text-xs font-semibold text-muted-foreground">
            Schedule projection
          </h3>
          {effectivePlan.schedule ? (
            <SchedulePreview
              schedule={effectivePlan.schedule}
              planTimezone={effectivePlan.schedule.timezone}
              title="Next 5 scheduled runs"
            />
          ) : (
            <NextRunsPreview
              frequency={effectivePlan.frequency}
              intervalDays={effectivePlan.intervalDays}
              baseDate={effectivePlan.nextRunAt || new Date()}
              includeBaseDate={Boolean(effectivePlan.nextRunAt)}
              title="Next 5 scheduled runs"
              subtitle="Legacy plan: dates after the next run follow the old rules."
            />
          )}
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

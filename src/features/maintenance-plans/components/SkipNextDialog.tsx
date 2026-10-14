/**
 * @file SkipNextDialog.tsx
 * @description Confirmation modal for skipping the next scheduled run of a maintenance plan.
 * Advances nextRunAt with 0 work orders created and no runsCount change.
 * Probes POST /preventive-maintenance/preview to calculate subsequent run date.
 * Follows rules.md: design tokens only, sentence case, zero 'any'.
 */
"use client";

import React from "react";
import { useQuery } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { preventiveMaintenanceControllerPreview } from "@/lib/api/generated/preventive-maintenance/preventive-maintenance";
import type { MaintenancePlan } from "../types";
import { formatInZoneWithAbbr } from "../tzHelpers";

export interface SkipNextDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  plan: MaintenancePlan | null;
  onConfirm: (plan: MaintenancePlan) => Promise<void>;
  isSkipping?: boolean;
}

export function SkipNextDialog({
  open,
  onOpenChange,
  plan,
  onConfirm,
  isSkipping = false,
}: SkipNextDialogProps) {
  const canPreview = Boolean(open && plan && plan.schedule && plan.nextRunAt);
  const nextFrom = plan?.nextRunAt
    ? new Date(new Date(plan.nextRunAt).getTime() + 1000).toISOString()
    : "";

  const { data: subsequentRunDate, isLoading: isPreviewLoading } = useQuery({
    queryKey: ["skip-next-preview", plan?.id, plan?.nextRunAt],
    queryFn: async () => {
      if (!plan?.schedule || !nextFrom) return null;
      const res = await preventiveMaintenanceControllerPreview({
        schedule: plan.schedule,
        from: nextFrom,
        count: 1,
      });
      const data = (res as { data?: { occurrences?: string[] } })?.data;
      const occurrences = data?.occurrences;
      if (Array.isArray(occurrences) && occurrences.length > 0 && occurrences[0]) {
        return occurrences[0];
      }
      return null;
    },
    enabled: canPreview,
    staleTime: 30_000,
  });

  if (!plan) return null;

  const currentRunFormatted = plan.nextRunAt
    ? formatInZoneWithAbbr(plan.nextRunAt, plan.schedule?.timezone)
    : "the scheduled date";

  const subsequentRunFormatted = subsequentRunDate
    ? formatInZoneWithAbbr(subsequentRunDate, plan.schedule?.timezone)
    : null;

  const handleConfirm = async () => {
    await onConfirm(plan);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[440px]">
        <DialogHeader>
          <DialogTitle className="text-base font-semibold text-foreground">
            Skip next run
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground mt-1.5 leading-relaxed">
            Skip the run on <span className="font-medium text-foreground">{currentRunFormatted}</span>? No work order is created and the run count stays the same.
          </DialogDescription>
        </DialogHeader>

        {/* Projected subsequent run */}
        {isPreviewLoading ? (
          <div className="flex items-center gap-2 py-1 text-xs text-muted-foreground">
            <Loader2 className="size-3 animate-spin" />
            <span>Calculating the following run…</span>
          </div>
        ) : subsequentRunFormatted ? (
          <p className="text-xs text-muted-foreground bg-muted/40 rounded-md p-2.5 border border-border/50">
            The run after that is <span className="font-medium text-foreground">{subsequentRunFormatted}</span>.
          </p>
        ) : null}

        <DialogFooter className="mt-4 gap-2 sm:gap-0">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onOpenChange(false)}
            disabled={isSkipping}
            className="cursor-pointer"
          >
            Cancel
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={handleConfirm}
            disabled={isSkipping}
            className="cursor-pointer gap-1.5"
          >
            {isSkipping && <Loader2 className="size-3.5 animate-spin" />}
            Skip run
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default SkipNextDialog;

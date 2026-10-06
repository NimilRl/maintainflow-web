/**
 * @file RunNowDialog.tsx
 * @description Confirmation modal for manually running a Planned Maintenance plan immediately.
 * Creates an immediate work order while keeping schedule nextRunAt and runsCount unchanged.
 * Handles 4 states, friendly error messages, and in-dialog Retry.
 * Follows rules.md: design tokens only, sentence case, zero 'any', under 200 lines.
 */
"use client";

import React, { useState } from "react";
import { Loader2, Play, AlertCircle } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ApiError } from "@/lib/api/client";
import type { MaintenancePlan } from "../types";
import { formatInZoneWithAbbr } from "../tzHelpers";

export interface RunNowDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  plan: MaintenancePlan | null;
  onConfirm: (plan: MaintenancePlan) => Promise<unknown>;
  isPending?: boolean;
}

export function RunNowDialog({
  open,
  onOpenChange,
  plan,
  onConfirm,
  isPending = false,
}: RunNowDialogProps) {
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [internalRunning, setInternalRunning] = useState(false);

  if (!plan) return null;

  const isRunning = isPending || internalRunning;

  const nextRunFormatted = plan.nextRunAt
    ? formatInZoneWithAbbr(plan.nextRunAt, plan.schedule?.timezone)
    : "not scheduled";

  const handleOpenChange = (val: boolean) => {
    if (isRunning) return;
    if (!val) {
      setErrorMessage(null);
      setInternalRunning(false);
    }
    onOpenChange(val);
  };

  const handleCancel = () => {
    setErrorMessage(null);
    setInternalRunning(false);
    onOpenChange(false);
  };

  const handleRunNow = async () => {
    if (isRunning) return;
    setInternalRunning(true);
    setErrorMessage(null);
    try {
      await onConfirm(plan);
      setErrorMessage(null);
      onOpenChange(false);
    } catch (err: unknown) {
      if (err instanceof ApiError && (err.status === 403 || err.status === 404)) {
        setErrorMessage(null);
        onOpenChange(false);
        return;
      }
      const message =
        err instanceof Error ? err.message : "Failed to run plan. Please try again.";
      setErrorMessage(message);
    } finally {
      setInternalRunning(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-[440px]">
        <DialogHeader className="space-y-3">
          <div className="flex items-center gap-3">
            <div className="size-8 rounded-lg bg-section-work-tint flex items-center justify-center shrink-0 text-section-work-fg border border-section-work-fg/20">
              <Play className="size-4" aria-hidden="true" />
            </div>
            <DialogTitle className="text-base font-semibold text-foreground">
              Run now
            </DialogTitle>
          </div>
          <DialogDescription className="text-xs text-muted-foreground leading-relaxed">
            Creates a work order now for{" "}
            <span className="font-medium text-foreground">{plan.title}</span>. The
            schedule does not change, the next run stays{" "}
            <span className="font-mono text-foreground">{nextRunFormatted}</span>.
          </DialogDescription>
        </DialogHeader>

        {errorMessage && (
          <div
            className="rounded-md bg-destructive/10 p-3 text-xs text-destructive flex items-center gap-2 border border-destructive/20 my-1"
            role="alert"
          >
            <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
            <span className="font-medium leading-relaxed">{errorMessage}</span>
          </div>
        )}

        <DialogFooter className="mt-4 gap-2 sm:gap-0">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleCancel}
            disabled={isRunning}
            className="cursor-pointer"
          >
            Cancel
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={handleRunNow}
            disabled={isRunning}
            className="cursor-pointer gap-1.5"
          >
            {isRunning && <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />}
            {errorMessage ? "Retry" : "Run now"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default RunNowDialog;

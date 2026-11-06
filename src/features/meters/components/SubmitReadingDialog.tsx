"use client";

import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import Link from "next/link";
import {
  Activity,
  Zap,
  CheckCircle2,
  ExternalLink,
  AlertCircle,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { Meter, SubmitReadingResponse, TriggeredWorkOrderSummary } from "../types";

const readingSchema = z.object({
  value: z
    .string()
    .min(1, "Value is required")
    .refine((v) => !isNaN(parseFloat(v)), "Must be a valid number"),
});

type ReadingValues = z.infer<typeof readingSchema>;

interface SubmitReadingDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  meter: Meter | null;
  onSubmit: (value: number) => Promise<SubmitReadingResponse | void>;
  isSubmitting: boolean;
}

export function SubmitReadingDialog({
  open,
  onOpenChange,
  meter,
  onSubmit,
  isSubmitting,
}: SubmitReadingDialogProps) {
  const [triggeredWo, setTriggeredWo] = useState<TriggeredWorkOrderSummary | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ReadingValues>({
    resolver: zodResolver(readingSchema),
    defaultValues: { value: "" },
  });

  const handleClose = () => {
    reset();
    setTriggeredWo(null);
    onOpenChange(false);
  };

  const handleReadingSubmit = async (values: ReadingValues) => {
    const num = parseFloat(values.value);
    const result = await onSubmit(num);
    if (result && result.triggeredWorkOrder) {
      setTriggeredWo(result.triggeredWorkOrder);
    } else {
      handleClose();
    }
  };

  if (!meter) return null;

  // Calculate next trigger target for display
  let pmTriggerText = "";
  if (meter.triggerEnabled && meter.triggerThreshold) {
    if (meter.triggerCondition === "every_n_units") {
      const nextTarget = (meter.lastTriggerValue ?? 0) + meter.triggerThreshold;
      pmTriggerText = `Next PM Work Order generates at ${nextTarget} ${meter.unitOfMeasure} (every ${meter.triggerThreshold} ${meter.unitOfMeasure}).`;
    } else if (meter.triggerCondition === "greater_than") {
      pmTriggerText = `Generates a PM Work Order if reading > ${meter.triggerThreshold} ${meter.unitOfMeasure}.`;
    } else if (meter.triggerCondition === "less_than") {
      pmTriggerText = `Generates a PM Work Order if reading < ${meter.triggerThreshold} ${meter.unitOfMeasure}.`;
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        {triggeredWo ? (
          /* Work Order Triggered Success State */
          <div className="space-y-4 py-2 text-center">
            <div className="mx-auto w-12 h-12 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <CheckCircle2 className="w-7 h-7" />
            </div>

            <div className="space-y-1">
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 dark:text-amber-300 bg-amber-500/15 px-2.5 py-0.5 rounded-full border border-amber-500/25">
                <Zap className="w-3 h-3 text-amber-600" />
                Condition-Based Maintenance Triggered!
              </span>
              <DialogTitle className="text-lg font-bold text-foreground">
                Work Order Automatically Generated
              </DialogTitle>
              <DialogDescription className="text-xs">
                The meter reading met the condition criteria. A new preventive maintenance work order has been created.
              </DialogDescription>
            </div>

            <div className="rounded-xl border border-border bg-muted/30 p-4 text-left space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono font-bold text-primary">
                  {triggeredWo.woNumber}
                </span>
                <span className="text-[10px] font-medium bg-primary/10 text-primary px-2 py-0.5 rounded">
                  Preventive
                </span>
              </div>
              <p className="text-sm font-semibold text-foreground">
                {triggeredWo.title}
              </p>
              {meter.asset && (
                <p className="text-xs text-muted-foreground">
                  Linked Asset: {meter.asset.name} ({meter.asset.assetTag})
                </p>
              )}
            </div>

            <div className="flex flex-col sm:flex-row gap-2 pt-2">
              <Link
                href={`/work-orders/${triggeredWo.id}`}
                onClick={handleClose}
                className={cn(buttonVariants({ variant: "default" }), "flex-1 gap-1.5")}
              >
                <ExternalLink className="w-4 h-4" />
                Open Work Order
              </Link>
              <Button
                type="button"
                variant="outline"
                onClick={handleClose}
              >
                Done
              </Button>
            </div>
          </div>
        ) : (
          /* Normal Reading Input Form */
          <>
            <DialogHeader>
              <div className="flex items-center gap-2">
                <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
                  <Activity className="h-4 w-4" />
                </div>
                <div>
                  <DialogTitle>Record Meter Reading</DialogTitle>
                  <DialogDescription>{meter.name}</DialogDescription>
                </div>
              </div>
            </DialogHeader>

            <form onSubmit={handleSubmit(handleReadingSubmit)} className="space-y-4 pt-1">
              {meter.triggerEnabled && pmTriggerText && (
                <div className="rounded-lg border border-amber-500/25 bg-amber-500/10 p-3 text-xs flex items-start gap-2.5 text-amber-900 dark:text-amber-200">
                  <Zap className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-semibold block">Condition Monitoring Active</span>
                    <p className="text-[11px] text-muted-foreground dark:text-amber-300/80">
                      {pmTriggerText}
                    </p>
                  </div>
                </div>
              )}

              <div className="space-y-1.5 text-left">
                <label className="text-xs font-medium text-foreground flex items-center justify-between">
                  <span>Reading Value</span>
                  <span className="text-xs font-mono font-semibold text-primary">
                    Unit: {meter.unitOfMeasure}
                  </span>
                </label>
                <Input
                  {...register("value")}
                  type="number"
                  min={0}
                  max={999999999}
                  step="any"
                  placeholder="0.0"
                  className="text-lg h-12 font-mono tabular-nums"
                  autoFocus
                  disabled={isSubmitting}
                />
                {errors.value && (
                  <p className="text-xs text-destructive">{errors.value.message}</p>
                )}
                {meter.isCumulative && (
                  <p className="text-[11px] text-muted-foreground flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" />
                    Cumulative odometer: enter current total reading.
                  </p>
                )}
              </div>

              <DialogFooter className="pt-2 flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleClose}
                  disabled={isSubmitting}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={isSubmitting}
                  className="gap-1.5"
                >
                  <Activity className="h-3.5 w-3.5" />
                  {isSubmitting ? "Recording…" : "Save Reading"}
                </Button>
              </DialogFooter>
            </form>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
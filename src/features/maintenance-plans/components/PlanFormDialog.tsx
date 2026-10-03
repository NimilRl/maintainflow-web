/**
 * @file PlanFormDialog.tsx
 * @description Modal dialog for creating and editing Planned Maintenance schedules.
 * Features:
 * - FormSelect for frequency (Daily, Weekly, Monthly, Custom) — yearly is NOT offered
 * - Interval field appears ONLY for Custom ("Every N days", 1-365) with helper text
 * - EntityCombobox for asset and assignee
 * - Embedded NextRunsPreview updating reactively
 * - Visible validation error banner and inline field errors
 * - Explanatory helper notes for first-run scheduling
 * Follows rules.md: design tokens only, sentence case, accessible.
 */
"use client";

import React, { useEffect, useState } from "react";
import { useForm, Controller, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { AlertCircle, CalendarCheck, Loader2 } from "lucide-react";
import { FormSelect, type FormSelectOption } from "@/components/shared/FormSelect";
import { EntityCombobox, type EntityOption } from "@/components/shared/EntityCombobox";
import { NextRunsPreview } from "./NextRunsPreview";
import { computeNextRuns } from "../computeNextRuns";
import { formatDate } from "@/lib/utils/formatters";
import {
  planSchema,
  type PlanFormValues,
  type MaintenancePlan,
  type CreatePlanInput,
  type UpdatePlanInput,
  type PmFrequency,
  type PmPriority,
} from "../types";

interface PlanFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  plan?: MaintenancePlan | null;
  onSubmit: (data: CreatePlanInput | UpdatePlanInput) => Promise<void>;
  assets: EntityOption[];
  users: EntityOption[];
  isSubmitting?: boolean;
}

const FREQUENCY_OPTIONS: FormSelectOption[] = [
  { label: "Daily", value: "daily" },
  { label: "Weekly", value: "weekly" },
  { label: "Monthly", value: "monthly" },
  { label: "Custom", value: "custom" },
];

const PRIORITY_OPTIONS: FormSelectOption[] = [
  { label: "None", value: "none" },
  { label: "Low", value: "low" },
  { label: "Medium", value: "medium" },
  { label: "High", value: "high" },
];

export function PlanFormDialog({
  open,
  onOpenChange,
  plan,
  onSubmit,
  assets,
  users,
  isSubmitting = false,
}: PlanFormDialogProps) {
  const isEditing = Boolean(plan);
  const [formErrorBanner, setFormErrorBanner] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors },
  } = useForm<PlanFormValues>({
    resolver: zodResolver(planSchema),
    defaultValues: {
      title: "",
      description: "",
      frequency: "monthly",
      intervalDays: null,
      assetId: null,
      assignedToUserId: null,
      priority: "medium",
    },
  });

  // Populate form on edit or reset on create
  useEffect(() => {
    if (open) {
      if (plan) {
        reset({
          title: plan.title,
          description: plan.description || "",
          frequency: plan.frequency,
          intervalDays: plan.intervalDays,
          assetId: plan.assetId,
          assignedToUserId: plan.assignedToUserId,
          priority: plan.priority,
        });
      } else {
        reset({
          title: "",
          description: "",
          frequency: "monthly",
          intervalDays: null,
          assetId: null,
          assignedToUserId: null,
          priority: "medium",
        });
      }
    }
  }, [open, plan, reset]);

  const watchedFrequency = (useWatch({ control, name: "frequency" }) || "monthly") as PmFrequency;
  const watchedInterval = useWatch({ control, name: "intervalDays" });

  const scheduleDiffers = Boolean(
    isEditing &&
    plan &&
    (watchedFrequency !== plan.frequency ||
      (watchedFrequency === "custom" && Number(watchedInterval || 0) !== Number(plan.intervalDays || 0)))
  );

  const newNextRunDate = React.useMemo(() => {
    if (!scheduleDiffers) return null;
    const runs = computeNextRuns({
      frequency: watchedFrequency,
      intervalDays: watchedFrequency === "custom" ? Number(watchedInterval) : undefined,
      baseDate: new Date(),
      count: 1,
    });
    return runs[0] ? formatDate(runs[0]) : null;
  }, [scheduleDiffers, watchedFrequency, watchedInterval]);

  const handleOpenChange = (nextOpen: boolean) => {
    setFormErrorBanner(null);
    onOpenChange(nextOpen);
  };

  const onValid = async (data: PlanFormValues) => {
    setFormErrorBanner(null);
    try {
      if (isEditing && plan) {
        const changes: UpdatePlanInput = {};
        let hasChanges = false;

        const newTitle = data.title.trim();
        if (newTitle !== plan.title) {
          changes.title = newTitle;
          hasChanges = true;
        }

        const newDesc = (data.description || "").trim();
        const oldDesc = (plan.description || "").trim();
        if (newDesc !== oldDesc) {
          changes.description = newDesc || undefined;
          hasChanges = true;
        }

        const newFreq = data.frequency;
        const newInterval = newFreq === "custom" && data.intervalDays ? Number(data.intervalDays) : null;
        const oldFreq = plan.frequency;
        const oldInterval = oldFreq === "custom" && plan.intervalDays ? Number(plan.intervalDays) : null;

        const scheduleChanged = newFreq !== oldFreq || newInterval !== oldInterval;
        if (scheduleChanged) {
          changes.frequency = newFreq;
          if (newFreq === "custom") {
            changes.intervalDays = newInterval;
          }
          hasChanges = true;
        }

        if (data.priority && data.priority !== plan.priority) {
          changes.priority = data.priority as PmPriority;
          hasChanges = true;
        }

        const newAssetId = data.assetId || null;
        const oldAssetId = plan.assetId || null;
        if (newAssetId !== oldAssetId) {
          changes.assetId = newAssetId;
          hasChanges = true;
        }

        const newAssigneeId = data.assignedToUserId || null;
        const oldAssigneeId = plan.assignedToUserId || null;
        if (newAssigneeId !== oldAssigneeId) {
          changes.assignedToUserId = newAssigneeId;
          hasChanges = true;
        }

        if (!hasChanges) {
          onOpenChange(false);
          return;
        }

        await onSubmit(changes);
        onOpenChange(false);
      } else {
        await onSubmit({
          title: data.title.trim(),
          description: data.description?.trim() || undefined,
          frequency: data.frequency,
          intervalDays: data.frequency === "custom" && data.intervalDays ? Number(data.intervalDays) : undefined,
          assetId: data.assetId || undefined,
          assignedToUserId: data.assignedToUserId || undefined,
          priority: (data.priority || "medium") as PmPriority,
        });
        onOpenChange(false);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Submission failed";
      setFormErrorBanner(msg);
    }
  };

  const onInvalid = () => {
    setFormErrorBanner("Please correct the highlighted fields before saving.");
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center gap-2 text-primary">
            <CalendarCheck className="size-5" />
            <DialogTitle>
              {isEditing ? "Edit maintenance plan" : "New maintenance plan"}
            </DialogTitle>
          </div>
          <DialogDescription>
            {isEditing
              ? "Update the schedule and assignment for this recurring maintenance plan."
              : "Create a recurring plan to automatically generate scheduled work orders."}
          </DialogDescription>
        </DialogHeader>

        {formErrorBanner && (
          <div
            className="flex items-center gap-2 p-3 text-xs rounded-md bg-destructive/15 text-destructive border border-destructive/20"
            role="alert"
          >
            <AlertCircle className="size-4 shrink-0" />
            <span>{formErrorBanner}</span>
          </div>
        )}

        <form onSubmit={handleSubmit(onValid, onInvalid)} className="space-y-4 pt-1">
          {/* Plan Title */}
          <div className="space-y-1.5">
            <Label htmlFor="plan-title" className="text-xs font-medium">
              Plan title <span className="text-danger">*</span>
            </Label>
            <Input
              id="plan-title"
              placeholder="e.g. Monthly compressor oil change"
              {...register("title")}
              aria-invalid={Boolean(errors.title)}
            />
            {errors.title && (
              <p className="text-xs text-danger">{errors.title.message}</p>
            )}
          </div>

          {/* Description */}
          <div className="space-y-1.5">
            <Label htmlFor="plan-description" className="text-xs font-medium">
              Description
            </Label>
            <Textarea
              id="plan-description"
              placeholder="Provide instructions or checklist summary for technicians..."
              rows={2}
              {...register("description")}
              aria-invalid={Boolean(errors.description)}
            />
            {errors.description && (
              <p className="text-xs text-danger">{errors.description.message}</p>
            )}
          </div>

          {/* Schedule Row: Frequency & Custom Interval */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Controller
              name="frequency"
              control={control}
              render={({ field }) => (
                <FormSelect
                  label="Frequency"
                  required
                  options={FREQUENCY_OPTIONS}
                  value={field.value}
                  onValueChange={field.onChange}
                  error={errors.frequency?.message}
                />
              )}
            />

            {watchedFrequency === "custom" ? (
              <div className="space-y-1.5">
                <Label htmlFor="plan-interval" className="text-xs font-medium">
                  Every N days (1–365) <span className="text-danger">*</span>
                </Label>
                <Input
                  id="plan-interval"
                  type="number"
                  min={1}
                  max={365}
                  placeholder="e.g. 10"
                  {...register("intervalDays", { valueAsNumber: true })}
                  aria-invalid={Boolean(errors.intervalDays)}
                />
                <p className="text-[11px] text-muted-foreground">
                  Daily, weekly and monthly plans ignore the interval.
                </p>
                {errors.intervalDays && (
                  <p className="text-xs text-danger">{errors.intervalDays.message}</p>
                )}
              </div>
            ) : (
              <Controller
                name="priority"
                control={control}
                render={({ field }) => (
                  <FormSelect
                    label="Priority"
                    options={PRIORITY_OPTIONS}
                    value={field.value}
                    onValueChange={field.onChange}
                    error={errors.priority?.message}
                  />
                )}
              />
            )}
          </div>

          {/* If Custom was selected, Priority goes on its own row */}
          {watchedFrequency === "custom" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Controller
                name="priority"
                control={control}
                render={({ field }) => (
                  <FormSelect
                    label="Priority"
                    options={PRIORITY_OPTIONS}
                    value={field.value}
                    onValueChange={field.onChange}
                    error={errors.priority?.message}
                  />
                )}
              />
            </div>
          )}

          {/* Asset & Assignee */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Controller
              name="assetId"
              control={control}
              render={({ field }) => (
                <EntityCombobox
                  label="Asset"
                  placeholder="None"
                  searchPlaceholder="Search equipment..."
                  options={assets}
                  value={field.value || null}
                  onChange={field.onChange}
                  clearable
                  clearLabel="None"
                  error={errors.assetId?.message}
                />
              )}
            />

            <Controller
              name="assignedToUserId"
              control={control}
              render={({ field }) => (
                <EntityCombobox
                  label="Assigned to"
                  placeholder="None"
                  searchPlaceholder="Search teammates..."
                  options={users}
                  value={field.value || null}
                  onChange={field.onChange}
                  clearable
                  clearLabel="None"
                  error={errors.assignedToUserId?.message}
                />
              )}
            />
          </div>

          {/* Embedded Schedule Projection Preview */}
          <NextRunsPreview
            frequency={watchedFrequency || "monthly"}
            intervalDays={watchedInterval}
            baseDate={new Date()}
            title="Schedule projection"
          />

          {/* Explanatory Context Note */}
          {isEditing ? (
            scheduleDiffers && (
              <div className="p-2.5 rounded bg-muted/20 border border-border/60 text-xs text-muted-foreground leading-relaxed space-y-0.5">
                <p>Changing the schedule restarts the next run from today.</p>
                {newNextRunDate && (
                  <p className="font-medium text-foreground">
                    New next run: <span className="font-mono tabular-nums">{newNextRunDate}</span>
                  </p>
                )}
              </div>
            )
          ) : (
            <div className="p-2.5 rounded bg-muted/20 border border-border/60 text-xs text-muted-foreground leading-relaxed">
              <p>The first work order is created on the next run date, not immediately.</p>
            </div>
          )}

          <DialogFooter className="gap-2 sm:gap-0 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 size-4 animate-spin" />
                  Saving…
                </>
              ) : isEditing ? (
                "Save changes"
              ) : (
                "Create plan"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default PlanFormDialog;

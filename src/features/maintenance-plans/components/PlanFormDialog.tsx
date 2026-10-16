/**
 * @file PlanFormDialog.tsx
 * @description Dialog form for creating and editing Planned Maintenance plans.
 * Integrates ScheduleBuilder (PM-2A) and real-time SchedulePreview.
 * Enforces strict diffing on edit (sends only changed fields, no-op closes without request).
 * Supports legacy plan prefill and conversion notice.
 * Follows rules.md: strictly typed, zero 'any', Work section tokens, sentence case.
 */
"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CalendarCheck, AlertCircle } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { EntityCombobox } from "@/components/shared/EntityCombobox";
import { FormSelect } from "@/components/shared/FormSelect";
import { useSiteStore } from "@/stores/siteStore";
import {
  planSchema,
  type PlanFormValues,
  type MaintenancePlan,
  type CreatePlanInput,
  type UpdatePlanInput,
  type PmPriority,
  type PmScheduleDto,
} from "../types";
import {
  toInstant,
  getZoneDateStr,
  getZoneTimeStr,
  getWeekdayCodeFromIso,
} from "../tzHelpers";
import { ScheduleBuilder } from "./ScheduleBuilder";
import { SchedulePreview } from "./SchedulePreview";

interface PlanFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  plan?: MaintenancePlan | null;
  onSubmit: (data: CreatePlanInput | UpdatePlanInput) => Promise<unknown>;
  assets?: Array<{ id: string; name: string }>;
  users?: Array<{ id: string; name: string }>;
  isSubmitting?: boolean;
}

const PRIORITY_OPTIONS = [
  { value: "none", label: "None" },
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
];

export function PlanFormDialog({
  open,
  onOpenChange,
  plan,
  onSubmit,
  assets = [],
  users = [],
  isSubmitting = false,
}: PlanFormDialogProps) {
  const isEditing = Boolean(plan);
  const [formErrorBanner, setFormErrorBanner] = useState<string | null>(null);
  const isSubmittingRef = useRef<boolean>(false);

  const getActiveSiteTimezone = useSiteStore(
    (state) => state.getActiveSiteTimezone
  );
  const siteTimezone = getActiveSiteTimezone() || "America/Detroit";

  // Initial snapshot for edit-diffing
  const [initialSnapshot, setInitialSnapshot] = useState<PlanFormValues | null>(
    null
  );

  const {
    register,
    handleSubmit,
    control,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<PlanFormValues>({
    mode: "onBlur",
    resolver: zodResolver(planSchema),
    defaultValues: {
      title: "",
      description: "",
      priority: "medium",
      assetId: null,
      assignedToUserId: null,
      scheduleUnit: "day",
      scheduleInterval: 1,
      scheduleByWeekday: ["MO"],
      scheduleMonthlyMode: "sameDay",
      startDate: "",
      startTime: "08:00",
      timezone: siteTimezone,
      endsMode: "never",
      endsDate: "",
      maxRuns: null,
      dueAmount: 7,
      dueUnit: "days",
      skipIfOpen: false,
      isLegacyPlan: false,
    },
  });

  // Calculate default values based on whether creating or editing
  useEffect(() => {
    if (!open) return;

    if (plan) {
      const isLegacy = plan.schedule === null;
      let values: PlanFormValues;

      if (!isLegacy && plan.schedule) {
        const sch = plan.schedule;
        const planTz = sch.timezone || siteTimezone;
        const dueHours = plan.dueInHours ?? 168;

        values = {
          title: plan.title,
          description: plan.description || "",
          priority: plan.priority,
          assetId: plan.assetId || null,
          assignedToUserId: plan.assignedToUserId || null,
          scheduleUnit: sch.unit,
          scheduleInterval: sch.interval,
          scheduleByWeekday: (sch.byWeekday || []) as Array<
            "MO" | "TU" | "WE" | "TH" | "FR" | "SA" | "SU"
          >,
          scheduleMonthlyMode: sch.monthlyMode || "sameDay",
          startDate: getZoneDateStr(sch.startAt, planTz),
          startTime: getZoneTimeStr(sch.startAt, planTz),
          timezone: planTz,
          endsMode: sch.maxRuns
            ? "after_runs"
            : sch.endsAt
            ? "on_date"
            : "never",
          endsDate: sch.endsAt ? getZoneDateStr(sch.endsAt, planTz) : "",
          maxRuns: sch.maxRuns ?? null,
          dueAmount: dueHours % 24 === 0 ? dueHours / 24 : dueHours,
          dueUnit: dueHours % 24 === 0 ? "days" : "hours",
          skipIfOpen: Boolean(plan.skipIfOpen),
          isLegacyPlan: false,
        };
      } else {
        // Legacy row prefill
        const baseDate = plan.nextRunAt ? new Date(plan.nextRunAt) : new Date();
        const dueHours = plan.dueInHours ?? 168;

        let unit: "day" | "week" | "month" = "day";
        let interval = 1;

        if (plan.frequency === "daily") {
          unit = "day";
          interval = 1;
        } else if (plan.frequency === "weekly") {
          unit = "week";
          interval = 1;
        } else if (plan.frequency === "monthly") {
          unit = "month";
          interval = 1;
        } else if (plan.frequency === "custom") {
          unit = "day";
          interval = plan.intervalDays || 1;
        }

        const weekday = getWeekdayCodeFromIso(baseDate, siteTimezone);

        values = {
          title: plan.title,
          description: plan.description || "",
          priority: plan.priority,
          assetId: plan.assetId || null,
          assignedToUserId: plan.assignedToUserId || null,
          scheduleUnit: unit,
          scheduleInterval: interval,
          scheduleByWeekday: [weekday],
          scheduleMonthlyMode: "sameDay",
          startDate: getZoneDateStr(baseDate, siteTimezone),
          startTime: getZoneTimeStr(baseDate, siteTimezone),
          timezone: siteTimezone,
          endsMode: "never",
          endsDate: "",
          maxRuns: null,
          dueAmount: dueHours % 24 === 0 ? dueHours / 24 : dueHours,
          dueUnit: dueHours % 24 === 0 ? "days" : "hours",
          skipIfOpen: Boolean(plan.skipIfOpen),
          isLegacyPlan: true,
        };
      }

      reset(values);
      setInitialSnapshot(values);
    } else {
      // New plan creation defaults
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);

      const weekday = getWeekdayCodeFromIso(tomorrow, siteTimezone);
      const values: PlanFormValues = {
        title: "",
        description: "",
        priority: "medium",
        assetId: null,
        assignedToUserId: null,
        scheduleUnit: "day",
        scheduleInterval: 1,
        scheduleByWeekday: [weekday],
        scheduleMonthlyMode: "sameDay",
        startDate: getZoneDateStr(tomorrow, siteTimezone),
        startTime: "08:00",
        timezone: siteTimezone,
        endsMode: "never",
        endsDate: "",
        maxRuns: null,
        dueAmount: 7,
        dueUnit: "days",
        skipIfOpen: false,
        isLegacyPlan: false,
      };

      reset(values);
      setInitialSnapshot(null);
    }
  }, [open, plan, reset, siteTimezone]);

  const watchedUnit = watch("scheduleUnit");
  const watchedInterval = watch("scheduleInterval");
  const watchedByWeekday = watch("scheduleByWeekday");
  const watchedMonthlyMode = watch("scheduleMonthlyMode");
  const watchedStartDate = watch("startDate");
  const watchedStartTime = watch("startTime");
  const watchedTimezone = watch("timezone") || siteTimezone;
  const watchedEndsMode = watch("endsMode");
  const watchedEndsDate = watch("endsDate");
  const watchedMaxRuns = watch("maxRuns");

  // Validate draft schedule state for real-time preview
  const isScheduleDraftValid = useMemo(() => {
    if (!watchedStartDate || !watchedStartTime) return false;
    const interval = Number(watchedInterval);
    if (!interval || isNaN(interval) || interval < 1) return false;

    if (watchedUnit === "week" && (!watchedByWeekday || watchedByWeekday.length === 0)) {
      return false;
    }
    if (watchedEndsMode === "on_date") {
      if (!watchedEndsDate || watchedEndsDate <= watchedStartDate) return false;
    }
    if (watchedEndsMode === "after_runs") {
      const runs = Number(watchedMaxRuns);
      if (!runs || isNaN(runs) || runs < 1 || runs > 1000) return false;
    }
    return true;
  }, [
    watchedStartDate,
    watchedStartTime,
    watchedInterval,
    watchedUnit,
    watchedByWeekday,
    watchedEndsMode,
    watchedEndsDate,
    watchedMaxRuns,
  ]);

  // Construct draft schedule object for SchedulePreview
  const currentScheduleDraft = useMemo<PmScheduleDto | null>(() => {
    if (!isScheduleDraftValid) return null;
    try {
      const startAt = toInstant(watchedStartDate, watchedStartTime, watchedTimezone);
      const endsAt =
        watchedEndsMode === "on_date" && watchedEndsDate
          ? toInstant(watchedEndsDate, watchedStartTime, watchedTimezone)
          : undefined;
      const maxRuns =
        watchedEndsMode === "after_runs" && watchedMaxRuns
          ? Number(watchedMaxRuns)
          : undefined;

      return {
        unit: watchedUnit,
        interval: Number(watchedInterval),
        startAt,
        timezone: watchedTimezone,
        byWeekday: watchedUnit === "week" ? watchedByWeekday : undefined,
        monthlyMode: watchedUnit === "month" ? watchedMonthlyMode : undefined,
        endsAt,
        maxRuns,
      };
    } catch {
      return null;
    }
  }, [
    isScheduleDraftValid,
    watchedStartDate,
    watchedStartTime,
    watchedTimezone,
    watchedEndsMode,
    watchedEndsDate,
    watchedMaxRuns,
    watchedUnit,
    watchedInterval,
    watchedByWeekday,
    watchedMonthlyMode,
  ]);

  const handleOpenChange = (nextOpen: boolean) => {
    setFormErrorBanner(null);
    onOpenChange(nextOpen);
  };

  const onValid = async (data: PlanFormValues) => {
    if (isSubmittingRef.current) return;
    isSubmittingRef.current = true;
    setFormErrorBanner(null);

    try {
      const totalDueHours =
        data.dueAmount * (data.dueUnit === "days" ? 24 : 1);

      if (isEditing && plan && initialSnapshot) {
        const changes: UpdatePlanInput = {};
        let hasChanges = false;

        // 1. Text & enum fields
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

        // 2. Schedule change detection
        const scheduleChanged =
          data.scheduleUnit !== initialSnapshot.scheduleUnit ||
          Number(data.scheduleInterval) !== Number(initialSnapshot.scheduleInterval) ||
          (data.scheduleUnit === "week" &&
            JSON.stringify([...(data.scheduleByWeekday || [])].sort()) !==
              JSON.stringify([...(initialSnapshot.scheduleByWeekday || [])].sort())) ||
          (data.scheduleUnit === "month" &&
            data.scheduleMonthlyMode !== initialSnapshot.scheduleMonthlyMode) ||
          data.startDate !== initialSnapshot.startDate ||
          data.startTime !== initialSnapshot.startTime ||
          data.timezone !== initialSnapshot.timezone ||
          data.endsMode !== initialSnapshot.endsMode ||
          (data.endsMode === "on_date" && data.endsDate !== initialSnapshot.endsDate) ||
          (data.endsMode === "after_runs" &&
            Number(data.maxRuns) !== Number(initialSnapshot.maxRuns));

        if (scheduleChanged) {
          let startAt: string;
          // If legacy plan and start date/time were unchanged, preserve plan.nextRunAt
          if (
            initialSnapshot.isLegacyPlan &&
            data.startDate === initialSnapshot.startDate &&
            data.startTime === initialSnapshot.startTime &&
            plan.nextRunAt
          ) {
            startAt = plan.nextRunAt;
          } else {
            startAt = toInstant(data.startDate, data.startTime, data.timezone);
          }

          const endsAt =
            data.endsMode === "on_date" && data.endsDate
              ? toInstant(data.endsDate, data.startTime, data.timezone)
              : undefined;
          const maxRuns =
            data.endsMode === "after_runs" && data.maxRuns
              ? Number(data.maxRuns)
              : undefined;

          changes.schedule = {
            unit: data.scheduleUnit,
            interval: Number(data.scheduleInterval),
            startAt,
            timezone: data.timezone,
            ...(data.scheduleUnit === "week" ? { byWeekday: data.scheduleByWeekday } : {}),
            ...(data.scheduleUnit === "month"
              ? { monthlyMode: data.scheduleMonthlyMode }
              : {}),
            ...(endsAt ? { endsAt } : {}),
            ...(maxRuns ? { maxRuns } : {}),
          };
          hasChanges = true;
        }

        // 3. dueInHours & skipIfOpen
        const oldDueHours = plan.dueInHours ?? 168;
        if (totalDueHours !== oldDueHours) {
          changes.dueInHours = totalDueHours;
          hasChanges = true;
        }

        const oldSkipIfOpen = Boolean(plan.skipIfOpen);
        if (Boolean(data.skipIfOpen) !== oldSkipIfOpen) {
          changes.skipIfOpen = Boolean(data.skipIfOpen);
          hasChanges = true;
        }

        // If no fields changed, close cleanly without API call
        if (!hasChanges) {
          onOpenChange(false);
          return;
        }

        await onSubmit(changes);
        onOpenChange(false);
      } else {
        // Create new plan
        const startAt = toInstant(data.startDate, data.startTime, data.timezone);
        const endsAt =
          data.endsMode === "on_date" && data.endsDate
            ? toInstant(data.endsDate, data.startTime, data.timezone)
            : undefined;
        const maxRuns =
          data.endsMode === "after_runs" && data.maxRuns
            ? Number(data.maxRuns)
            : undefined;

        const schedule: PmScheduleDto = {
          unit: data.scheduleUnit,
          interval: Number(data.scheduleInterval),
          startAt,
          timezone: data.timezone,
          ...(data.scheduleUnit === "week" ? { byWeekday: data.scheduleByWeekday } : {}),
          ...(data.scheduleUnit === "month"
            ? { monthlyMode: data.scheduleMonthlyMode }
            : {}),
          ...(endsAt ? { endsAt } : {}),
          ...(maxRuns ? { maxRuns } : {}),
        };

        await onSubmit({
          title: data.title.trim(),
          description: data.description?.trim() || undefined,
          priority: (data.priority || "medium") as PmPriority,
          assetId: data.assetId || undefined,
          assignedToUserId: data.assignedToUserId || undefined,
          schedule,
          dueInHours: totalDueHours,
          skipIfOpen: Boolean(data.skipIfOpen),
        });
        onOpenChange(false);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Submission failed";
      setFormErrorBanner(msg);
    } finally {
      isSubmittingRef.current = false;
    }
  };

  const onInvalid = (formErrors: Record<string, { message?: string }>) => {
    const errorKeys = Object.keys(formErrors);
    if (errorKeys.length > 0) {
      const firstMsg = formErrors[errorKeys[0]]?.message;
      setFormErrorBanner(
        firstMsg || "Please correct the highlighted fields before saving."
      );
    } else {
      setFormErrorBanner("Please correct the highlighted fields before saving.");
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-xl max-h-[90dvh] flex flex-col p-0 overflow-hidden">
        <DialogHeader className="shrink-0 p-6 pb-4 border-b border-border/60">
          <div className="flex items-center gap-2 text-section-work-fg">
            <CalendarCheck className="size-5" />
            <DialogTitle>
              {isEditing ? "Edit maintenance plan" : "New maintenance plan"}
            </DialogTitle>
          </div>
          <DialogDescription>
            {isEditing
              ? "Update the schedule, due window, and assignment for this maintenance plan."
              : "Create a recurring plan to automatically generate scheduled work orders."}
          </DialogDescription>
        </DialogHeader>

        <form
          noValidate
          onSubmit={handleSubmit(onValid, onInvalid)}
          className="flex flex-col flex-1 min-h-0 overflow-hidden"
        >
          <div className="flex-1 overflow-y-auto scroll-thin px-6 py-4 space-y-4">
            {formErrorBanner && (
              <div
                className="flex items-center gap-2 p-3 text-xs rounded-md bg-destructive/15 text-destructive border border-destructive/20"
                role="alert"
              >
                <AlertCircle className="size-4 shrink-0" />
                <span>{formErrorBanner}</span>
              </div>
            )}
          {/* Plan Title */}
          <div className="space-y-1.5">
            <Label htmlFor="plan-title" className="text-xs font-medium text-foreground">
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
            <Label htmlFor="plan-description" className="text-xs font-medium text-foreground">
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

          {/* Priority */}
          <div className="space-y-1.5">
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

          {/* Schedule Builder (PM-2A) */}
          <div className="pt-2 border-t border-border/80">
            <ScheduleBuilder
              control={control}
              errors={errors}
              watch={watch}
              setValue={setValue}
              siteTimezone={siteTimezone}
              isLegacyPlan={initialSnapshot?.isLegacyPlan}
            />
          </div>

          {/* Server-calculated Occurrence Preview */}
          <div className="pt-1">
            <SchedulePreview
              schedule={currentScheduleDraft}
              planTimezone={watchedTimezone}
              isValid={isScheduleDraftValid}
            />
          </div>
        </div>

        <DialogFooter className="shrink-0 border-t border-border px-6 py-3.5 bg-card/40 flex items-center justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => handleOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting
                ? "Saving…"
                : isEditing
                ? "Save changes"
                : "Create plan"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default PlanFormDialog;

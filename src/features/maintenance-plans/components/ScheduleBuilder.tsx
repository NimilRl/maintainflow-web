/**
 * @file ScheduleBuilder.tsx
 * @description Flexible schedule builder component for Planned Maintenance (PM-2A).
 * Replaces the frequency select with unit/interval, weekday chips, monthly mode,
 * start date/time with site timezone, ends configuration, dueInHours, skipIfOpen,
 * and live plain-English summary.
 * Follows rules.md: strictly typed, zero 'any', Work section tokens, sentence case.
 */
"use client";

import React, { useState, useEffect } from "react";
import { Controller } from "react-hook-form";
import type {
  Control,
  FieldErrors,
  UseFormWatch,
  UseFormSetValue,
} from "react-hook-form";
import { Clock, AlertTriangle, Check, ChevronDown } from "lucide-react";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { FormSelect } from "@/components/shared/FormSelect";
import type { PlanFormValues } from "../types";
import { toInstant } from "../tzHelpers";
import {
  formatScheduleSummary,
  WEEKDAY_ORDER,
  WEEKDAY_SHORT_LABELS,
} from "../scheduleSummary";

interface ScheduleBuilderProps {
  control: Control<PlanFormValues>;
  errors: FieldErrors<PlanFormValues>;
  watch: UseFormWatch<PlanFormValues>;
  setValue: UseFormSetValue<PlanFormValues>;
  siteTimezone: string;
  isLegacyPlan?: boolean;
}

const UNIT_OPTIONS = [
  { value: "hour", label: "Hours" },
  { value: "day", label: "Days" },
  { value: "week", label: "Weeks" },
  { value: "month", label: "Months" },
  { value: "year", label: "Years" },
];

const ENDS_OPTIONS = [
  { value: "never", label: "Never" },
  { value: "on_date", label: "On date" },
  { value: "after_runs", label: "After N runs" },
];

const DUE_UNIT_OPTIONS = [
  { value: "hours", label: "Hours" },
  { value: "days", label: "Days" },
];

export function ScheduleBuilder({
  control,
  errors,
  watch,
  setValue,
  siteTimezone,
  isLegacyPlan = false,
}: ScheduleBuilderProps) {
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
  const watchedDueAmount = watch("dueAmount");
  const watchedDueUnit = watch("dueUnit");
  const watchedSkipIfOpen = watch("skipIfOpen");

  // Error inside collapsible section
  const hasMoreOptionsError = Boolean(
    errors.endsDate || errors.maxRuns || errors.dueAmount
  );

  // Non-default values inside collapsible section (for edit mode or prefilled plans)
  const hasNonDefaultOptions =
    watchedEndsMode !== "never" ||
    Boolean(watchedEndsDate) ||
    Boolean(watchedMaxRuns) ||
    watchedDueAmount !== 7 ||
    watchedDueUnit !== "days" ||
    Boolean(watchedSkipIfOpen);

  const [moreOptionsExpanded, setMoreOptionsExpanded] = useState<boolean>(hasNonDefaultOptions);

  useEffect(() => {
    if (hasMoreOptionsError) {
      setMoreOptionsExpanded(true);
    }
  }, [hasMoreOptionsError]);

  const isMoreOptionsOpen = moreOptionsExpanded || hasMoreOptionsError;

  // Toggle weekday chip selection
  const toggleWeekday = (code: "MO" | "TU" | "WE" | "TH" | "FR" | "SA" | "SU") => {
    const current = Array.isArray(watchedByWeekday) ? [...watchedByWeekday] : [];
    const index = current.indexOf(code);
    if (index >= 0) {
      current.splice(index, 1);
    } else {
      current.push(code);
    }
    setValue("scheduleByWeekday", current, {
      shouldValidate: true,
      shouldDirty: true,
    });
  };

  // Live plain-English summary calculation
  let summaryLine = "";
  try {
    if (watchedStartDate && watchedStartTime) {
      const startAt = toInstant(watchedStartDate, watchedStartTime, watchedTimezone);
      const endsAt =
        watchedEndsMode === "on_date" && watchedEndsDate
          ? toInstant(watchedEndsDate, watchedStartTime, watchedTimezone)
          : undefined;

      summaryLine = formatScheduleSummary({
        unit: watchedUnit,
        interval: Number(watchedInterval) || 1,
        byWeekday: watchedByWeekday,
        monthlyMode: watchedMonthlyMode,
        startAt,
        timezone: watchedTimezone,
        endsAt,
        maxRuns:
          watchedEndsMode === "after_runs" && watchedMaxRuns
            ? Number(watchedMaxRuns)
            : undefined,
      });
    }
  } catch {
    summaryLine = "";
  }

  return (
    <div className="space-y-4 pt-1" data-slot="schedule-builder">
      {/* Legacy Plan Conversion Notice */}
      {isLegacyPlan && (
        <div
          className="flex items-start gap-2.5 p-3 rounded-md bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/20 text-xs"
          role="note"
        >
          <AlertTriangle className="size-4 shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            This plan uses the old schedule. Saving a schedule change converts it.
          </p>
        </div>
      )}

      {/* Repeat Every: Interval + Unit */}
      <div className="space-y-1.5">
        <Label className="text-xs font-medium text-foreground">
          Repeat every <span className="text-danger">*</span>
        </Label>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Controller
              name="scheduleInterval"
              control={control}
              render={({ field }) => (
                <Input
                  id="plan-interval"
                  type="number"
                  min={1}
                  placeholder="e.g. 2"
                  value={isNaN(field.value) ? "" : field.value}
                  onChange={(e) => {
                    const val = e.target.value === "" ? NaN : Number(e.target.value);
                    field.onChange(val);
                  }}
                  aria-invalid={Boolean(errors.scheduleInterval)}
                />
              )}
            />
          </div>
          <div>
            <Controller
              name="scheduleUnit"
              control={control}
              render={({ field }) => (
                <FormSelect
                  options={UNIT_OPTIONS}
                  value={field.value}
                  onValueChange={field.onChange}
                  error={errors.scheduleUnit?.message}
                />
              )}
            />
          </div>
        </div>
        {errors.scheduleInterval && (
          <p className="text-xs text-danger">{errors.scheduleInterval.message}</p>
        )}
        <p className="text-[11px] text-muted-foreground leading-relaxed pt-0.5">
          Hourly plans repeat every N hours exactly. Daily and longer plans keep the same
          local clock time, even across clock changes.
        </p>
      </div>

      {/* Weekdays Chips (ONLY for weeks) */}
      {watchedUnit === "week" && (
        <div className="space-y-1.5">
          <Label className="text-xs font-medium text-foreground flex items-center justify-between">
            <span>
              On weekdays <span className="text-danger">*</span>
            </span>
            <span className="text-[11px] text-muted-foreground font-normal">
              Select at least one
            </span>
          </Label>
          <div className="flex flex-wrap gap-1.5 pt-0.5">
            {WEEKDAY_ORDER.map((code) => {
              const isSelected = watchedByWeekday?.includes(code);
              return (
                <button
                  key={code}
                  type="button"
                  onClick={() => toggleWeekday(code)}
                  aria-pressed={isSelected}
                  className={`h-8 px-3 rounded-md text-xs font-medium transition-colors border select-none cursor-pointer flex items-center gap-1.5 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:outline-none ${
                    isSelected
                      ? "bg-section-work-solid text-section-work-on border-section-work-solid shadow-sm"
                      : "border-border bg-transparent text-muted-foreground hover:bg-muted/50 hover:text-foreground"
                  }`}
                >
                  {isSelected && <Check className="size-3 shrink-0" aria-hidden="true" />}
                  <span>{WEEKDAY_SHORT_LABELS[code] || code}</span>
                </button>
              );
            })}
          </div>
          {errors.scheduleByWeekday && (
            <p className="text-xs text-danger">{errors.scheduleByWeekday.message}</p>
          )}
        </div>
      )}

      {/* Monthly Mode (ONLY for months) */}
      {watchedUnit === "month" && (
        <div className="space-y-1.5">
          <Label className="text-xs font-medium text-foreground">
            Monthly schedule rule
          </Label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setValue("scheduleMonthlyMode", "sameDay", { shouldDirty: true })}
              className={`h-9 px-3 rounded-md text-xs font-medium border text-left transition-colors cursor-pointer ${
                watchedMonthlyMode === "sameDay"
                  ? "bg-section-work-tint text-section-work-fg border-section-work-solid/40 font-semibold"
                  : "bg-card text-muted-foreground border-border hover:bg-muted/40"
              }`}
            >
              Same day each month
            </button>
            <button
              type="button"
              onClick={() => setValue("scheduleMonthlyMode", "lastDay", { shouldDirty: true })}
              className={`h-9 px-3 rounded-md text-xs font-medium border text-left transition-colors cursor-pointer ${
                watchedMonthlyMode === "lastDay"
                  ? "bg-section-work-tint text-section-work-fg border-section-work-solid/40 font-semibold"
                  : "bg-card text-muted-foreground border-border hover:bg-muted/40"
              }`}
            >
              Last day of the month
            </button>
          </div>
        </div>
      )}

      {/* Start Date & Time */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <Label className="text-xs font-medium text-foreground">
            Start date & time <span className="text-danger">*</span>
          </Label>
          <span className="text-[11px] text-muted-foreground font-mono">
            {watchedTimezone}
          </span>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Controller
              name="startDate"
              control={control}
              render={({ field }) => (
                <Input
                  id="plan-start-date"
                  type="date"
                  value={field.value || ""}
                  onChange={field.onChange}
                  aria-invalid={Boolean(errors.startDate)}
                />
              )}
            />
            {errors.startDate && (
              <p className="text-xs text-danger mt-1">{errors.startDate.message}</p>
            )}
          </div>
          <div>
            <Controller
              name="startTime"
              control={control}
              render={({ field }) => (
                <Input
                  id="plan-start-time"
                  type="time"
                  value={field.value || ""}
                  onChange={field.onChange}
                  aria-invalid={Boolean(errors.startTime)}
                />
              )}
            />
            {errors.startTime && (
              <p className="text-xs text-danger mt-1">{errors.startTime.message}</p>
            )}
          </div>
        </div>
      </div>

      {/* Collapsible More Options Section (Ends, Due After, Skip If Open) */}
      {(() => {
        const dueSummary = watchedDueAmount
          ? watchedDueUnit === "days"
            ? `${watchedDueAmount} day${watchedDueAmount === 1 ? "" : "s"}`
            : `${watchedDueAmount} hour${watchedDueAmount === 1 ? "" : "s"}`
          : "7 days";

        const endsSummary =
          watchedEndsMode === "on_date"
            ? `Ends on ${watchedEndsDate || "date"}`
            : watchedEndsMode === "after_runs"
            ? `Ends after ${watchedMaxRuns || "N"} runs`
            : "Never ends";

        const skipSummary = watchedSkipIfOpen ? "Skip if open: on" : "Skip if open: off";
        const moreOptionsSummaryText = `${endsSummary} · Due after ${dueSummary} · ${skipSummary}`;

        return (
          <div className="border border-border/80 rounded-md overflow-hidden bg-card/40">
            <button
              type="button"
              onClick={() => setMoreOptionsExpanded(!isMoreOptionsOpen)}
              className="w-full flex items-center justify-between px-3.5 py-2.5 text-xs font-medium text-foreground hover:bg-muted/40 transition-colors cursor-pointer"
              aria-expanded={isMoreOptionsOpen}
            >
              <div className="flex items-center gap-2">
                <ChevronDown
                  className={`size-3.5 text-muted-foreground transition-transform duration-200 ${
                    isMoreOptionsOpen ? "rotate-180" : ""
                  }`}
                />
                <span>More options</span>
              </div>
              {!isMoreOptionsOpen && (
                <span className="text-[11px] text-muted-foreground font-normal truncate max-w-[280px]">
                  {moreOptionsSummaryText}
                </span>
              )}
            </button>

            {isMoreOptionsOpen && (
              <div className="p-3.5 pt-2 space-y-4 border-t border-border/60 bg-background/50">
                {/* Ends: Never / On date / After N runs */}
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium text-foreground">Ends</Label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <Controller
                        name="endsMode"
                        control={control}
                        render={({ field }) => (
                          <FormSelect
                            options={ENDS_OPTIONS}
                            value={field.value}
                            onValueChange={field.onChange}
                          />
                        )}
                      />
                    </div>

                    {watchedEndsMode === "on_date" && (
                      <div>
                        <Controller
                          name="endsDate"
                          control={control}
                          render={({ field }) => (
                            <Input
                              id="plan-ends-date"
                              type="date"
                              placeholder="End date"
                              value={field.value || ""}
                              onChange={field.onChange}
                              aria-invalid={Boolean(errors.endsDate)}
                            />
                          )}
                        />
                        {errors.endsDate && (
                          <p className="text-xs text-danger mt-1">{errors.endsDate.message}</p>
                        )}
                      </div>
                    )}

                    {watchedEndsMode === "after_runs" && (
                      <div>
                        <Controller
                          name="maxRuns"
                          control={control}
                          render={({ field }) => (
                            <Input
                              id="plan-max-runs"
                              type="number"
                              min={1}
                              max={1000}
                              placeholder="Number of runs (1–1000)"
                              value={
                                field.value === undefined || field.value === null || isNaN(field.value)
                                  ? ""
                                  : field.value
                              }
                              onChange={(e) => {
                                const val = e.target.value === "" ? NaN : Number(e.target.value);
                                field.onChange(val);
                              }}
                              aria-invalid={Boolean(errors.maxRuns)}
                            />
                          )}
                        />
                        {errors.maxRuns && (
                          <p className="text-xs text-danger mt-1">{errors.maxRuns.message}</p>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Work Order Due After */}
                <div className="space-y-1.5">
                  <Label htmlFor="plan-due-amount" className="text-xs font-medium text-foreground">
                    Work order due after <span className="text-danger">*</span>
                  </Label>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Controller
                        name="dueAmount"
                        control={control}
                        render={({ field }) => (
                          <Input
                            id="plan-due-amount"
                            type="number"
                            min={1}
                            max={8760}
                            value={isNaN(field.value) ? "" : field.value}
                            onChange={(e) => {
                              const val = e.target.value === "" ? NaN : Number(e.target.value);
                              field.onChange(val);
                            }}
                            aria-invalid={Boolean(errors.dueAmount)}
                          />
                        )}
                      />
                    </div>
                    <div>
                      <Controller
                        name="dueUnit"
                        control={control}
                        render={({ field }) => (
                          <FormSelect
                            options={DUE_UNIT_OPTIONS}
                            value={field.value}
                            onValueChange={field.onChange}
                          />
                        )}
                      />
                    </div>
                  </div>
                  {errors.dueAmount && (
                    <p className="text-xs text-danger">{errors.dueAmount.message}</p>
                  )}
                </div>

                {/* Skip if last work order is open Switch */}
                <div className="flex items-center justify-between p-3 rounded-lg border border-border bg-card">
                  <div className="space-y-0.5 pr-4">
                    <Label
                      htmlFor="plan-skip-if-open"
                      className="text-xs font-medium text-foreground cursor-pointer"
                    >
                      Skip if the last work order is still open
                    </Label>
                    <p className="text-[11px] text-muted-foreground leading-relaxed">
                      Avoid duplicate work orders when prior maintenance is still in progress.
                    </p>
                  </div>
                  <Controller
                    name="skipIfOpen"
                    control={control}
                    render={({ field }) => (
                      <Switch
                        id="plan-skip-if-open"
                        checked={field.value}
                        onCheckedChange={field.onChange}
                        aria-label="Skip if the last work order is still open"
                      />
                    )}
                  />
                </div>
              </div>
            )}
          </div>
        );
      })()}

      {/* Live Plain-English Summary Line */}
      {summaryLine && (
        <div
          className="p-3 rounded-md bg-muted/40 border border-border/80 flex items-start gap-2.5 text-xs text-foreground"
          data-slot="schedule-summary-box"
        >
          <Clock className="size-4 shrink-0 mt-0.5 text-section-work-fg" />
          <p className="leading-relaxed font-medium">{summaryLine}</p>
        </div>
      )}
    </div>
  );
}

export default ScheduleBuilder;

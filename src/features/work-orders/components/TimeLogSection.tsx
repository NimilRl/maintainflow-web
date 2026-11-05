/**
 * @file TimeLogSection.tsx
 * @description Industrial time-tracking component for Work Orders.
 * Features:
 *   - Real-time active running timer detection & live elapsed clock (HH:MM:SS)
 *   - Stop timer workflow with work-performed notes
 *   - Manual labor time logging (hours & minutes + notes)
 *   - Estimated vs Actual labor time comparison progress & variance
 *   - Detailed labor log history with technician attribution
 * Per design.md: font-mono tabular-nums, Calm Precision styling.
 */
"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Clock,
  Play,
  Square,
  Plus,
  Timer,
  AlertCircle,
  User as UserIcon,
  Calendar,
  CheckCircle2,
  Hourglass,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { unwrapArray } from "@/lib/api/unwrap";
import { cn } from "@/lib/utils";
import {
  type TimeLog,
  type AddTimeLogFormValues,
  addTimeLogSchema,
  computeTotalMinutes,
  computeEstimatedMinutes,
  formatDuration,
  formatEstimatedDuration,
} from "../types";

export interface TimeLogSectionProps {
  timeLogs: TimeLog[];
  onAddManualTime: (values: { durationMinutes: number; notes?: string }) => void;
  onStartTimer: () => void;
  onStopTimer: (notes?: string) => void;
  isAddingTime: boolean;
  isTimerLoading: boolean;
  readOnly?: boolean;
  estimatedHours?: number | null;
  estimatedMinutes?: number | null;
}

/** Formatter for elapsed seconds into HH:MM:SS */
function formatElapsed(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  return [h, m, s].map((v) => String(v).padStart(2, "0")).join(":");
}

export function TimeLogSection({
  timeLogs,
  onAddManualTime,
  onStartTimer,
  onStopTimer,
  isAddingTime,
  isTimerLoading,
  readOnly = false,
  estimatedHours,
  estimatedMinutes,
}: TimeLogSectionProps) {
  const safeTimeLogs = unwrapArray<TimeLog>(timeLogs);

  // ─── Active running timer detection ────────────────────────
  // A running timer has endTime === null or undefined
  const activeTimerLog = useMemo(() => {
    return safeTimeLogs.find((tl) => !tl.endTime);
  }, [safeTimeLogs]);

  // Elapsed seconds state for live ticking
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);

  useEffect(() => {
    if (!activeTimerLog?.startTime) {
      setElapsedSeconds(0);
      return;
    }

    const startMs = new Date(activeTimerLog.startTime).getTime();
    const update = () => {
      const nowMs = Date.now();
      const diffSec = Math.max(0, Math.floor((nowMs - startMs) / 1000));
      setElapsedSeconds(diffSec);
    };

    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, [activeTimerLog]);

  // ─── Dialog States ─────────────────────────────────────────
  const [stopDialogOpen, setStopDialogOpen] = useState(false);
  const [stopNotes, setStopNotes] = useState("");
  const [manualDialogOpen, setManualDialogOpen] = useState(false);

  // Manual time form values (hours + minutes converted to total minutes)
  const [manualHours, setManualHours] = useState(0);
  const [manualMins, setManualMins] = useState(30);

  const {
    register,
    handleSubmit,
    reset: resetManualForm,
    setValue,
    formState: { errors: manualErrors },
  } = useForm<AddTimeLogFormValues>({
    resolver: zodResolver(addTimeLogSchema),
    defaultValues: { durationMinutes: 30, notes: "" },
  });

  const handleManualHoursMinsChange = (h: number, m: number) => {
    const total = Math.max(1, (Math.max(0, h) * 60) + Math.max(0, m));
    setValue("durationMinutes", total, { shouldValidate: true });
  };

  const handleManualSubmit = (values: AddTimeLogFormValues) => {
    onAddManualTime({
      durationMinutes: values.durationMinutes,
      notes: values.notes?.trim() || undefined,
    });
    resetManualForm();
    setManualHours(0);
    setManualMins(30);
    setManualDialogOpen(false);
  };

  const handleConfirmStopTimer = () => {
    onStopTimer(stopNotes.trim() || undefined);
    setStopNotes("");
    setStopDialogOpen(false);
  };

  // ─── Labor Calculations ────────────────────────────────────
  const actualMinutes = computeTotalMinutes(safeTimeLogs);
  const estTotalMinutes = computeEstimatedMinutes(estimatedHours, estimatedMinutes);
  const hasEstimate = estTotalMinutes > 0;
  const isOverEstimate = hasEstimate && actualMinutes > estTotalMinutes;
  const varianceMinutes = actualMinutes - estTotalMinutes;

  return (
    <Card className="border border-border shadow-xs">
      <CardHeader className="pb-3 border-b border-border/50 bg-muted/10">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <Clock className="h-4 w-4 text-primary" />
              <span>Time Tracking & Labor</span>
            </CardTitle>
            <p className="text-xs text-muted-foreground mt-0.5">
              Record active technician time and compare against estimated duration.
            </p>
          </div>

          {!readOnly && (
            <div className="flex items-center gap-2 shrink-0">
              {activeTimerLog ? (
                <Button
                  variant="destructive"
                  size="sm"
                  className="h-8 gap-1.5 font-medium shadow-xs"
                  onClick={() => setStopDialogOpen(true)}
                  disabled={isTimerLoading}
                >
                  <Square className="h-3.5 w-3.5 fill-current" />
                  <span>Stop Timer</span>
                </Button>
              ) : (
                <Button
                  variant="default"
                  size="sm"
                  className="h-8 gap-1.5 font-medium shadow-xs"
                  onClick={onStartTimer}
                  disabled={isTimerLoading}
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  <span>Start Timer</span>
                </Button>
              )}

              <Button
                variant="outline"
                size="sm"
                className="h-8 gap-1.5 font-medium"
                onClick={() => setManualDialogOpen(true)}
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Log Time</span>
              </Button>
            </div>
          )}
        </div>
      </CardHeader>

      <CardContent className="pt-4 space-y-4">
        {/* ── Active Running Timer Banner ──────────────────── */}
        {activeTimerLog && (
          <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-in fade-in-50">
            <div className="flex items-center gap-3">
              <div className="relative flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500" />
              </div>
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-300 uppercase tracking-wider">
                    Timer In Progress
                  </span>
                  <span className="text-[11px] text-muted-foreground">
                    Started {new Date(activeTimerLog.startTime).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                  </span>
                </div>
                <div className="text-xl font-mono tabular-nums font-bold tracking-tight text-foreground">
                  {formatElapsed(elapsedSeconds)}
                </div>
              </div>
            </div>

            {!readOnly && (
              <Button
                variant="outline"
                size="sm"
                className="border-emerald-600/30 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20 self-start sm:self-auto text-xs h-7"
                onClick={() => setStopDialogOpen(true)}
                disabled={isTimerLoading}
              >
                <Square className="w-3 h-3 mr-1.5 fill-current" />
                Stop & Save
              </Button>
            )}
          </div>
        )}

        {/* ── Summary & Estimated vs Actual Comparison ────────── */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {/* Actual Labor */}
          <div className="rounded-lg border border-border bg-card p-3 space-y-1">
            <span className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-primary" />
              Actual Labor
            </span>
            <div className="flex items-baseline gap-2">
              <span className="font-mono tabular-nums text-xl font-semibold text-foreground">
                {formatDuration(actualMinutes)}
              </span>
              <span className="text-xs text-muted-foreground">
                ({actualMinutes} mins)
              </span>
            </div>
          </div>

          {/* Estimated Labor */}
          <div className="rounded-lg border border-border bg-card p-3 space-y-1">
            <span className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
              <Hourglass className="w-3.5 h-3.5 text-muted-foreground" />
              Estimated Labor
            </span>
            <div className="flex items-baseline gap-2">
              <span className="font-mono tabular-nums text-xl font-semibold text-foreground">
                {hasEstimate
                  ? formatEstimatedDuration(estimatedHours, estimatedMinutes)
                  : "None set"}
              </span>
              {hasEstimate && (
                <span className="text-xs text-muted-foreground">
                  ({estTotalMinutes} mins)
                </span>
              )}
            </div>
          </div>

          {/* Variance / Status */}
          <div className="rounded-lg border border-border bg-card p-3 space-y-1 sm:col-span-2 lg:col-span-1">
            <span className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
              <Timer className="w-3.5 h-3.5 text-muted-foreground" />
              Variance vs Plan
            </span>
            <div>
              {hasEstimate ? (
                <div className="flex items-baseline gap-1.5">
                  <span
                    className={cn(
                      "font-mono tabular-nums text-xl font-semibold",
                      isOverEstimate ? "text-amber-600 dark:text-amber-400" : "text-emerald-600 dark:text-emerald-400"
                    )}
                  >
                    {isOverEstimate
                      ? `+${formatDuration(varianceMinutes)}`
                      : `-${formatDuration(Math.abs(varianceMinutes))}`}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {isOverEstimate ? "over budget" : "under budget"}
                  </span>
                </div>
              ) : (
                <span className="text-xs text-muted-foreground italic">
                  No estimate configured
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Progress Bar (when estimate exists) */}
        {hasEstimate && (
          <div className="rounded-lg border border-border/70 bg-muted/20 p-3 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground font-medium">Labor Completion Ratio</span>
              <span className="font-mono tabular-nums font-semibold">
                {formatDuration(actualMinutes)} / {formatEstimatedDuration(estimatedHours, estimatedMinutes)} ({Math.round((actualMinutes / estTotalMinutes) * 100)}%)
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
              <div
                className={cn(
                  "h-full transition-all duration-300",
                  isOverEstimate ? "bg-amber-500" : "bg-primary"
                )}
                style={{ width: `${Math.min(100, (actualMinutes / estTotalMinutes) * 100)}%` }}
              />
            </div>
            {isOverEstimate && (
              <p className="text-[11px] text-amber-600 dark:text-amber-400 flex items-center gap-1">
                <AlertCircle className="w-3 h-3 shrink-0" />
                Actual time exceeds planned duration by {formatDuration(varianceMinutes)}.
              </p>
            )}
          </div>
        )}

        {/* ── Time Log History ─────────────────────────────── */}
        <div className="space-y-2 pt-1">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-semibold text-foreground uppercase tracking-wider">
              Labor Log Entries ({safeTimeLogs.length})
            </h4>
          </div>

          {safeTimeLogs.length > 0 ? (
            <div className="rounded-lg border border-border divide-y divide-border overflow-hidden">
              {safeTimeLogs.map((log) => {
                const isRunning = !log.endTime;
                const startDate = new Date(log.startTime);
                const endDate = log.endTime ? new Date(log.endTime) : null;
                const technicianName =
                  log.user
                    ? `${log.user.firstName} ${log.user.lastName}`.trim() || log.user.email
                    : "Technician";

                return (
                  <div
                    key={log.id}
                    className={cn(
                      "p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 transition-colors text-xs",
                      isRunning ? "bg-emerald-500/5" : "hover:bg-muted/30"
                    )}
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-foreground flex items-center gap-1">
                          <UserIcon className="w-3 h-3 text-muted-foreground shrink-0" />
                          {technicianName}
                        </span>

                        <span className="text-muted-foreground/40">•</span>

                        <span className="text-muted-foreground flex items-center gap-1">
                          <Calendar className="w-3 h-3 shrink-0" />
                          {startDate.toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" })}
                        </span>

                        <span className="text-muted-foreground font-mono tabular-nums">
                          {startDate.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                          {endDate ? ` – ${endDate.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}` : " (running)"}
                        </span>
                      </div>

                      {log.notes ? (
                        <p className="text-xs text-muted-foreground bg-muted/40 rounded px-2 py-1 italic max-w-xl">
                          "{log.notes}"
                        </p>
                      ) : (
                        <p className="text-[11px] text-muted-foreground/60 italic">
                          No notes recorded
                        </p>
                      )}
                    </div>

                    <div className="shrink-0 flex items-center gap-2 self-end sm:self-center">
                      {isRunning ? (
                        <span className="font-mono tabular-nums text-xs font-semibold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                          {formatElapsed(elapsedSeconds)}
                        </span>
                      ) : (
                        <span className="font-mono tabular-nums text-xs font-semibold px-2 py-0.5 rounded bg-muted text-foreground border border-border">
                          {formatDuration(log.durationMinutes || 0)}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="rounded-lg border border-dashed border-border p-6 text-center text-xs text-muted-foreground space-y-1.5">
              <Clock className="w-6 h-6 mx-auto text-muted-foreground/40" />
              <p className="font-medium text-foreground">No time entries recorded</p>
              <p>Start the timer while working on equipment or log completed labor manually.</p>
            </div>
          )}
        </div>
      </CardContent>

      {/* ── Dialog: Stop Timer Confirmation with Notes ───── */}
      <Dialog open={stopDialogOpen} onOpenChange={setStopDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Stop Labor Timer</DialogTitle>
            <DialogDescription>
              Conclude active session. Elapsed duration:{" "}
              <strong className="font-mono text-foreground">{formatElapsed(elapsedSeconds)}</strong>
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-2">
            <div className="space-y-1.5">
              <Label htmlFor="stopNotes" className="text-xs font-medium">
                Work Performed / Notes (optional)
              </Label>
              <Textarea
                id="stopNotes"
                rows={3}
                placeholder="e.g. Completed pressure test, replaced O-rings, calibrated valve."
                value={stopNotes}
                onChange={(e) => setStopNotes(e.target.value)}
                className="text-xs"
              />
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setStopDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="default"
              size="sm"
              onClick={handleConfirmStopTimer}
              disabled={isTimerLoading}
            >
              {isTimerLoading ? "Saving…" : "Stop & Save Log"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Dialog: Log Time Manually ────────────────────── */}
      <Dialog open={manualDialogOpen} onOpenChange={setManualDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Log Labor Time</DialogTitle>
            <DialogDescription>
              Record completed maintenance hours directly into this work order.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit(handleManualSubmit)} className="space-y-3 py-1">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="manualHours" className="text-xs">Hours</Label>
                <Input
                  id="manualHours"
                  type="number"
                  min={0}
                  step={1}
                  className="font-mono tabular-nums h-8 text-xs"
                  value={manualHours}
                  onChange={(e) => {
                    const h = parseInt(e.target.value, 10) || 0;
                    setManualHours(h);
                    handleManualHoursMinsChange(h, manualMins);
                  }}
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="manualMins" className="text-xs">Minutes (0–59)</Label>
                <Input
                  id="manualMins"
                  type="number"
                  min={0}
                  max={59}
                  step={1}
                  className="font-mono tabular-nums h-8 text-xs"
                  value={manualMins}
                  onChange={(e) => {
                    const m = parseInt(e.target.value, 10) || 0;
                    setManualMins(m);
                    handleManualHoursMinsChange(manualHours, m);
                  }}
                />
              </div>
            </div>

            {manualErrors.durationMinutes && (
              <p role="alert" className="text-[11px] text-danger font-medium">
                {manualErrors.durationMinutes.message}
              </p>
            )}

            <div className="space-y-1">
              <Label htmlFor="manualNotes" className="text-xs">
                Work Performed / Notes
              </Label>
              <Textarea
                id="manualNotes"
                rows={3}
                placeholder="Describe maintenance work executed..."
                className="text-xs"
                {...register("notes")}
              />
              {manualErrors.notes && (
                <p role="alert" className="text-[11px] text-danger font-medium">
                  {manualErrors.notes.message}
                </p>
              )}
            </div>

            <DialogFooter className="pt-2 gap-2 sm:gap-0">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setManualDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={isAddingTime}>
                {isAddingTime ? "Saving…" : "Save Labor Entry"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </Card>
  );
}

export default TimeLogSection;

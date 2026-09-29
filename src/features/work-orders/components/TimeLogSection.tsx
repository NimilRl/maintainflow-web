/**
 * @file TimeLogSection.tsx
 * @description Displays time log entries + manual time form + total labor.
 * Uses font-mono tabular-nums for numeric displays per design.md.
 */
"use client";

import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Clock, Plus, Timer, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { unwrapArray } from "@/lib/api/unwrap";
import {
  type TimeLog,
  type AddTimeLogFormValues,
  addTimeLogSchema,
  computeTotalMinutes,
  formatDuration,
} from "../types";

interface TimeLogSectionProps {
  timeLogs: TimeLog[];
  onAddManualTime: (values: { durationMinutes: number; notes?: string }) => void;
  onStartTimer: () => void;
  onStopTimer: () => void;
  isAddingTime: boolean;
  isTimerLoading: boolean;
  readOnly?: boolean;
}

export function TimeLogSection({
  timeLogs,
  onAddManualTime,
  onStartTimer,
  onStopTimer,
  isAddingTime,
  isTimerLoading,
  readOnly = false,
}: TimeLogSectionProps) {
  const [showForm, setShowForm] = useState(false);
  const safeTimeLogs = unwrapArray<TimeLog>(timeLogs);
  const totalMinutes = computeTotalMinutes(safeTimeLogs);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<AddTimeLogFormValues>({
    resolver: zodResolver(addTimeLogSchema),
    defaultValues: { durationMinutes: 30, notes: "" },
  });

  function onSubmit(values: AddTimeLogFormValues) {
    onAddManualTime({
      durationMinutes: values.durationMinutes,
      notes: values.notes || undefined,
    });
    reset();
    setShowForm(false);
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <Clock className="h-4 w-4 text-muted-foreground" />
            Time Tracking
          </CardTitle>
          {!readOnly && (
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                className="gap-1.5"
                onClick={onStartTimer}
                disabled={isTimerLoading}
              >
                <Timer className="h-3.5 w-3.5" />
                Start Timer
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="gap-1.5"
                onClick={onStopTimer}
                disabled={isTimerLoading}
              >
                Stop Timer
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="gap-1.5"
                onClick={() => setShowForm(!showForm)}
              >
                {showForm ? (
                  <X className="h-3.5 w-3.5" />
                ) : (
                  <Plus className="h-3.5 w-3.5" />
                )}
                {showForm ? "Cancel" : "Log Time"}
              </Button>
            </div>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Total */}
        <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
          <span className="text-sm text-muted-foreground">Total Labor</span>
          <span className="font-mono tabular-nums text-base font-semibold">
            {formatDuration(totalMinutes)}
          </span>
        </div>

        {/* Manual time form */}
        {showForm && (
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-3 p-3 border rounded-lg">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="durationMinutes">Duration (minutes)</Label>
                <Input
                  id="durationMinutes"
                  type="number"
                  min={1}
                  className="font-mono tabular-nums"
                  {...register("durationMinutes", { valueAsNumber: true })}
                />
                {errors.durationMinutes && (
                  <p className="text-xs text-danger">
                    {errors.durationMinutes.message}
                  </p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="timeNotes">Notes (optional)</Label>
                <Textarea
                  id="timeNotes"
                  rows={1}
                  placeholder="What was done"
                  {...register("notes")}
                />
                {errors.notes && (
                  <p className="text-xs text-danger">{errors.notes.message}</p>
                )}
              </div>
            </div>
            <Button type="submit" size="sm" disabled={isAddingTime}>
              {isAddingTime ? "Saving…" : "Save Time Entry"}
            </Button>
          </form>
        )}

        {/* Time log entries */}
        {safeTimeLogs.length > 0 ? (
          <div className="space-y-2">
            {safeTimeLogs.map((log) => (
              <div
                key={log.id}
                className="flex items-center justify-between py-2 px-3 text-sm border-b last:border-b-0"
              >
                <div className="space-y-0.5">
                  <span className="font-mono tabular-nums text-foreground">
                    {formatDuration(log.durationMinutes)}
                  </span>
                  {log.notes && (
                    <p className="text-xs text-muted-foreground">{log.notes}</p>
                  )}
                </div>
                <span className="text-xs text-muted-foreground font-mono tabular-nums">
                  {new Date(log.startTime).toLocaleDateString()}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground text-center py-3">
            No time entries yet
          </p>
        )}
      </CardContent>
    </Card>
  );
}

export default TimeLogSection;

/**
 * @file SchedulePreview.tsx
 * @description Real-time server-calculated preview of upcoming maintenance plan occurrences.
 * Debounces calls by 400ms to POST /api/v1/preventive-maintenance/preview with count 5.
 * Formats dates in the plan's timezone with weekday (e.g. Thu, Jan 3, 2030 · 06:00).
 * Handles skeleton, error, and empty states.
 * Follows rules.md: Work section tokens, mono tabular-nums, sentence case, zero 'any'.
 */
"use client";

import React, { useEffect, useState, useMemo } from "react";
import { Calendar, AlertCircle } from "lucide-react";
import { preventiveMaintenanceControllerPreview } from "@/lib/api/generated/preventive-maintenance/preventive-maintenance";
import { unwrapData } from "@/lib/api/unwrap";
import type { PreviewScheduleResponseDto } from "@/lib/api/generated/model/previewScheduleResponseDto";
import type { PmScheduleDto } from "@/lib/api/generated/model/pmScheduleDto";
import { formatInZoneWithWeekday, resolveSafeTimezone } from "../tzHelpers";

interface SchedulePreviewProps {
  schedule?: PmScheduleDto | null;
  planTimezone?: string;
  className?: string;
  title?: string;
  isValid?: boolean;
}

export function SchedulePreview({
  schedule,
  planTimezone,
  className = "",
  title = "Schedule projection",
  isValid = true,
}: SchedulePreviewProps) {
  const [occurrences, setOccurrences] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const activeZone = resolveSafeTimezone(schedule?.timezone || planTimezone);

  // Stable serialized schedule key to prevent unnecessary effect triggers
  const scheduleKey = useMemo(() => {
    if (!schedule || !isValid) return "";
    if (!schedule.unit || !schedule.interval || !schedule.startAt) return "";
    return JSON.stringify(schedule);
  }, [schedule, isValid]);

  useEffect(() => {
    if (!scheduleKey) {
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setIsLoading(true);
      setError(null);

      try {
        const parsedSchedule = JSON.parse(scheduleKey) as PmScheduleDto;
        const response = await preventiveMaintenanceControllerPreview(
          {
            schedule: parsedSchedule,
            count: 5,
          },
          { signal: controller.signal }
        );

        if (controller.signal.aborted) return;

        const data = unwrapData<PreviewScheduleResponseDto>(response);
        const dates = data?.occurrences || [];
        setOccurrences(dates);
        setError(null);
      } catch (err: unknown) {
        if (controller.signal.aborted) return;
        const msg =
          err instanceof Error ? err.message : "Failed to calculate preview";
        setError(msg);
        setOccurrences([]);
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }, 400);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [scheduleKey]);

  const displayedOccurrences = scheduleKey ? occurrences : [];

  return (
    <div
      className={`rounded-md border border-border/80 bg-muted/30 p-3 space-y-2.5 ${className}`}
      data-slot="schedule-preview"
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs font-medium text-foreground">
          <Calendar className="size-3.5 text-section-work-fg" />
          <span>{title}</span>
        </div>
        {activeZone && (
          <span className="text-[10px] text-muted-foreground font-mono">
            {activeZone}
          </span>
        )}
      </div>

      {/* Loading Skeleton */}
      {isLoading && displayedOccurrences.length === 0 && (
        <div className="space-y-1.5 pt-1" data-slot="schedule-preview-loading">
          {[1, 2, 3, 4, 5].map((i) => (
            <div
              key={i}
              className="h-7 rounded bg-muted/60 animate-pulse border border-border/30"
            />
          ))}
        </div>
      )}

      {/* Error state */}
      {error && !isLoading && (
        <div
          className="flex items-center gap-2 p-2.5 text-xs rounded bg-destructive/10 text-destructive border border-destructive/20"
          role="alert"
        >
          <AlertCircle className="size-3.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Empty occurrences state */}
      {!isLoading && !error && displayedOccurrences.length === 0 && schedule && (
        <p className="text-xs text-muted-foreground py-2 text-center">
          No upcoming occurrences found for this schedule.
        </p>
      )}

      {/* Occurrences list */}
      {displayedOccurrences.length > 0 && (
        <div className="grid grid-cols-1 gap-1.5 pt-0.5">
          {displayedOccurrences.map((occ, idx) => (
            <div
              key={idx}
              data-run-index={idx + 1}
              className="flex items-center justify-between text-xs px-2.5 py-1.5 rounded bg-card border border-border/60"
            >
              <span className="text-muted-foreground font-medium">
                Run {idx + 1}
              </span>
              <span className="font-mono tabular-nums text-foreground font-medium">
                {formatInZoneWithWeekday(occ, activeZone)}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Label */}
      <p className="text-[11px] text-muted-foreground leading-relaxed">
        Calculated by the server.
      </p>
    </div>
  );
}

export default SchedulePreview;

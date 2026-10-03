/**
 * @file NextRunsPreview.tsx
 * @description Renders a projected preview of the next 5 maintenance plan runs.
 * Uses native Date math via computeNextRuns.
 * Follows rules.md: design tokens only, mono tabular-nums, sentence case.
 */
"use client";

import React from "react";
import { Calendar } from "lucide-react";
import { format } from "date-fns";
import { computeNextRuns } from "../computeNextRuns";
import type { PmFrequency } from "../types";

interface NextRunsPreviewProps {
  frequency: PmFrequency;
  intervalDays?: number | null;
  baseDate?: Date | string | null;
  includeBaseDate?: boolean;
  className?: string;
  title?: string;
  subtitle?: string;
}

export function NextRunsPreview({
  frequency,
  intervalDays,
  baseDate,
  includeBaseDate = false,
  className = "",
  title = "Upcoming runs",
  subtitle,
}: NextRunsPreviewProps) {
  const dates = React.useMemo(() => {
    return computeNextRuns({
      frequency,
      intervalDays,
      baseDate,
      count: 5,
      includeBaseDate,
    });
  }, [frequency, intervalDays, baseDate, includeBaseDate]);

  return (
    <div
      className={`rounded-md border border-border/80 bg-muted/30 p-3 space-y-2 ${className}`}
      data-slot="next-runs-preview"
    >
      <div className="flex items-center gap-2 text-xs font-medium text-foreground">
        <Calendar className="size-3.5 text-muted-foreground" />
        <span>{title}</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1">
        {dates.map((date, idx) => (
          <div
            key={idx}
            data-run-index={idx + 1}
            className="flex items-center justify-between text-xs px-2.5 py-1 rounded bg-card border border-border/60"
          >
            <span className="text-muted-foreground">Run {idx + 1}</span>
            <span className="font-mono tabular-nums text-foreground font-medium">
              {format(date, "MMM d, yyyy")}
            </span>
          </div>
        ))}
      </div>

      <p className="text-[11px] text-muted-foreground leading-relaxed">
        {subtitle || "Approximate: server time zone; checked about every 15 minutes."}
      </p>
    </div>
  );
}

export default NextRunsPreview;

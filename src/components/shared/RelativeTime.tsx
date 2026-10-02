/**
 * @file RelativeTime.tsx
 * @description Accessible relative time component using Base UI / shadcn Tooltip.
 * Renders a semantic <time dateTime={ISO}> showing relative text (e.g. "2 hours ago"),
 * with full local date and time (e.g. "Sep 30, 2026, 11:25 PM") shown in a mono tooltip
 * on hover (within ~250-300ms) or keyboard focus (tabIndex 0).
 * Handles missing/invalid dates safely with a dash fallback.
 * Strictly typed, zero 'any'.
 */
"use client";

import React, { useMemo } from "react";
import { format, formatDistanceToNow, isValid, parseISO } from "date-fns";
import {
  Tooltip,
  TooltipTrigger,
  TooltipContent,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

export interface RelativeTimeProps {
  /** ISO date string, timestamp number, or Date object */
  date: string | number | Date | null | undefined;
  /** Custom CSS classes for the <time> element */
  className?: string;
  /** Fallback string if date is missing or invalid. Defaults to "–" */
  fallback?: string;
  /** Optional prefix (e.g. "Updated ") */
  prefix?: string;
  /** Optional suffix */
  suffix?: string;
  /** Exact date format string for tooltip. Defaults to "MMM d, yyyy, h:mm a" */
  formatExact?: string;
  /** Tooltip placement side */
  side?: "top" | "right" | "bottom" | "left";
  /** Tooltip placement alignment */
  align?: "start" | "center" | "end";
  /** Flag indicating an optimistic local state */
  isOptimistic?: boolean;
  /** Text to display when in optimistic state (defaults to "Sending…") */
  optimisticText?: string;
}

function parseDateSafely(
  date: string | number | Date | null | undefined
): Date | null {
  if (!date) return null;
  try {
    const d =
      typeof date === "string"
        ? parseISO(date)
        : date instanceof Date
        ? date
        : new Date(date);
    return isValid(d) && !isNaN(d.getTime()) ? d : null;
  } catch {
    return null;
  }
}

export function RelativeTime({
  date,
  className = "",
  fallback = "–",
  prefix = "",
  suffix = "",
  formatExact = "MMM d, yyyy, h:mm a",
  side = "top",
  align = "center",
  isOptimistic = false,
  optimisticText = "Sending…",
}: RelativeTimeProps) {
  const parsedDate = useMemo(() => parseDateSafely(date), [date]);

  // Handle optimistic local state
  if (isOptimistic) {
    return (
      <span className={cn("font-mono tabular-nums text-muted-foreground", className)}>
        {optimisticText}
      </span>
    );
  }

  // Handle invalid or missing dates safely
  if (!parsedDate) {
    return (
      <span className={cn("text-muted-foreground", className)}>
        {fallback}
      </span>
    );
  }

  const isoString = parsedDate.toISOString();
  const exactFormatted = format(parsedDate, formatExact);
  const relativeText = formatDistanceToNow(parsedDate, { addSuffix: true });
  const displayText = `${prefix}${relativeText}${suffix}`;

  return (
    <Tooltip>
      <TooltipTrigger
        delay={250}
        render={
          <time
            dateTime={isoString}
            tabIndex={0}
            aria-label={exactFormatted}
            data-slot="relative-time"
            className={cn(
              "font-mono tabular-nums cursor-default transition-colors hover:text-foreground focus:outline-none focus-visible:ring-1 focus-visible:ring-ring rounded-xs",
              className
            )}
          >
            {displayText}
          </time>
        }
      />
      <TooltipContent
        side={side}
        align={align}
        className="font-mono text-xs shadow-md select-none"
      >
        {exactFormatted}
      </TooltipContent>
    </Tooltip>
  );
}

export default RelativeTime;

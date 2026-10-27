/**
 * @file DateDivider.tsx
 * @description Sticky date divider pill separating messages across calendar days.
 */
"use client";

import React from "react";
import { isToday, isYesterday, format, parseISO } from "date-fns";

export interface DateDividerProps {
  date: string;
}

export function DateDivider({ date }: DateDividerProps) {
  let label = date;
  try {
    const d = parseISO(date);
    if (!isNaN(d.getTime())) {
      if (isToday(d)) {
        label = "Today";
      } else if (isYesterday(d)) {
        label = "Yesterday";
      } else {
        label = format(d, "MMMM d, yyyy");
      }
    }
  } catch {
    label = date;
  }

  return (
    <div className="relative flex items-center justify-center my-4 select-none">
      <div className="absolute inset-0 flex items-center">
        <div className="w-full border-t border-border/60" />
      </div>
      <span className="relative px-3 py-0.5 rounded-full bg-card border border-border text-[10px] font-semibold text-muted-foreground shadow-2xs">
        {label}
      </span>
    </div>
  );
}

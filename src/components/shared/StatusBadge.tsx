/**
 * @file StatusBadge.tsx
 * @description Standardized dot + label status indicator adhering to design tokens.
 * Uses 7px status dot and sentence-case label.
 */
"use client";

import React from "react";
import { cn } from "@/lib/utils";

export interface StatusBadgeProps {
  status?: string;
  label?: string;
  variant?: "dot" | "pill";
  dotColorClass?: string;
  className?: string;
}

const DEFAULT_STATUS_MAP: Record<string, { label: string; dotClass: string }> = {
  // Work orders
  open: { label: "Open", dotClass: "bg-info" },
  in_progress: { label: "In progress", dotClass: "bg-progress" },
  on_hold: { label: "On hold", dotClass: "bg-warning" },
  complete: { label: "Complete", dotClass: "bg-success" },
  cancelled: { label: "Cancelled", dotClass: "bg-neutral-status" },
  // Plans / Maintenance
  active: { label: "Active", dotClass: "bg-success" },
  paused: { label: "Paused", dotClass: "bg-warning" },
  draft: { label: "Draft", dotClass: "bg-muted-foreground" },
  // Requests
  pending: { label: "Pending", dotClass: "bg-warning" },
  approved: { label: "Approved", dotClass: "bg-success" },
  declined: { label: "Declined", dotClass: "bg-destructive" },
  // Assets
  operational: { label: "Operational", dotClass: "bg-success" },
  down: { label: "Down", dotClass: "bg-destructive" },
  maintenance: { label: "Maintenance", dotClass: "bg-warning" },
  decommissioned: { label: "Decommissioned", dotClass: "bg-muted-foreground" },
};

export function StatusBadge({
  status,
  label,
  dotColorClass,
  className,
}: StatusBadgeProps) {
  const normalizedKey = status?.toLowerCase().replace(/\s+/g, "_") || "";
  const config = DEFAULT_STATUS_MAP[normalizedKey];

  const displayLabel = label || config?.label || status || "Unknown";
  const displayDotClass = dotColorClass || config?.dotClass || "bg-muted-foreground";

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 text-xs text-foreground font-normal whitespace-nowrap",
        className
      )}
    >
      <span
        className={cn("w-1.5 h-1.5 rounded-full shrink-0", displayDotClass)}
        aria-hidden="true"
      />
      <span>{displayLabel}</span>
    </span>
  );
}

export default StatusBadge;

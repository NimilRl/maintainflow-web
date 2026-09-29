/**
 * @file PriorityBadge.tsx
 * @description Accessible priority badge for Work Orders per design.md §3.
 * Always renders icon + label + semantic color token for WCAG AA compliance.
 * Handled priorities: "none" | "low" | "medium" | "high" (verified against live backend).
 */
import React from "react";
import { ArrowDown, ArrowUp, Minus, Equal } from "lucide-react";
import { Priority } from "../types";
import { cn } from "@/lib/utils";

export interface PriorityBadgeProps {
  priority: Priority;
  className?: string;
}

const PRIORITY_CONFIG: Record<
  Priority,
  { label: string; icon: React.ComponentType<{ className?: string }>; style: string }
> = {
  none: {
    label: "None",
    icon: Minus,
    style: "bg-muted text-muted-foreground border-border",
  },
  low: {
    label: "Low",
    icon: ArrowDown,
    style: "bg-info/10 text-info border-info/20",
  },
  medium: {
    label: "Medium",
    icon: Equal,
    style: "bg-warning/10 text-warning border-warning/20",
  },
  high: {
    label: "High",
    icon: ArrowUp,
    style: "bg-danger/10 text-danger border-danger/20 font-semibold",
  },
};

export function PriorityBadge({
  priority,
  className = "",
}: PriorityBadgeProps) {
  const config = PRIORITY_CONFIG[priority] || PRIORITY_CONFIG.none;
  const Icon = config.icon;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium border",
        config.style,
        className
      )}
    >
      <Icon className="w-3 h-3" aria-hidden="true" />
      <span>{config.label}</span>
    </span>
  );
}

export default PriorityBadge;

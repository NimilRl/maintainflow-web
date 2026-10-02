/**
 * @file PriorityBadge.tsx
 * @description Accessible priority badge for Work Orders per design.md §6.
 * Two variants:
 *   - "pill" (default): icon + label with border; used in detail headers.
 *   - "compact": icon + colored word only; used in all table rows.
 * Priority mapping (design.md §6):
 *   high=--danger, medium=--warning, low=--muted-foreground, none=--neutral-status
 */
import React from "react";
import { ArrowDown, ArrowUp, Minus, Equal } from "lucide-react";
import { Priority } from "../types";
import { cn } from "@/lib/utils";

import { BadgeVariant } from "./WorkOrderStatusBadge";
export type { BadgeVariant };
export interface PriorityBadgeProps {
  priority: Priority;
  variant?: BadgeVariant;
  className?: string;
}

const PRIORITY_CONFIG: Record<
  Priority,
  {
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    pillStyle: string;
    wordColor: string;
  }
> = {
  none: {
    label: "None",
    icon: Minus,
    pillStyle: "bg-muted text-neutral-status border-border",
    wordColor: "text-neutral-status",
  },
  low: {
    label: "Low",
    icon: ArrowDown,
    pillStyle: "bg-muted text-muted-foreground border-border",
    wordColor: "text-muted-foreground",
  },
  medium: {
    label: "Medium",
    icon: Equal,
    pillStyle: "bg-warning/10 text-warning border-warning/20",
    wordColor: "text-warning",
  },
  high: {
    label: "High",
    icon: ArrowUp,
    pillStyle: "bg-danger/10 text-danger border-danger/20 font-semibold",
    wordColor: "text-danger font-semibold",
  },
};

export function PriorityBadge({
  priority,
  variant = "pill",
  className = "",
}: PriorityBadgeProps) {
  const config = PRIORITY_CONFIG[priority] ?? PRIORITY_CONFIG.none;
  const Icon = config.icon;

  if (variant === "compact") {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1 text-xs",
          config.wordColor,
          className
        )}
      >
        <Icon className="w-3 h-3" aria-hidden="true" />
        <span>{config.label}</span>
      </span>
    );
  }

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium border",
        config.pillStyle,
        className
      )}
    >
      <Icon className="w-3 h-3" aria-hidden="true" />
      <span>{config.label}</span>
    </span>
  );
}

export default PriorityBadge;

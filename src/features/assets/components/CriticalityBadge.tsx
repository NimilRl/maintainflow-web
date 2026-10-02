/**
 * @file CriticalityBadge.tsx
 * @description Accessible criticality badge for Assets per design.md §6.
 * Two variants:
 *   - "pill" (default): icon + label with border.
 *   - "compact": icon + colored word (for table rows).
 * Criticality mapping (design.md §6):
 *   high=--danger, medium=--warning, low=--muted-foreground
 *   "critical" is treated as an alias for "high".
 */
import React from "react";
import { ArrowDown, Equal, ArrowUp, AlertOctagon } from "lucide-react";
import type { AssetCriticality } from "../types";
import { cn } from "@/lib/utils";

export type BadgeVariant = "pill" | "compact";

export interface CriticalityBadgeProps {
  criticality: AssetCriticality;
  variant?: BadgeVariant;
  className?: string;
}

const CRITICALITY_CONFIG: Record<
  AssetCriticality,
  {
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    pillStyle: string;
    wordColor: string;
  }
> = {
  low: {
    label: "Low",
    icon: ArrowDown,
    pillStyle: "bg-muted text-muted-foreground border-border",
    wordColor: "text-muted-foreground",
  },
  medium: {
    label: "Medium",
    icon: Equal,
    pillStyle: "bg-warning/10 text-warning border-warning/20 font-medium",
    wordColor: "text-warning",
  },
  high: {
    label: "High",
    icon: ArrowUp,
    pillStyle: "bg-danger/10 text-danger border-danger/20 font-semibold",
    wordColor: "text-danger font-semibold",
  },
  critical: {
    label: "Critical",
    icon: AlertOctagon,
    pillStyle: "bg-danger/10 text-danger border-danger/20 font-semibold",
    wordColor: "text-danger font-semibold",
  },
};

export function CriticalityBadge({
  criticality,
  variant = "pill",
  className = "",
}: CriticalityBadgeProps) {
  const config = CRITICALITY_CONFIG[criticality] ?? CRITICALITY_CONFIG.medium;
  const Icon = config.icon;

  if (variant === "compact") {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1 text-xs capitalize",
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
        "inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium border capitalize",
        config.pillStyle,
        className
      )}
    >
      <Icon className="w-3 h-3" aria-hidden="true" />
      <span>{config.label}</span>
    </span>
  );
}

export default CriticalityBadge;

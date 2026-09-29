/**
 * @file CriticalityBadge.tsx
 * @description Accessible criticality badge for equipment and assets per design.md §3.
 * Pairs icon + label + semantic color tokens for WCAG AA compliance.
 * Handled levels: "low", "medium", "high", "critical".
 */
import React from "react";
import { ArrowDown, Equal, ArrowUp, AlertOctagon } from "lucide-react";
import type { AssetCriticality } from "../types";
import { cn } from "@/lib/utils";

export interface CriticalityBadgeProps {
  criticality: AssetCriticality;
  className?: string;
}

const CRITICALITY_CONFIG: Record<
  AssetCriticality,
  {
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    style: string;
  }
> = {
  low: {
    label: "Low",
    icon: ArrowDown,
    style: "bg-muted text-muted-foreground border-border",
  },
  medium: {
    label: "Medium",
    icon: Equal,
    style: "bg-info/10 text-info border-info/20",
  },
  high: {
    label: "High",
    icon: ArrowUp,
    style: "bg-warning/10 text-warning border-warning/20 font-medium",
  },
  critical: {
    label: "Critical",
    icon: AlertOctagon,
    style: "bg-danger/10 text-danger border-danger/20 font-semibold",
  },
};

export function CriticalityBadge({
  criticality,
  className = "",
}: CriticalityBadgeProps) {
  const config = CRITICALITY_CONFIG[criticality] || CRITICALITY_CONFIG.medium;
  const Icon = config.icon;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium border capitalize",
        config.style,
        className
      )}
    >
      <Icon className="w-3 h-3" aria-hidden="true" />
      <span>{config.label}</span>
    </span>
  );
}

export default CriticalityBadge;

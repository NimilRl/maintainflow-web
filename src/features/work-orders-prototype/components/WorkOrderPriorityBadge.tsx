/**
 * @file WorkOrderPriorityBadge.tsx
 * @description Priority indicator for manufacturing work orders (Critical, High, Medium, Low).
 */
import React from "react";
import { cn } from "@/lib/utils";
import type { PrototypePriority } from "../types";
import { AlertCircle, AlertTriangle, ArrowUp, ArrowDown } from "lucide-react";

export interface WorkOrderPriorityBadgeProps {
  priority: PrototypePriority;
  className?: string;
  showIcon?: boolean;
}

const PRIORITY_CONFIG: Record<
  PrototypePriority,
  {
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    className: string;
  }
> = {
  critical: {
    label: "Critical",
    icon: AlertCircle,
    className: "bg-danger/20 text-danger border-danger/40 font-bold",
  },
  high: {
    label: "High",
    icon: AlertTriangle,
    className: "bg-danger/15 text-danger border-danger/30 font-semibold",
  },
  medium: {
    label: "Medium",
    icon: ArrowUp,
    className: "bg-warning/15 text-warning border-warning/30",
  },
  low: {
    label: "Low",
    icon: ArrowDown,
    className: "bg-muted text-muted-foreground border-border",
  },
};

export function WorkOrderPriorityBadge({
  priority,
  className,
  showIcon = true,
}: WorkOrderPriorityBadgeProps) {
  const config = PRIORITY_CONFIG[priority] || PRIORITY_CONFIG.medium;
  const Icon = config.icon;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs border select-none shrink-0",
        config.className,
        className
      )}
    >
      {showIcon && <Icon className="w-3 h-3 shrink-0" />}
      <span>{config.label}</span>
    </span>
  );
}


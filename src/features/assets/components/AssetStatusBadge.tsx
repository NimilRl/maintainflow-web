/**
 * @file AssetStatusBadge.tsx
 * @description Accessible status badge for Assets per design.md §6.
 * Two variants:
 *   - "pill" (default): icon + label with border; used in detail headers.
 *   - "compact": 7px dot + the word; used in table rows.
 * Asset status mapping (design.md §6):
 *   online=--success, offline_planned=--warning,
 *   offline_unplanned=--danger, decommissioned=--neutral-status
 *
 * Verified statuses from live backend (2026-09-30):
 *   online | offline_planned | offline_unplanned | decommissioned
 */
import React from "react";
import { Activity, Clock, AlertTriangle, Archive } from "lucide-react";
import type { AssetStatus } from "../types";
import { cn } from "@/lib/utils";

import { BadgeVariant } from "./CriticalityBadge";
export type { BadgeVariant };
export interface AssetStatusBadgeProps {
  status: AssetStatus;
  variant?: BadgeVariant;
  className?: string;
}

const STATUS_CONFIG: Record<
  AssetStatus,
  {
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    pillStyle: string;
    dotColor: string;
    wordColor: string;
  }
> = {
  online: {
    label: "Online",
    icon: Activity,
    pillStyle: "bg-success/10 text-success border-success/20",
    dotColor: "var(--success)",
    wordColor: "text-success",
  },
  offline_planned: {
    label: "Offline (planned)",
    icon: Clock,
    pillStyle: "bg-warning/10 text-warning border-warning/20",
    dotColor: "var(--warning)",
    wordColor: "text-warning",
  },
  offline_unplanned: {
    label: "Offline (unplanned)",
    icon: AlertTriangle,
    pillStyle: "bg-danger/10 text-danger border-danger/20",
    dotColor: "var(--danger)",
    wordColor: "text-danger",
  },
  decommissioned: {
    label: "Decommissioned",
    icon: Archive,
    pillStyle: "bg-muted text-neutral-status border-border",
    dotColor: "var(--neutral-status)",
    wordColor: "text-neutral-status",
  },
};

export function AssetStatusBadge({
  status,
  variant = "pill",
  className = "",
}: AssetStatusBadgeProps) {
  const config = STATUS_CONFIG[status] ?? STATUS_CONFIG.online;
  const Icon = config.icon;

  if (variant === "compact") {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1 text-xs font-medium",
          config.wordColor,
          className
        )}
      >
        <span
          className="shrink-0 rounded-full"
          style={{ width: 7, height: 7, backgroundColor: config.dotColor }}
          aria-hidden="true"
        />
        <span>{config.label}</span>
      </span>
    );
  }

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border",
        config.pillStyle,
        className
      )}
    >
      <Icon className="w-3.5 h-3.5" aria-hidden="true" />
      <span>{config.label}</span>
    </span>
  );
}

export default AssetStatusBadge;

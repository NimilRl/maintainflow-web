/**
 * @file AssetStatusBadge.tsx
 * @description Accessible status badge for Assets per design.md §3.
 * Pairs icon + label + color token (never color alone) for WCAG AA compliance.
 *
 * VERIFIED statuses from live backend (2026-09-30):
 *   online | offline_planned | offline_unplanned | decommissioned
 */
import React from "react";
import { Activity, Clock, AlertTriangle, Archive } from "lucide-react";
import type { AssetStatus } from "../types";
import { cn } from "@/lib/utils";

export interface AssetStatusBadgeProps {
  status: AssetStatus;
  className?: string;
}

const STATUS_CONFIG: Record<
  AssetStatus,
  {
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    style: string;
  }
> = {
  online: {
    label: "Online",
    icon: Activity,
    style: "bg-success/10 text-success border-success/20",
  },
  offline_planned: {
    label: "Offline (Planned)",
    icon: Clock,
    style: "bg-warning/10 text-warning border-warning/20",
  },
  offline_unplanned: {
    label: "Offline (Unplanned)",
    icon: AlertTriangle,
    style: "bg-danger/10 text-danger border-danger/20",
  },
  decommissioned: {
    label: "Decommissioned",
    icon: Archive,
    style: "bg-muted text-muted-foreground border-border",
  },
};

export function AssetStatusBadge({
  status,
  className = "",
}: AssetStatusBadgeProps) {
  const config = STATUS_CONFIG[status] ?? STATUS_CONFIG.online;
  const Icon = config.icon;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border",
        config.style,
        className
      )}
    >
      <Icon className="w-3.5 h-3.5" aria-hidden="true" />
      <span>{config.label}</span>
    </span>
  );
}

export default AssetStatusBadge;

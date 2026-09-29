/**
 * @file AssetStatusBadge.tsx
 * @description Accessible status badge for Assets per design.md §3.
 * Pairs icon + label + color token (never color alone) for WCAG AA compliance.
 * Handled statuses: "online" (success), "offline" (muted), "do_not_track" (warning).
 */
import React from "react";
import { Activity, PowerOff, EyeOff } from "lucide-react";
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
  offline: {
    label: "Offline",
    icon: PowerOff,
    style: "bg-muted text-muted-foreground border-border",
  },
  do_not_track: {
    label: "Do Not Track",
    icon: EyeOff,
    style: "bg-warning/10 text-warning border-warning/20",
  },
};

export function AssetStatusBadge({
  status,
  className = "",
}: AssetStatusBadgeProps) {
  const config = STATUS_CONFIG[status] || STATUS_CONFIG.online;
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

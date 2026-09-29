/**
 * @file WorkOrderStatusBadge.tsx
 * @description Accessible status badge for Work Orders per design.md §3.
 * Always renders icon + label + color token (never color alone) for WCAG AA compliance.
 */
import React from "react";
import { Clock, PlayCircle, PauseCircle, CheckCircle2, XCircle } from "lucide-react";
import { WorkOrderStatus } from "../types";
import { cn } from "@/lib/utils";

export interface WorkOrderStatusBadgeProps {
  status: WorkOrderStatus;
  className?: string;
}

const STATUS_CONFIG: Record<
  WorkOrderStatus,
  { label: string; icon: React.ComponentType<{ className?: string }>; style: string }
> = {
  open: {
    label: "Open",
    icon: Clock,
    style: "bg-info/10 text-info border-info/20",
  },
  in_progress: {
    label: "In Progress",
    icon: PlayCircle,
    style: "bg-primary/10 text-primary border-primary/20",
  },
  on_hold: {
    label: "On Hold",
    icon: PauseCircle,
    style: "bg-warning/10 text-warning border-warning/20",
  },
  complete: {
    label: "Complete",
    icon: CheckCircle2,
    style: "bg-success/10 text-success border-success/20",
  },
  cancelled: {
    label: "Cancelled",
    icon: XCircle,
    style: "bg-muted text-muted-foreground border-border",
  },
};

export function WorkOrderStatusBadge({
  status,
  className = "",
}: WorkOrderStatusBadgeProps) {
  const config = STATUS_CONFIG[status] || STATUS_CONFIG.open;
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

export default WorkOrderStatusBadge;

/**
 * @file WorkOrderStatusBadge.tsx
 * @description Status badge component for prototype work orders.
 * Follows design.md tokens and semantic color mapping.
 */
import React from "react";
import { cn } from "@/lib/utils";
import type { PrototypeWorkOrderStatus } from "../types";
import {
  Clock,
  UserCheck,
  Play,
  Pause,
  CheckCircle2,
  FileCheck,
  XCircle,
  AlertOctagon,
  RotateCcw,
} from "lucide-react";

export interface WorkOrderStatusBadgeProps {
  status: PrototypeWorkOrderStatus;
  className?: string;
  variant?: "pill" | "dot";
}

const STATUS_CONFIG: Record<
  PrototypeWorkOrderStatus,
  {
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    pillClass: string;
    dotClass: string;
  }
> = {
  open: {
    label: "Open",
    icon: Clock,
    pillClass: "bg-info/15 text-info border-info/30",
    dotClass: "bg-info",
  },
  assigned: {
    label: "Assigned",
    icon: UserCheck,
    pillClass: "bg-progress/15 text-progress border-progress/30",
    dotClass: "bg-progress",
  },
  in_progress: {
    label: "In Progress",
    icon: Play,
    pillClass: "bg-progress/20 text-progress border-progress/40 font-semibold",
    dotClass: "bg-progress animate-pulse",
  },
  on_hold: {
    label: "On Hold",
    icon: Pause,
    pillClass: "bg-warning/15 text-warning border-warning/30",
    dotClass: "bg-warning",
  },
  completed_pending_review: {
    label: "Pending Review",
    icon: FileCheck,
    pillClass: "bg-teal-500/15 text-teal-700 dark:text-teal-300 border-teal-500/30",
    dotClass: "bg-teal-500",
  },
  closed: {
    label: "Closed",
    icon: CheckCircle2,
    pillClass: "bg-success/15 text-success border-success/30",
    dotClass: "bg-success",
  },
  cancelled: {
    label: "Cancelled",
    icon: XCircle,
    pillClass: "bg-muted text-muted-foreground border-border",
    dotClass: "bg-neutral-status",
  },
  rejected: {
    label: "Rejected",
    icon: AlertOctagon,
    pillClass: "bg-danger/15 text-danger border-danger/30",
    dotClass: "bg-danger",
  },
  reopened: {
    label: "Reopened",
    icon: RotateCcw,
    pillClass: "bg-amber-600/15 text-amber-600 dark:text-amber-400 border-amber-600/30",
    dotClass: "bg-amber-600",
  },
};

export function WorkOrderStatusBadge({
  status,
  className,
  variant = "pill",
}: WorkOrderStatusBadgeProps) {
  const config = STATUS_CONFIG[status] || STATUS_CONFIG.open;
  const Icon = config.icon;

  if (variant === "dot") {
    return (
      <span className={cn("inline-flex items-center gap-1.5 text-xs font-medium", className)}>
        <span className={cn("w-2 h-2 rounded-full shrink-0", config.dotClass)} />
        <span>{config.label}</span>
      </span>
    );
  }

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium border select-none shrink-0",
        config.pillClass,
        className
      )}
    >
      <Icon className="w-3 h-3 shrink-0" />
      <span>{config.label}</span>
    </span>
  );
}


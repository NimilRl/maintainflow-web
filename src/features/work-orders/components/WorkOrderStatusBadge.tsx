/**
 * @file WorkOrderStatusBadge.tsx
 * @description Accessible status badge for Work Orders per design.md §6.
 * Two variants:
 *   - "pill" (default): icon + label; used in detail headers and drawer titles.
 *   - "compact": 7 px dot + the word only; used in all table rows.
 * Always uses semantic tokens (never raw hex or palette classes).
 * WO status mapping (design.md §6):
 *   open=--info, in_progress=--progress, on_hold=--warning,
 *   complete=--success, cancelled=--neutral-status
 */
import React from "react";
import { Clock, PlayCircle, PauseCircle, CheckCircle2, XCircle } from "lucide-react";
import { WorkOrderStatus } from "../types";
import { cn } from "@/lib/utils";

export type BadgeVariant = "pill" | "compact";

export interface WorkOrderStatusBadgeProps {
  status: WorkOrderStatus;
  variant?: BadgeVariant;
  className?: string;
}

const STATUS_CONFIG: Record<
  WorkOrderStatus,
  {
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    /** Tailwind utility classes using semantic tokens only */
    pillStyle: string;
    /** Dot color using semantic token via inline style; word color via tailwind */
    dotColor: string;
    wordColor: string;
  }
> = {
  open: {
    label: "Open",
    icon: Clock,
    pillStyle: "bg-info/10 text-info border-info/20",
    dotColor: "var(--info)",
    wordColor: "text-info",
  },
  in_progress: {
    label: "In progress",
    icon: PlayCircle,
    pillStyle: "bg-progress/10 text-progress border-progress/20",
    dotColor: "var(--progress)",
    wordColor: "text-progress",
  },
  on_hold: {
    label: "On hold",
    icon: PauseCircle,
    pillStyle: "bg-warning/10 text-warning border-warning/20",
    dotColor: "var(--warning)",
    wordColor: "text-warning",
  },
  complete: {
    label: "Complete",
    icon: CheckCircle2,
    pillStyle: "bg-success/10 text-success border-success/20",
    dotColor: "var(--success)",
    wordColor: "text-success",
  },
  cancelled: {
    label: "Cancelled",
    icon: XCircle,
    pillStyle: "bg-muted text-neutral-status border-border",
    dotColor: "var(--neutral-status)",
    wordColor: "text-neutral-status",
  },
};

export function WorkOrderStatusBadge({
  status,
  variant = "pill",
  className = "",
}: WorkOrderStatusBadgeProps) {
  const config = STATUS_CONFIG[status] ?? STATUS_CONFIG.open;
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

export default WorkOrderStatusBadge;

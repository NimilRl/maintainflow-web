/**
 * @file RequestStatusBadge.tsx
 * @description Accessible status badge for Work Requests per design.md §6.
 * Two variants:
 *   - "pill" (default): icon + label with border; used in detail headers.
 *   - "compact": 7px dot + the word; used in table rows.
 * Request status mapping (design.md §6):
 *   pending=--warning, approved=--success, declined=--danger, cancelled=--neutral-status
 */
import React from "react";
import { Clock, CheckCircle2, XCircle, Ban } from "lucide-react";
import type { RequestStatus } from "../types";
import { cn } from "@/lib/utils";

export type BadgeVariant = "pill" | "compact";

export interface RequestStatusBadgeProps {
  status: RequestStatus;
  variant?: BadgeVariant;
  className?: string;
}

const STATUS_CONFIG: Record<
  RequestStatus,
  {
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    pillStyle: string;
    dotColor: string;
    wordColor: string;
  }
> = {
  pending: {
    label: "Pending",
    icon: Clock,
    pillStyle: "bg-warning/10 text-warning border-warning/20",
    dotColor: "var(--warning)",
    wordColor: "text-warning",
  },
  approved: {
    label: "Approved",
    icon: CheckCircle2,
    pillStyle: "bg-success/10 text-success border-success/20",
    dotColor: "var(--success)",
    wordColor: "text-success",
  },
  declined: {
    label: "Declined",
    icon: XCircle,
    pillStyle: "bg-danger/10 text-danger border-danger/20",
    dotColor: "var(--danger)",
    wordColor: "text-danger",
  },
  cancelled: {
    label: "Cancelled",
    icon: Ban,
    pillStyle: "bg-muted text-neutral-status border-border",
    dotColor: "var(--neutral-status)",
    wordColor: "text-neutral-status",
  },
};

export function RequestStatusBadge({
  status,
  variant = "pill",
  className = "",
}: RequestStatusBadgeProps) {
  const config = STATUS_CONFIG[status] ?? STATUS_CONFIG.pending;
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

export default RequestStatusBadge;

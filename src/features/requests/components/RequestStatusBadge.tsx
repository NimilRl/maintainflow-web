/**
 * @file RequestStatusBadge.tsx
 * @description Accessible status badge for Work Requests per design.md §3.
 * Always renders icon + label + color token (never color alone) for WCAG AA compliance.
 */
import React from "react";
import { Clock, CheckCircle2, XCircle, Ban } from "lucide-react";
import type { RequestStatus } from "../types";
import { cn } from "@/lib/utils";

export interface RequestStatusBadgeProps {
  status: RequestStatus;
  className?: string;
}

const STATUS_CONFIG: Record<
  RequestStatus,
  { label: string; icon: React.ComponentType<{ className?: string }>; style: string }
> = {
  pending: {
    label: "Pending",
    icon: Clock,
    style: "bg-warning/10 text-warning border-warning/20",
  },
  approved: {
    label: "Approved",
    icon: CheckCircle2,
    style: "bg-success/10 text-success border-success/20",
  },
  declined: {
    label: "Declined",
    icon: XCircle,
    style: "bg-danger/10 text-danger border-danger/20",
  },
  cancelled: {
    label: "Cancelled",
    icon: Ban,
    style: "bg-muted text-muted-foreground border-border",
  },
};

export function RequestStatusBadge({
  status,
  className = "",
}: RequestStatusBadgeProps) {
  const config = STATUS_CONFIG[status] || STATUS_CONFIG.pending;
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

export default RequestStatusBadge;

/**
 * @file StatusActions.tsx
 * @description Row of status transition buttons for a WO.
 * Current status is highlighted; illegal transitions are disabled per the state machine.
 * On 409 from the backend, shows the "Allowed:…" message via toast (handled in hook).
 */
"use client";

import React from "react";
import {
  PlayCircle,
  PauseCircle,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { WorkOrderStatus } from "../types";
import { STATUS_TRANSITIONS } from "../types";

interface StatusActionsProps {
  currentStatus: WorkOrderStatus;
  onChangeStatus: (target: WorkOrderStatus) => void;
  isChanging: boolean;
  readOnly?: boolean;
}

const ACTION_BUTTONS: Array<{
  status: WorkOrderStatus;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  /** Active style when this IS the current status */
  activeStyle: string;
}> = [
  {
    status: "in_progress",
    label: "Start",
    icon: PlayCircle,
    activeStyle: "bg-primary text-primary-foreground",
  },
  {
    status: "on_hold",
    label: "Hold",
    icon: PauseCircle,
    activeStyle: "bg-warning text-white",
  },
  {
    status: "complete",
    label: "Complete",
    icon: CheckCircle2,
    activeStyle: "bg-success text-white",
  },
  {
    status: "cancelled",
    label: "Cancel",
    icon: XCircle,
    activeStyle: "bg-muted text-muted-foreground",
  },
];

export function StatusActions({
  currentStatus,
  onChangeStatus,
  isChanging,
  readOnly = false,
}: StatusActionsProps) {
  const allowedTargets = STATUS_TRANSITIONS[currentStatus] ?? [];
  const isTerminal = allowedTargets.length === 0;

  return (
    <div className="flex flex-wrap gap-2">
      {ACTION_BUTTONS.map(({ status, label, icon: Icon, activeStyle }) => {
        const isCurrent = currentStatus === status;
        const isAllowed = allowedTargets.includes(status);
        const isDisabled = readOnly || isChanging || isCurrent || !isAllowed;

        return (
          <Button
            key={status}
            variant={isCurrent ? "default" : "outline"}
            size="sm"
            disabled={isDisabled}
            onClick={() => onChangeStatus(status)}
            className={cn(
              "gap-1.5",
              isCurrent && activeStyle,
              !isCurrent && !isAllowed && "opacity-40"
            )}
          >
            <Icon className="h-4 w-4" aria-hidden="true" />
            {label}
          </Button>
        );
      })}
      {isTerminal && (
        <span className="text-xs text-muted-foreground self-center ml-2">
          Terminal — no further transitions
        </span>
      )}
    </div>
  );
}

export default StatusActions;

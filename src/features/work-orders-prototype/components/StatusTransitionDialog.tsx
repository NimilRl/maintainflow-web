/**
 * @file StatusTransitionDialog.tsx
 * @description Dialog modal enforcing required reasons and input for workflow transitions:
 * - Putting on Hold (preset reasons + custom explanation)
 * - Cancelling (mandatory reason)
 * - Reopening (mandatory reason)
 * - Rejecting (mandatory reason)
 */
"use client";

import React, { useState } from "react";
import { AlertCircle, Pause, XCircle, RotateCcw, AlertOctagon } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { PrototypeWorkOrder, PrototypeWorkOrderStatus } from "../types";
import { usePrototypeStore } from "../store/prototypeStore";

export interface StatusTransitionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  workOrder: PrototypeWorkOrder | null;
  targetStatus: PrototypeWorkOrderStatus | null;
  onSuccess?: () => void;
}

const HOLD_REASON_PRESETS = [
  "Awaiting replacement parts from supplier",
  "Production line running active critical run",
  "Specialist external contractor required",
  "End of shift turnover to incoming crew",
  "Pending facility management clearance",
  "Other reason (specify below)",
];

export function StatusTransitionDialog({
  open,
  onOpenChange,
  workOrder,
  targetStatus,
  onSuccess,
}: StatusTransitionDialogProps) {
  const { transitionStatus } = usePrototypeStore();
  const [selectedPreset, setSelectedPreset] = useState<string>(HOLD_REASON_PRESETS[0]);
  const [customReason, setCustomReason] = useState<string>("");
  const [error, setError] = useState<string>("");

  if (!workOrder || !targetStatus) return null;

  const isHold = targetStatus === "on_hold";
  const isCancel = targetStatus === "cancelled";
  const isReopen = targetStatus === "reopened";
  const isReject = targetStatus === "rejected";

  const getTitle = () => {
    if (isHold) return "Put Work Order on Hold";
    if (isCancel) return "Cancel Work Order";
    if (isReopen) return "Reopen Work Order";
    if (isReject) return "Reject Work Order";
    return `Transition to ${targetStatus}`;
  };

  const getIcon = () => {
    if (isHold) return <Pause className="w-5 h-5 text-warning" />;
    if (isCancel) return <XCircle className="w-5 h-5 text-neutral-status" />;
    if (isReopen) return <RotateCcw className="w-5 h-5 text-amber-600" />;
    if (isReject) return <AlertOctagon className="w-5 h-5 text-danger" />;
    return <AlertCircle className="w-5 h-5 text-primary" />;
  };

  const handleConfirm = () => {
    let finalReason = customReason.trim();

    if (isHold) {
      if (selectedPreset !== "Other reason (specify below)") {
        finalReason = finalReason ? `${selectedPreset} - ${finalReason}` : selectedPreset;
      } else if (!finalReason) {
        setError("Please enter the specific reason for placing on hold.");
        return;
      }
    } else {
      if (!finalReason) {
        setError("A detailed reason is mandatory for this workflow action.");
        return;
      }
    }

    setError("");
    transitionStatus(workOrder.id, targetStatus, {
      reason: finalReason,
      performedBy: "Current User",
    });

    onOpenChange(false);
    setCustomReason("");
    onSuccess?.();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md bg-card border-border">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {getIcon()}
            {getTitle()}
          </DialogTitle>
          <DialogDescription>
            Provide the required justification for auditing and technician records.
          </DialogDescription>
        </DialogHeader>

        <div className="py-3 space-y-3">
          <div className="text-xs bg-muted/50 p-2.5 rounded border border-border">
            <span className="font-mono font-semibold">{workOrder.woNumber}:</span>{" "}
            <span className="font-medium text-foreground">{workOrder.title}</span>
          </div>

          {isHold && (
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">Hold Reason Category</label>
              <Select
                value={selectedPreset}
                onValueChange={(val) => {
                  if (val) setSelectedPreset(val);
                }}
              >
                <SelectTrigger className="h-9 text-xs bg-card border-border">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {HOLD_REASON_PRESETS.map((p) => (
                    <SelectItem key={p} value={p}>
                      {p}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground">
              {isHold ? "Additional Notes (Optional)" : "Mandatory Reason / Justification"}
            </label>
            <Textarea
              value={customReason}
              onChange={(e) => {
                setCustomReason(e.target.value);
                if (error) setError("");
              }}
              placeholder={
                isCancel
                  ? "Explain why this work order is being cancelled (e.g. duplicate, false alarm, operator resolved)..."
                  : isReopen
                  ? "Explain why this work order is being reopened (e.g. problem resurfaced within 48h, defective part)..."
                  : isReject
                  ? "Detail why the completion was rejected and what rework is required..."
                  : "Add specific details or instructions..."
              }
              rows={3}
              className="text-xs bg-card border-border"
            />
            {error && <p className="text-xs text-danger font-medium">{error}</p>}
          </div>
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Back
          </Button>
          <Button
            onClick={handleConfirm}
            className={
              isReject
                ? "bg-danger text-destructive-foreground hover:bg-danger/90"
                : isCancel
                ? "bg-muted-foreground text-card-foreground hover:bg-muted-foreground/80"
                : "bg-primary text-primary-foreground"
            }
          >
            Confirm Transition
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/**
 * @file SupervisorReviewDialog.tsx
 * @description Dialog modal for maintenance supervisors to review completed work orders:
 * Approve & Close, Reject with mandatory rework reason, or Request Additional Info.
 */
"use client";

import React, { useState } from "react";
import { CheckCircle2, AlertOctagon, HelpCircle, ShieldCheck } from "lucide-react";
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
import { Input } from "@/components/ui/input";
import type { PrototypeWorkOrder } from "../types";
import { usePrototypeStore } from "../store/prototypeStore";

export interface SupervisorReviewDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  workOrder: PrototypeWorkOrder | null;
  initialAction?: "approve" | "reject" | "request_info";
  onSuccess?: () => void;
}

export function SupervisorReviewDialog({
  open,
  onOpenChange,
  workOrder,
  initialAction = "approve",
  onSuccess,
}: SupervisorReviewDialogProps) {
  const { submitSupervisorReview } = usePrototypeStore();
  const [action, setAction] = useState<"approve" | "reject" | "request_info">(initialAction);
  const [comments, setComments] = useState("");
  const [supervisorName, setSupervisorName] = useState("Tom Bell (Superintendent)");
  const [error, setError] = useState("");

  if (!workOrder) return null;

  const handleSubmit = () => {
    if (action === "reject" && !comments.trim()) {
      setError("Please explain the reason for rejection and required rework.");
      return;
    }

    submitSupervisorReview(workOrder.id, {
      action,
      comments: comments.trim() || undefined,
      reason: action === "reject" ? comments.trim() : undefined,
      reviewerName: supervisorName.trim() || "Maintenance Supervisor",
    });

    onOpenChange(false);
    onSuccess?.();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md bg-card border-border">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-primary" />
            Supervisor Sign-off & Quality Review
          </DialogTitle>
          <DialogDescription>
            Review the completed work performed by technicians and sign off or reject.
          </DialogDescription>
        </DialogHeader>

        <div className="py-2 space-y-3">
          {/* Work Summary Snapshot */}
          <div className="text-xs bg-muted/60 p-2.5 rounded border border-border space-y-1">
            <div className="font-mono font-semibold">{workOrder.woNumber}: {workOrder.title}</div>
            {workOrder.completion && (
              <div className="text-muted-foreground mt-1 text-[11px]">
                <strong className="text-foreground">Performed:</strong> {workOrder.completion.workPerformed}
              </div>
            )}
          </div>

          {/* Action Selector */}
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => {
                setAction("approve");
                if (error) setError("");
              }}
              className={`p-2 rounded-md border text-center transition-all cursor-pointer ${
                action === "approve"
                  ? "border-success bg-success/15 text-success font-semibold"
                  : "border-border hover:bg-muted/50 text-muted-foreground"
              }`}
            >
              <CheckCircle2 className="w-4 h-4 mx-auto mb-1 text-success" />
              <div className="text-xs">Approve & Close</div>
            </button>

            <button
              type="button"
              onClick={() => {
                setAction("reject");
                if (error) setError("");
              }}
              className={`p-2 rounded-md border text-center transition-all cursor-pointer ${
                action === "reject"
                  ? "border-danger bg-danger/15 text-danger font-semibold"
                  : "border-border hover:bg-muted/50 text-muted-foreground"
              }`}
            >
              <AlertOctagon className="w-4 h-4 mx-auto mb-1 text-danger" />
              <div className="text-xs">Reject & Rework</div>
            </button>

            <button
              type="button"
              onClick={() => {
                setAction("request_info");
                if (error) setError("");
              }}
              className={`p-2 rounded-md border text-center transition-all cursor-pointer ${
                action === "request_info"
                  ? "border-info bg-info/15 text-info font-semibold"
                  : "border-border hover:bg-muted/50 text-muted-foreground"
              }`}
            >
              <HelpCircle className="w-4 h-4 mx-auto mb-1 text-info" />
              <div className="text-xs">Request Info</div>
            </button>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-foreground">
              Reviewer Name / Title
            </label>
            <Input
              value={supervisorName}
              onChange={(e) => setSupervisorName(e.target.value)}
              className="h-8 text-xs bg-card border-border"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-foreground">
              {action === "reject" ? "Mandatory Rejection Reason" : "Approval Comments / Audit Notes"}
            </label>
            <Textarea
              value={comments}
              onChange={(e) => {
                setComments(e.target.value);
                if (error) setError("");
              }}
              placeholder={
                action === "reject"
                  ? "Explain what failed quality inspection or requires rework..."
                  : "Quality verified, signed off for return to production service."
              }
              rows={3}
              className="text-xs bg-card border-border"
            />
            {error && <p className="text-xs text-danger font-medium">{error}</p>}
          </div>
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            className={
              action === "reject"
                ? "bg-danger text-destructive-foreground hover:bg-danger/90"
                : action === "request_info"
                ? "bg-info text-info-foreground hover:bg-info/90"
                : "bg-success text-success-foreground hover:bg-success/90"
            }
          >
            {action === "approve"
              ? "Approve & Close"
              : action === "reject"
              ? "Reject Work Order"
              : "Submit Inquiry"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}


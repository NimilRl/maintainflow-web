/**
 * @file TechnicianCompletionDialog.tsx
 * @description Dialog modal for technicians to complete a work order:
 * Work performed, problem resolved toggle, actual labor hours, actual downtime,
 * parts consumed, and resolution notes before submission for supervisor review.
 */
"use client";

import React, { useState } from "react";
import { CheckCircle2, AlertCircle } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import type { PrototypeWorkOrder } from "../types";
import { usePrototypeStore } from "../store/prototypeStore";

export interface TechnicianCompletionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  workOrder: PrototypeWorkOrder | null;
  onSuccess?: () => void;
}

export function TechnicianCompletionDialog({
  open,
  onOpenChange,
  workOrder,
  onSuccess,
}: TechnicianCompletionDialogProps) {
  const { transitionStatus } = usePrototypeStore();

  const [workPerformed, setWorkPerformed] = useState("");
  const [problemResolved, setProblemResolved] = useState(true);
  const [resolutionNotes, setResolutionNotes] = useState("");
  const [actualLaborHours, setActualLaborHours] = useState("2.5");
  const [actualDowntimeHours, setActualDowntimeHours] = useState("1.5");
  const [partsConsumedNotes, setPartsConsumedNotes] = useState("");
  const [error, setError] = useState("");

  if (!workOrder) return null;

  const handleSubmit = () => {
    if (!workPerformed.trim()) {
      setError("Please describe the specific work performed.");
      return;
    }

    const laborHrs = parseFloat(actualLaborHours) || 0;
    const dtHrs = parseFloat(actualDowntimeHours) || 0;

    transitionStatus(workOrder.id, "completed_pending_review", {
      reason: "Technician finished work and submitted for supervisor review",
      performedBy: "Marcus Vance",
      completionData: {
        workPerformed: workPerformed.trim(),
        problemResolved,
        resolutionNotes: resolutionNotes.trim() || "Work executed according to technical specifications.",
        actualLaborHours: laborHrs,
        actualDowntimeHours: dtHrs,
        partsConsumedNotes: partsConsumedNotes.trim() || undefined,
        completionPhotosCount: 2,
        completedAt: new Date().toISOString(),
        completedBy: "Marcus Vance (Technician)",
      },
    });

    onOpenChange(false);
    onSuccess?.();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg bg-card border-border">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-teal-600 dark:text-teal-400" />
            Complete Work Order & Submit for Review
          </DialogTitle>
          <DialogDescription>
            Record work performed, verify resolution, and log actual hours before supervisor sign-off.
          </DialogDescription>
        </DialogHeader>

        <div className="py-2 space-y-3.5 max-h-[70vh] overflow-y-auto pr-1">
          <div className="text-xs bg-muted/60 p-2.5 rounded border border-border">
            <span className="font-mono font-semibold">{workOrder.woNumber}:</span>{" "}
            <span className="font-medium">{workOrder.title}</span>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground">
              Work Performed <span className="text-danger">*</span>
            </label>
            <Textarea
              value={workPerformed}
              onChange={(e) => {
                setWorkPerformed(e.target.value);
                if (error) setError("");
              }}
              placeholder="Detail mechanical/electrical actions taken, parts replaced, inspections, and clean-up..."
              rows={3}
              className="text-xs bg-card border-border"
            />
            {error && <p className="text-xs text-danger font-medium">{error}</p>}
          </div>

          <div className="flex items-center justify-between p-2.5 rounded border border-border bg-muted/30">
            <div>
              <div className="text-xs font-semibold text-foreground">Problem Fully Resolved?</div>
              <div className="text-[11px] text-muted-foreground">
                Confirm equipment is safe and returned to production standard
              </div>
            </div>
            <Switch
              checked={problemResolved}
              onCheckedChange={setProblemResolved}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">Actual Labor Hours</label>
              <Input
                type="number"
                step="0.25"
                min="0"
                value={actualLaborHours}
                onChange={(e) => setActualLaborHours(e.target.value)}
                className="h-8 text-xs bg-card border-border"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">Actual Equipment Downtime (hrs)</label>
              <Input
                type="number"
                step="0.25"
                min="0"
                value={actualDowntimeHours}
                onChange={(e) => setActualDowntimeHours(e.target.value)}
                className="h-8 text-xs bg-card border-border"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-foreground">Parts & Consumables Notes</label>
            <Input
              value={partsConsumedNotes}
              onChange={(e) => setPartsConsumedNotes(e.target.value)}
              placeholder="e.g. 2x SKF 6208 bearings, 1x Viton seal, 1L synthetic oil"
              className="h-8 text-xs bg-card border-border"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-foreground">Resolution & Handover Notes</label>
            <Textarea
              value={resolutionNotes}
              onChange={(e) => setResolutionNotes(e.target.value)}
              placeholder="Any follow-up recommendations, lubrication intervals, or observations..."
              rows={2}
              className="text-xs bg-card border-border"
            />
          </div>
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} className="bg-primary text-primary-foreground">
            Submit Completion
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}


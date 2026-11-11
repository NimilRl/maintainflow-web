/**
 * @file CompletionApprovalSection.tsx
 * @description Section L: End-of-job quality gate:
 * displays technician completion report and gives supervisors full control to approve,
 * reject, request info, or reopen the work order.
 */
"use client";

import React, { useState } from "react";
import { format, parseISO } from "date-fns";
import {
  ShieldCheck,
  CheckCircle2,
  AlertOctagon,
  HelpCircle,
  RotateCcw,
  FileCheck,
  Camera,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { PrototypeWorkOrder } from "../../types";
import { TechnicianCompletionDialog } from "../TechnicianCompletionDialog";
import { SupervisorReviewDialog } from "../SupervisorReviewDialog";
import { StatusTransitionDialog } from "../StatusTransitionDialog";

export interface CompletionApprovalSectionProps {
  workOrder: PrototypeWorkOrder;
}

export function CompletionApprovalSection({ workOrder }: CompletionApprovalSectionProps) {
  const [completeOpen, setCompleteOpen] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [reviewAction, setReviewAction] = useState<"approve" | "reject" | "request_info">("approve");
  const [reopenOpen, setReopenOpen] = useState(false);

  const comp = workOrder.completion;
  const rev = workOrder.supervisorReview;
  const isClosed = workOrder.status === "closed";
  const isPendingReview = workOrder.status === "completed_pending_review";
  const isInProgress = workOrder.status === "in_progress";

  return (
    <Card className="border border-border bg-card">
      <CardHeader className="p-4 pb-2 border-b border-border/60">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-semibold flex items-center gap-2 text-foreground">
            <ShieldCheck className="w-4 h-4 text-primary" />
            <span>Section L: Technician Handover & Supervisor Quality Review</span>
          </CardTitle>

          {isClosed ? (
            <Badge variant="outline" className="text-xs bg-success/15 text-success border-success/30 font-semibold gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Approved & Closed
            </Badge>
          ) : isPendingReview ? (
            <Badge variant="outline" className="text-xs bg-teal-500/15 text-teal-700 dark:text-teal-300 border-teal-500/30 font-semibold gap-1">
              <FileCheck className="w-3.5 h-3.5" />
              Pending Quality Sign-off
            </Badge>
          ) : null}
        </div>
      </CardHeader>

      <CardContent className="p-4 space-y-4 text-xs">
        {/* Technician Completion Report */}
        {comp ? (
          <div className="p-3.5 rounded-lg border border-border bg-muted/30 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                <span className="font-semibold text-foreground text-sm">
                  Technician Completion Report
                </span>
              </div>
              <span className="text-[11px] font-mono text-muted-foreground">
                Submitted {comp.completedAt ? format(parseISO(comp.completedAt), "MMM dd, HH:mm") : "Today"} by {comp.completedBy}
              </span>
            </div>

            <div className="space-y-1">
              <span className="text-muted-foreground block text-[11px]">Work Performed:</span>
              <p className="text-foreground leading-relaxed bg-card p-2.5 rounded border border-border">
                {comp.workPerformed}
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="p-2 rounded bg-card border border-border">
                <span className="text-muted-foreground block text-[10px] uppercase">Problem Resolved</span>
                <strong className={comp.problemResolved ? "text-success" : "text-danger"}>
                  {comp.problemResolved ? "✓ Yes, Verified" : "✗ Incomplete"}
                </strong>
              </div>

              <div className="p-2 rounded bg-card border border-border">
                <span className="text-muted-foreground block text-[10px] uppercase">Actual Labor Time</span>
                <span className="font-mono font-bold text-foreground">
                  {comp.actualLaborHours} hrs
                </span>
              </div>

              <div className="p-2 rounded bg-card border border-border">
                <span className="text-muted-foreground block text-[10px] uppercase">Machine Outage</span>
                <span className="font-mono font-bold text-foreground">
                  {comp.actualDowntimeHours} hrs
                </span>
              </div>

              <div className="p-2 rounded bg-card border border-border">
                <span className="text-muted-foreground block text-[10px] uppercase">Photo Verification</span>
                <span className="font-medium text-foreground flex items-center gap-1">
                  <Camera className="w-3.5 h-3.5 text-primary" />
                  {comp.completionPhotosCount} attached
                </span>
              </div>
            </div>

            {comp.resolutionNotes && (
              <div className="text-[11px] text-muted-foreground">
                <strong className="text-foreground">Handover Notes:</strong> {comp.resolutionNotes}
              </div>
            )}
          </div>
        ) : isInProgress ? (
          <div className="p-4 rounded-lg border border-dashed border-teal-500/40 bg-teal-500/5 flex items-center justify-between">
            <div>
              <div className="font-semibold text-foreground">Ready to wrap up maintenance?</div>
              <div className="text-[11px] text-muted-foreground">
                Document actions taken and actual hours for supervisor review.
              </div>
            </div>
            <Button
              onClick={() => setCompleteOpen(true)}
              className="bg-teal-600 dark:bg-teal-500 text-white hover:bg-teal-700 h-8 text-xs font-semibold cursor-pointer"
            >
              Complete Work Order
            </Button>
          </div>
        ) : (
          <div className="p-4 text-center text-muted-foreground italic border border-dashed rounded-lg">
            Work order is currently in &apos;{workOrder.status}&apos; state. Complete work to generate the technician handover report.
          </div>
        )}

        {/* Supervisor Quality Review Record & Actions */}
        {rev && rev.reviewStatus !== "pending" ? (
          <div className="p-3.5 rounded-lg border border-border bg-card space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-foreground flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-primary" />
                Supervisor Quality Determination
              </span>
              <Badge
                variant="outline"
                className={
                  rev.reviewStatus === "approved"
                    ? "bg-success/15 text-success border-success/30 font-semibold"
                    : "bg-danger/15 text-danger border-danger/30 font-semibold"
                }
              >
                {rev.reviewStatus.toUpperCase()}
              </Badge>
            </div>

            <div className="text-xs text-foreground bg-muted/30 p-2.5 rounded border border-border">
              {rev.approvalComments || rev.rejectionReason || rev.reopenReason || "Sign-off recorded."}
            </div>

            <div className="text-[11px] text-muted-foreground font-mono">
              Reviewed by: <strong className="text-foreground">{rev.reviewedBy}</strong> on{" "}
              {rev.reviewedAt ? format(parseISO(rev.reviewedAt), "MMM dd, yyyy HH:mm") : "Recently"}
            </div>
          </div>
        ) : isPendingReview ? (
          <div className="p-3.5 rounded-lg border border-primary/30 bg-primary/5 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-foreground flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-primary" />
                Supervisor Review Actions
              </span>
              <span className="text-[11px] text-muted-foreground">Action required to close</span>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button
                onClick={() => {
                  setReviewAction("approve");
                  setReviewOpen(true);
                }}
                className="bg-success text-success-foreground hover:bg-success/90 h-8 text-xs font-semibold cursor-pointer"
              >
                <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
                Approve & Close
              </Button>

              <Button
                variant="outline"
                onClick={() => {
                  setReviewAction("reject");
                  setReviewOpen(true);
                }}
                className="border-danger/40 text-danger hover:bg-danger/10 h-8 text-xs font-semibold cursor-pointer"
              >
                <AlertOctagon className="w-3.5 h-3.5 mr-1" />
                Reject & Request Rework...
              </Button>

              <Button
                variant="outline"
                onClick={() => {
                  setReviewAction("request_info");
                  setReviewOpen(true);
                }}
                className="h-8 text-xs border-border bg-card hover:bg-muted cursor-pointer"
              >
                <HelpCircle className="w-3.5 h-3.5 mr-1" />
                Request Info...
              </Button>
            </div>
          </div>
        ) : isClosed ? (
          <div className="flex items-center justify-between p-3 rounded-lg border border-border bg-muted/20">
            <span className="text-muted-foreground">
              Work order is archived and closed. Need to reopen for follow-up?
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setReopenOpen(true)}
              className="h-8 text-xs border-amber-600/40 text-amber-600 dark:text-amber-400 hover:bg-amber-600/10 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5 mr-1" />
              Reopen Work Order...
            </Button>
          </div>
        ) : null}

        {/* Dialogs */}
        <TechnicianCompletionDialog
          open={completeOpen}
          onOpenChange={setCompleteOpen}
          workOrder={workOrder}
        />

        <SupervisorReviewDialog
          open={reviewOpen}
          onOpenChange={setReviewOpen}
          workOrder={workOrder}
          initialAction={reviewAction}
        />

        <StatusTransitionDialog
          open={reopenOpen}
          onOpenChange={setReopenOpen}
          workOrder={workOrder}
          targetStatus="reopened"
        />
      </CardContent>
    </Card>
  );
}


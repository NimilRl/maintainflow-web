/**
 * @file WorkOrderDetailHeader.tsx
 * @description Detail top header with key identifiers, metadata chips, and context-sensitive workflow actions:
 * Start, Hold, Resume, Complete, Reopen, Supervisor Review, Edit, and Delete.
 */
"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Pencil,
  Trash2,
  Play,
  Pause,
  CheckCircle2,
  RotateCcw,
  XCircle,
  Copy,
  Printer,
  ShieldCheck,
  Building,
  MapPin,
  Clock,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import type { PrototypeWorkOrder, PrototypeWorkOrderStatus } from "../../types";
import { WorkOrderStatusBadge } from "../WorkOrderStatusBadge";
import { WorkOrderPriorityBadge } from "../WorkOrderPriorityBadge";
import { WorkOrderDeleteDialog } from "../WorkOrderDeleteDialog";
import { WorkOrderDuplicateDialog } from "../WorkOrderDuplicateDialog";
import { StatusTransitionDialog } from "../StatusTransitionDialog";
import { TechnicianCompletionDialog } from "../TechnicianCompletionDialog";
import { SupervisorReviewDialog } from "../SupervisorReviewDialog";
import { usePrototypeStore } from "../../store/prototypeStore";

export interface WorkOrderDetailHeaderProps {
  workOrder: PrototypeWorkOrder;
}

export function WorkOrderDetailHeader({ workOrder }: WorkOrderDetailHeaderProps) {
  const router = useRouter();
  const { transitionStatus } = usePrototypeStore();

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [duplicateOpen, setDuplicateOpen] = useState(false);
  const [transitionStatusTarget, setTransitionStatusTarget] =
    useState<PrototypeWorkOrderStatus | null>(null);
  const [completionOpen, setCompletionOpen] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);

  const status = workOrder.status;

  return (
    <div className="space-y-3 pb-2 border-b border-border">
      {/* Back button & Breadcrumbs */}
      <div className="flex items-center justify-between">
        <Link
          href="/prototype/work-orders"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Work Orders Preview
        </Link>

        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => window.print()}
            className="h-7 text-xs text-muted-foreground hover:text-foreground hidden sm:flex cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5 mr-1" />
            Print WO
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => setDuplicateOpen(true)}
            className="h-7 text-xs border-border bg-card hover:bg-muted cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5 mr-1" />
            Duplicate
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => router.push(`/prototype/work-orders/${workOrder.id}/edit`)}
            className="h-7 text-xs border-border bg-card hover:bg-muted cursor-pointer"
          >
            <Pencil className="w-3.5 h-3.5 mr-1" />
            Edit
          </Button>

          <Button
            variant="ghost"
            size="sm"
            onClick={() => setDeleteOpen(true)}
            className="h-7 text-xs text-danger hover:bg-danger/10 hover:text-danger cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5 mr-1" />
            Delete
          </Button>
        </div>
      </div>

      {/* Main Title & Action Row */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-sm font-bold bg-muted px-2 py-0.5 rounded border border-border text-foreground">
              {workOrder.woNumber}
            </span>
            <WorkOrderStatusBadge status={workOrder.status} />
            <WorkOrderPriorityBadge priority={workOrder.priority} />
            <span className="text-xs uppercase tracking-wider font-semibold text-muted-foreground bg-muted px-2 py-0.5 rounded">
              {workOrder.workType}
            </span>
          </div>

          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
            {workOrder.title}
          </h1>

          {/* Quick Context Bar */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted-foreground pt-0.5">
            <span className="flex items-center gap-1 font-medium text-foreground">
              <Building className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
              {workOrder.assetName}
            </span>
            <span>•</span>
            <span className="flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
              {workOrder.location} ({workOrder.productionLine})
            </span>
            <span>•</span>
            <span className="flex items-center gap-1 font-mono">
              <Clock className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
              Due: {workOrder.dueDate.slice(0, 10)}
            </span>
          </div>
        </div>

        {/* Workflow Action Buttons (Status-aware) */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {/* OPEN / ASSIGNED / REOPENED: Start Action */}
          {(status === "open" || status === "assigned" || status === "reopened") && (
            <Button
              onClick={() =>
                transitionStatus(workOrder.id, "in_progress", {
                  reason: "Work commenced by technician",
                  performedBy: "Marcus Vance",
                })
              }
              className="bg-progress text-progress-foreground hover:bg-progress/90 h-9 text-xs font-semibold cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 mr-1.5 fill-current" />
              Start Work
            </Button>
          )}

          {/* IN PROGRESS: Put on Hold or Complete */}
          {status === "in_progress" && (
            <>
              <Button
                variant="outline"
                onClick={() => setTransitionStatusTarget("on_hold")}
                className="h-9 text-xs border-warning/50 text-warning hover:bg-warning/10 cursor-pointer"
              >
                <Pause className="w-3.5 h-3.5 mr-1.5" />
                Hold Work...
              </Button>

              <Button
                onClick={() => setCompletionOpen(true)}
                className="bg-teal-600 dark:bg-teal-500 text-white hover:bg-teal-700 h-9 text-xs font-semibold cursor-pointer shadow-xs"
              >
                <CheckCircle2 className="w-3.5 h-3.5 mr-1.5" />
                Complete Work
              </Button>
            </>
          )}

          {/* ON HOLD: Resume Work */}
          {status === "on_hold" && (
            <Button
              onClick={() =>
                transitionStatus(workOrder.id, "in_progress", {
                  reason: "Resumed work after hold condition cleared",
                  performedBy: "Marcus Vance",
                })
              }
              className="bg-progress text-progress-foreground hover:bg-progress/90 h-9 text-xs font-semibold cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 mr-1.5 fill-current" />
              Resume Work
            </Button>
          )}

          {/* COMPLETED PENDING REVIEW: Supervisor Review button */}
          {status === "completed_pending_review" && (
            <Button
              onClick={() => setReviewOpen(true)}
              className="bg-success text-success-foreground hover:bg-success/90 h-9 text-xs font-semibold cursor-pointer shadow-xs"
            >
              <ShieldCheck className="w-4 h-4 mr-1.5" />
              Supervisor Review
            </Button>
          )}

          {/* CLOSED: Reopen */}
          {status === "closed" && (
            <Button
              variant="outline"
              onClick={() => setTransitionStatusTarget("reopened")}
              className="h-9 text-xs border-amber-600/40 text-amber-600 dark:text-amber-400 hover:bg-amber-600/10 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5 mr-1.5" />
              Reopen Work Order...
            </Button>
          )}

          {/* REJECTED: Reopen */}
          {status === "rejected" && (
            <Button
              variant="outline"
              onClick={() => setTransitionStatusTarget("reopened")}
              className="h-9 text-xs border-danger/40 text-danger hover:bg-danger/10 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5 mr-1.5" />
              Reopen for Rework...
            </Button>
          )}

          {/* CANCEL: available for non-closed, non-cancelled */}
          {status !== "closed" && status !== "cancelled" && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setTransitionStatusTarget("cancelled")}
              className="h-9 text-xs text-muted-foreground hover:text-foreground cursor-pointer"
            >
              <XCircle className="w-3.5 h-3.5 mr-1" />
              Cancel WO...
            </Button>
          )}
        </div>
      </div>

      {/* Technicians Tag List */}
      <div className="flex items-center gap-2 pt-1 text-xs">
        <span className="text-muted-foreground font-medium">Assigned Technicians:</span>
        {workOrder.assignedTechnicians.length === 0 ? (
          <span className="italic text-muted-foreground">None assigned</span>
        ) : (
          <div className="flex flex-wrap items-center gap-1.5">
            {workOrder.assignedTechnicians.map((tech) => (
              <span
                key={tech.id}
                className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-muted border border-border text-foreground font-medium"
              >
                <Avatar className="w-4 h-4 text-[9px] bg-primary/20 text-primary">
                  <AvatarFallback>{tech.name[0]}</AvatarFallback>
                </Avatar>
                <span>{tech.name}</span>
                <span className="text-[10px] text-muted-foreground">({tech.skills[0]})</span>
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Action Dialogs */}
      <WorkOrderDeleteDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        workOrder={workOrder}
        onSuccess={() => router.push("/prototype/work-orders")}
      />

      <WorkOrderDuplicateDialog
        open={duplicateOpen}
        onOpenChange={setDuplicateOpen}
        workOrder={workOrder}
        onSuccess={(clone) => router.push(`/prototype/work-orders/${clone.id}`)}
      />

      <StatusTransitionDialog
        open={Boolean(transitionStatusTarget)}
        onOpenChange={(open) => !open && setTransitionStatusTarget(null)}
        workOrder={workOrder}
        targetStatus={transitionStatusTarget}
      />

      <TechnicianCompletionDialog
        open={completionOpen}
        onOpenChange={setCompletionOpen}
        workOrder={workOrder}
      />

      <SupervisorReviewDialog
        open={reviewOpen}
        onOpenChange={setReviewOpen}
        workOrder={workOrder}
      />
    </div>
  );
}

/**
 * @file WorkOrderEditDialog.tsx
 * @description Modal dialog for editing an existing Work Order.
 * Pre-populates WorkOrderForm with current values and submits via PATCH /api/v1/work-orders/{id}.
 * Strictly typed, zero 'any'.
 */
"use client";

import React, { useMemo } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { WorkOrderForm } from "./WorkOrderForm";
import { useWorkOrderUpdate } from "../hooks/useWorkOrderUpdate";
import type { WorkOrderSummary, WorkOrderDetail, CreateWorkOrderInput } from "../types";

export interface WorkOrderEditDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  workOrder: WorkOrderSummary | WorkOrderDetail | null;
}

export function WorkOrderEditDialog({
  open,
  onOpenChange,
  workOrder,
}: WorkOrderEditDialogProps) {
  const { updateWorkOrder, isUpdating } = useWorkOrderUpdate();

  const initialValues = useMemo<Partial<CreateWorkOrderInput> | undefined>(() => {
    if (!workOrder) return undefined;

    const assigneeUserIds: string[] = [];
    if (workOrder.assignees && Array.isArray(workOrder.assignees)) {
      for (const a of workOrder.assignees) {
        if (a.user?.id) assigneeUserIds.push(a.user.id);
        else if (a.userId) assigneeUserIds.push(a.userId);
      }
    }

    const assetIds: string[] = [];
    if (workOrder.assets && Array.isArray(workOrder.assets)) {
      for (const a of workOrder.assets) {
        if (a.asset?.id) assetIds.push(a.asset.id);
        else if (a.assetId) assetIds.push(a.assetId);
      }
    }

    return {
      title: workOrder.title ?? "",
      description: workOrder.description ?? "",
      priority: workOrder.priority ?? "none",
      workType: workOrder.workType ?? "corrective",
      categoryId: workOrder.categoryId ?? workOrder.category?.id ?? undefined,
      locationId: workOrder.locationId ?? workOrder.location?.id ?? undefined,
      dueDate: workOrder.dueDate ?? undefined,
      startDate: workOrder.startDate ?? undefined,
      estimatedHours: workOrder.estimatedHours ?? undefined,
      estimatedMinutes: workOrder.estimatedMinutes ?? undefined,
      assigneeUserIds,
      assetIds,
      recurrence: workOrder.recurrence ?? "none",
      requiresApproval: Boolean(workOrder.requiresApproval),
    };
  }, [workOrder]);

  async function handleSubmit(values: CreateWorkOrderInput) {
    if (!workOrder) return;
    try {
      await updateWorkOrder(workOrder.id, values);
      onOpenChange(false);
    } catch {
      // Error toast is handled by useWorkOrderUpdate hook
    }
  }

  if (!workOrder) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            Edit {workOrder.woNumber ? `${workOrder.woNumber}: ` : ""}
            {workOrder.title}
          </DialogTitle>
          <DialogDescription>
            Update work order details, assignments, schedule, and assets.
          </DialogDescription>
        </DialogHeader>

        <div className="pt-1">
          <WorkOrderForm
            initialValues={initialValues}
            onSubmit={handleSubmit}
            onCancel={() => onOpenChange(false)}
            isSubmitting={isUpdating}
            submitLabel="Save changes"
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default WorkOrderEditDialog;

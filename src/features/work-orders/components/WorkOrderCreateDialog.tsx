/**
 * @file WorkOrderCreateDialog.tsx
 * @description Modal dialog for creating a new Work Order.
 * Wires WorkOrderForm → useWorkOrderCreate hook → close on success.
 * Emerald CTA, accessible, scrollable for long forms.
 */
"use client";

import React from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { WorkOrderForm } from "./WorkOrderForm";
import { useWorkOrderCreate } from "../hooks/useWorkOrderCreate";
import { useSiteStore } from "@/stores/siteStore";
import type { CreateWorkOrderInput } from "../types";

export interface WorkOrderCreateDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function WorkOrderCreateDialog({
  open,
  onOpenChange,
}: WorkOrderCreateDialogProps) {
  const { activeSiteId } = useSiteStore();
  const { createWorkOrder, isCreating } = useWorkOrderCreate();

  async function handleSubmit(values: CreateWorkOrderInput) {
    try {
      await createWorkOrder(values);
      onOpenChange(false);
    } catch {
      // Mutation onError surfaces toast, keep modal open for user adjustments
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>New work order</DialogTitle>
          <DialogDescription>
            Create a new maintenance work order. Required fields are marked with
            an asterisk (*).
          </DialogDescription>
        </DialogHeader>

        <div className="pt-1">
          <WorkOrderForm
            siteId={activeSiteId ?? ""}
            onSubmit={handleSubmit}
            onCancel={() => onOpenChange(false)}
            isSubmitting={isCreating}
            submitLabel="Create work order"
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default WorkOrderCreateDialog;

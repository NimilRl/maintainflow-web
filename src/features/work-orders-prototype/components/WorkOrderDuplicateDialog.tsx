/**
 * @file WorkOrderDuplicateDialog.tsx
 * @description Confirmation modal for duplicating a mock work order.
 */
"use client";

import React from "react";
import { Copy } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import type { PrototypeWorkOrder } from "../types";
import { usePrototypeStore } from "../store/prototypeStore";

export interface WorkOrderDuplicateDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  workOrder: PrototypeWorkOrder | null;
  onSuccess?: (duplicated: PrototypeWorkOrder) => void;
}

export function WorkOrderDuplicateDialog({
  open,
  onOpenChange,
  workOrder,
  onSuccess,
}: WorkOrderDuplicateDialogProps) {
  const { duplicateWorkOrder } = usePrototypeStore();

  if (!workOrder) return null;

  const handleDuplicate = () => {
    const copy = duplicateWorkOrder(workOrder.id);
    onOpenChange(false);
    if (copy) onSuccess?.(copy);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md bg-card border-border">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Copy className="w-5 h-5 text-primary" />
            Duplicate Work Order
          </DialogTitle>
          <DialogDescription>
            Create an identical new draft work order with fresh WO numbering, retaining all equipment, safety, and parts specs.
          </DialogDescription>
        </DialogHeader>

        <div className="py-2 px-3 rounded-lg bg-muted/50 border border-border text-xs space-y-1">
          <div className="font-mono font-semibold text-foreground">{workOrder.woNumber}</div>
          <div className="text-foreground font-medium">{workOrder.title}</div>
          <div className="text-muted-foreground">{workOrder.assetName} • {workOrder.location}</div>
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleDuplicate} className="bg-primary text-primary-foreground">
            Duplicate
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}


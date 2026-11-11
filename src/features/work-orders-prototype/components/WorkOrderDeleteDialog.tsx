/**
 * @file WorkOrderDeleteDialog.tsx
 * @description Confirmation modal for deleting a mock work order with explicit confirmation.
 */
"use client";

import React from "react";
import { Trash2, AlertTriangle } from "lucide-react";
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

export interface WorkOrderDeleteDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  workOrder: PrototypeWorkOrder | null;
  onSuccess?: () => void;
}

export function WorkOrderDeleteDialog({
  open,
  onOpenChange,
  workOrder,
  onSuccess,
}: WorkOrderDeleteDialogProps) {
  const { deleteWorkOrder } = usePrototypeStore();

  if (!workOrder) return null;

  const handleDelete = () => {
    deleteWorkOrder(workOrder.id);
    onOpenChange(false);
    onSuccess?.();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md bg-card border-border">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-danger/15 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5 text-danger" />
            </div>
            <div>
              <DialogTitle className="text-base font-semibold text-foreground">
                Delete Work Order?
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                This action will remove the record from local prototype state.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="py-3 px-3.5 my-2 rounded-lg bg-muted/60 border border-border space-y-1">
          <div className="flex items-center gap-2">
            <span className="font-mono font-bold text-xs text-foreground bg-card px-1.5 py-0.5 rounded border border-border">
              {workOrder.woNumber}
            </span>
            <span className="text-xs text-muted-foreground">{workOrder.assetName}</span>
          </div>
          <p className="text-sm font-medium text-foreground line-clamp-2">
            {workOrder.title}
          </p>
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            variant="destructive"
            onClick={handleDelete}
            className="bg-danger text-destructive-foreground hover:bg-danger/90 cursor-pointer"
          >
            <Trash2 className="w-4 h-4 mr-1.5" />
            Delete Work Order
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}


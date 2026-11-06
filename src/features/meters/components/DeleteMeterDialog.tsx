"use client";

import React from "react";
import { AlertTriangle } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import type { Meter } from "../types";

interface DeleteMeterDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  meter: Meter | null;
  onConfirm: (id: string) => Promise<void>;
  isDeleting: boolean;
}

export function DeleteMeterDialog({
  open,
  onOpenChange,
  meter,
  onConfirm,
  isDeleting,
}: DeleteMeterDialogProps) {
  if (!meter) return null;

  const handleDelete = async () => {
    await onConfirm(meter.id);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-2 text-destructive">
            <div className="h-8 w-8 rounded-lg bg-destructive/10 flex items-center justify-center">
              <AlertTriangle className="h-4 w-4" />
            </div>
            <div>
              <DialogTitle>Delete Meter</DialogTitle>
              <DialogDescription>
                Are you sure you want to remove &quot;{meter.name}&quot;?
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="py-2 text-sm text-muted-foreground text-left">
          <p>
            This action will permanently delete the meter and all associated reading history. Condition-based PM triggers will no longer run for this meter.
          </p>
          {meter.asset && (
            <p className="mt-2 text-xs font-medium text-foreground">
              Equipment unlinked: {meter.asset.name} ({meter.asset.assetTag})
            </p>
          )}
        </div>

        <DialogFooter className="pt-2 flex justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onOpenChange(false)}
            disabled={isDeleting}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            size="sm"
            onClick={handleDelete}
            disabled={isDeleting}
          >
            {isDeleting ? "Deleting…" : "Delete Meter"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

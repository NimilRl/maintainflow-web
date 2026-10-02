/**
 * @file DeletePlanDialog.tsx
 * @description Confirmation dialog for permanently deleting a maintenance plan.
 * Per spec: Work orders already created are kept, but they will no longer be linked to this plan.
 * Follows rules.md: design tokens only, sentence case, accessible dialog.
 */
"use client";

import React from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Loader2, Trash2 } from "lucide-react";
import type { MaintenancePlan } from "../types";

interface DeletePlanDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  plan: MaintenancePlan | null;
  onConfirm: () => Promise<void>;
  isDeleting?: boolean;
}

export function DeletePlanDialog({
  open,
  onOpenChange,
  plan,
  onConfirm,
  isDeleting = false,
}: DeletePlanDialogProps) {
  if (!plan) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-2 text-danger">
            <Trash2 className="size-5" />
            <DialogTitle>Delete maintenance plan</DialogTitle>
          </div>
          <DialogDescription className="pt-2 text-foreground/90 leading-relaxed">
            Are you sure you want to delete <span className="font-semibold">{plan.title}</span>?
            {" "}Work orders already created are kept, but they will no longer be linked to this plan.
          </DialogDescription>
        </DialogHeader>

        <DialogFooter className="gap-2 sm:gap-0 pt-4">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isDeleting}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={onConfirm}
            disabled={isDeleting}
          >
            {isDeleting ? (
              <>
                <Loader2 className="mr-2 size-4 animate-spin" />
                Deleting…
              </>
            ) : (
              "Delete plan"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default DeletePlanDialog;

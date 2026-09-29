/**
 * @file RequestCreateDialog.tsx
 * @description Accessible modal dialog wrapping RequestForm for creating a new Work Request.
 * Per rules.md §2: strictly typed, zero 'any'.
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
import { RequestForm } from "./RequestForm";
import type { CreateWorkRequestInput } from "../types";

export interface RequestCreateDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (values: CreateWorkRequestInput) => Promise<void>;
  isSubmitting?: boolean;
}

export function RequestCreateDialog({
  open,
  onOpenChange,
  onSubmit,
  isSubmitting = false,
}: RequestCreateDialogProps) {
  const handleSubmit = async (values: CreateWorkRequestInput) => {
    try {
      await onSubmit(values);
      onOpenChange(false);
    } catch {
      // Error handled by mutation toast; keep dialog open
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>New Work Request</DialogTitle>
          <DialogDescription>
            Submit a maintenance issue or service request. Administrators will review and approve it.
          </DialogDescription>
        </DialogHeader>

        <div className="pt-1">
          <RequestForm
            onSubmit={handleSubmit}
            onCancel={() => onOpenChange(false)}
            isSubmitting={isSubmitting}
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default RequestCreateDialog;

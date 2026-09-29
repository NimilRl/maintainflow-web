/**
 * @file VendorDialog.tsx
 * @description Modal dialog wrapping VendorForm for creating or editing a vendor.
 * Composes shadcn/Base UI Dialog primitives.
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
import { VendorForm } from "./VendorForm";
import type { Vendor, VendorFormValues } from "../types";

export interface VendorDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  vendor?: Vendor | null;
  onSubmit: (values: VendorFormValues) => Promise<void> | void;
  isSubmitting?: boolean;
}

export function VendorDialog({
  open,
  onOpenChange,
  vendor,
  onSubmit,
  isSubmitting = false,
}: VendorDialogProps) {
  const isEditing = Boolean(vendor);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{isEditing ? "Edit Vendor" : "New Vendor"}</DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Update vendor contact details and phone number."
              : "Add a supplier or contractor to track parts and service history."}
          </DialogDescription>
        </DialogHeader>

        <div className="pt-1">
          <VendorForm
            initialValues={
              vendor
                ? {
                    name: vendor.name,
                    contact: vendor.contact || undefined,
                    email: vendor.email || undefined,
                    phone: vendor.phone || undefined,
                  }
                : undefined
            }
            onSubmit={onSubmit}
            onCancel={() => onOpenChange(false)}
            isSubmitting={isSubmitting}
            submitLabel={isEditing ? "Update Vendor" : "Create Vendor"}
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default VendorDialog;

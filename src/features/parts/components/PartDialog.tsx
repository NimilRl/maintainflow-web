/**
 * @file PartDialog.tsx
 * @description Modal dialog wrapping PartForm for creating or editing inventory parts.
 * Automatically injects available categories, locations, and vendors into form pickers.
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
import { PartForm } from "./PartForm";
import { useCategories } from "@/features/categories/hooks/useCategories";
import { useLocations } from "@/features/locations/hooks/useLocations";
import { useVendors } from "@/features/vendors/hooks/useVendors";
import type { Part, PartFormValues } from "../types";

export interface PartDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  part?: Part | null;
  onSubmit: (values: PartFormValues) => Promise<void> | void;
  isSubmitting?: boolean;
}

export function PartDialog({
  open,
  onOpenChange,
  part,
  onSubmit,
  isSubmitting = false,
}: PartDialogProps) {
  const isEditing = Boolean(part);
  const { categories } = useCategories();
  const { locations } = useLocations();
  const { vendors } = useVendors();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{isEditing ? "Edit part" : "New inventory part"}</DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Update stock quantities, unit cost, reorder thresholds, and storage locations."
              : "Add spare parts, tools, or consumable supplies to track stock and reorder points."}
          </DialogDescription>
        </DialogHeader>

        <div className="pt-1">
          <PartForm
            initialValues={
              part
                ? {
                    name: part.name,
                    sku: part.sku || undefined,
                    description: part.description || undefined,
                    unitOfMeasure: part.unitOfMeasure || "pcs",
                    costPerUnit: Number(part.costPerUnit || 0),
                    quantityOnHand: Number(part.quantityOnHand || 0),
                    minimumQuantity: Number(part.minimumQuantity || 0),
                    categoryId: part.categoryId || undefined,
                    locationId:
                      part.locationIds?.[0] || part.locations?.[0]?.id || undefined,
                    vendorId: part.vendorIds?.[0] || undefined,
                  }
                : undefined
            }
            categories={categories}
            locations={locations}
            vendors={vendors}
            onSubmit={onSubmit}
            onCancel={() => onOpenChange(false)}
            isSubmitting={isSubmitting}
            submitLabel={isEditing ? "Update part" : "Create part"}
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default PartDialog;

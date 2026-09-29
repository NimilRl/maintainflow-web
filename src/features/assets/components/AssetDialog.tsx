/**
 * @file AssetDialog.tsx
 * @description Modal dialog wrapping AssetForm for creating or editing equipment assets.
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
import { AssetForm } from "./AssetForm";
import type { Asset, AssetFormValues } from "../types";

export interface AssetDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  asset?: Asset | null;
  categories?: { id: string; name: string }[];
  locations?: { id: string; name: string }[];
  existingAssets?: Asset[];
  onSubmit: (values: AssetFormValues) => Promise<void> | void;
  isSubmitting?: boolean;
}

export function AssetDialog({
  open,
  onOpenChange,
  asset,
  categories = [],
  locations = [],
  existingAssets = [],
  onSubmit,
  isSubmitting = false,
}: AssetDialogProps) {
  const isEditing = Boolean(asset);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? `Edit Asset: ${asset?.name}` : "New Asset"}
          </DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Update equipment specifications, location, and criticality."
              : "Register a machine, system, or facility equipment to track maintenance and downtime."}
          </DialogDescription>
        </DialogHeader>

        <div className="pt-1">
          <AssetForm
            initialValues={
              asset
                ? {
                    name: asset.name,
                    assetTag: asset.assetTag,
                    category: asset.category || "",
                    locationId: asset.locationId || "",
                    parentAssetId: asset.parentAssetId || "",
                    criticality: asset.criticality,
                    model: asset.model || "",
                    serialNumber: asset.serialNumber || "",
                    manufacturer: asset.manufacturer || "",
                    purchaseDate: asset.purchaseDate ? asset.purchaseDate.split("T")[0] : "",
                    purchaseCost:
                      asset.purchaseCost !== null && asset.purchaseCost !== undefined
                        ? String(asset.purchaseCost)
                        : "",
                  }
                : undefined
            }
            categories={categories}
            locations={locations}
            existingAssets={existingAssets}
            currentAssetId={asset?.id}
            onSubmit={onSubmit}
            onCancel={() => onOpenChange(false)}
            isSubmitting={isSubmitting}
            submitLabel={isEditing ? "Update Asset" : "Create Asset"}
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default AssetDialog;

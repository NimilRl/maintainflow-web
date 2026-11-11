/**
 * @file AssetForm.tsx
 * @description React Hook Form + Zod form component for creating and editing assets.
 * Includes dropdown selections for Category, Location, Criticality, and Parent Asset.
 * Adheres to design.md Calm Precision aesthetic.
 */
"use client";

import React from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { FormSelect, EntityCombobox, DatePicker, FormErrorSummary } from "@/components/shared";
import { unwrapArray } from "@/lib/api/unwrap";
import {
  assetSchema,
  AssetFormValues,
  Asset,
  AssetCriticality,
} from "../types";

export interface AssetFormProps {
  initialValues?: Partial<AssetFormValues>;
  categories?: { id: string; name: string }[];
  locations?: { id: string; name: string }[];
  existingAssets?: Asset[];
  currentAssetId?: string;
  onSubmit: (values: AssetFormValues) => Promise<void> | void;
  onCancel: () => void;
  isSubmitting?: boolean;
  submitLabel?: string;
}

const CRITICALITY_OPTIONS: { label: string; value: AssetCriticality }[] = [
  { label: "Low", value: "low" },
  { label: "Medium", value: "medium" },
  { label: "High", value: "high" },
];

export function AssetForm({
  initialValues,
  categories = [],
  locations = [],
  existingAssets = [],
  currentAssetId,
  onSubmit,
  onCancel,
  isSubmitting = false,
  submitLabel = "Save Asset",
}: AssetFormProps) {
  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<AssetFormValues>({
    mode: "onBlur",
    resolver: zodResolver(assetSchema),
    defaultValues: {
      name: initialValues?.name ?? "",
      assetTag: initialValues?.assetTag ?? "",
      category: initialValues?.category ?? "",
      locationId: initialValues?.locationId ?? "",
      parentAssetId: initialValues?.parentAssetId ?? "",
      criticality: initialValues?.criticality ?? "medium",
      model: initialValues?.model ?? "",
      serialNumber: initialValues?.serialNumber ?? "",
      manufacturer: initialValues?.manufacturer ?? "",
      purchaseDate: initialValues?.purchaseDate ?? "",
      purchaseCost: initialValues?.purchaseCost ?? undefined,
    },
  });

  // Defensive array normalization for props using centralized unwrapArray helper
  const safeCategories = unwrapArray<{ id: string; name: string }>(categories);
  const safeLocations = unwrapArray<{ id: string; name: string }>(locations);
  const safeExistingAssets = unwrapArray<Asset>(existingAssets);

  // Filter out self to avoid circular parent relationships
  const availableParents = safeExistingAssets.filter(
    (a) => !currentAssetId || a.id !== currentAssetId
  );

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 max-h-[75vh] overflow-y-auto pr-1">
      <FormErrorSummary errors={errors} />
      {/* Basic Info: Name & Tag */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left">
        <div className="space-y-1.5">
          <label
            htmlFor="asset-name"
            className="text-xs font-medium text-foreground select-none"
          >
            Asset Name <span className="text-destructive">*</span>
          </label>
          <Input
            id="asset-name"
            placeholder="e.g. Centrifugal Chiller #2"
            {...register("name")}
            aria-invalid={!!errors.name}
            className="h-8 text-xs bg-card border-border"
            autoFocus
          />
          {errors.name && (
            <p className="text-[11px] text-destructive font-medium">
              {errors.name.message}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="asset-tag"
            className="text-xs font-medium text-foreground select-none"
          >
            Asset Tag / Identifier <span className="text-destructive">*</span>
          </label>
          <Input
            id="asset-tag"
            placeholder="e.g. AST-CHL-002"
            {...register("assetTag")}
            aria-invalid={!!errors.assetTag}
            className="h-8 text-xs bg-card border-border font-mono uppercase"
          />
          {errors.assetTag && (
            <p className="text-[11px] text-destructive font-medium">
              {errors.assetTag.message}
            </p>
          )}
        </div>
      </div>

      {/* Classification: Category & Criticality */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left">
        <Controller
          name="category"
          control={control}
          render={({ field }) => (
            <EntityCombobox
              id="asset-category"
              label="Category"
              placeholder="None (uncategorized)"
              searchPlaceholder="Search categories..."
              emptyText="No categories found."
              clearLabel="None (uncategorized)"
              value={field.value || null}
              onChange={(val) => field.onChange(val || "")}
              options={safeCategories.map((c) => ({ id: c.name, name: c.name }))}
              error={errors.category?.message}
            />
          )}
        />

        <Controller
          name="criticality"
          control={control}
          render={({ field }) => (
            <FormSelect
              id="asset-criticality"
              label="Criticality"
              value={field.value || "medium"}
              onValueChange={(val) => field.onChange(val as AssetCriticality)}
              options={CRITICALITY_OPTIONS}
              error={errors.criticality?.message}
            />
          )}
        />
      </div>

      {/* Location & Hierarchy: Location & Parent Asset */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left">
        <Controller
          name="locationId"
          control={control}
          render={({ field }) => (
            <EntityCombobox
              id="asset-location"
              label="Location"
              placeholder="None (no location)"
              searchPlaceholder="Search locations..."
              emptyText="No locations found."
              clearLabel="None (no location)"
              value={field.value || null}
              onChange={(val) => field.onChange(val || undefined)}
              options={safeLocations.map((loc) => ({ id: loc.id, name: loc.name }))}
              error={errors.locationId?.message}
            />
          )}
        />

        <Controller
          name="parentAssetId"
          control={control}
          render={({ field }) => (
            <EntityCombobox
              id="asset-parent"
              label="Parent asset"
              placeholder="None (top-level asset)"
              searchPlaceholder="Search assets by name or tag..."
              emptyText="No assets found."
              clearLabel="None (top-level asset)"
              value={field.value || null}
              onChange={(val) => field.onChange(val || null)}
              options={availableParents.map((parent) => ({
                id: parent.id,
                name: parent.name,
                subtitle: parent.assetTag,
              }))}
              error={errors.parentAssetId?.message}
            />
          )}
        />
      </div>

      {/* Manufacturing Details: Manufacturer & Model */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left">
        <div className="space-y-1.5">
          <label
            htmlFor="asset-manufacturer"
            className="text-xs font-medium text-foreground select-none"
          >
            Manufacturer
          </label>
          <Input
            id="asset-manufacturer"
            placeholder="e.g. Carrier, Siemens, CAT"
            {...register("manufacturer")}
            className="h-8 text-xs bg-card border-border"
          />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="asset-model"
            className="text-xs font-medium text-foreground select-none"
          >
            Model
          </label>
          <Input
            id="asset-model"
            placeholder="e.g. 19XR-400"
            {...register("model")}
            className="h-8 text-xs bg-card border-border"
          />
        </div>
      </div>

      {/* Equipment Identification: Serial Number & Cost */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left">
        <div className="space-y-1.5">
          <label
            htmlFor="asset-serial"
            className="text-xs font-medium text-foreground select-none"
          >
            Serial Number
          </label>
          <Input
            id="asset-serial"
            placeholder="e.g. SN-8839201"
            {...register("serialNumber")}
            className="h-8 text-xs bg-card border-border font-mono"
          />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="asset-cost"
            className="text-xs font-medium text-foreground select-none"
          >
            Purchase Cost ($)
          </label>
          <Input
            id="asset-cost"
            type="number"
            step="0.01"
            placeholder="e.g. 12500"
            {...register("purchaseCost")}
            className="h-8 text-xs bg-card border-border"
          />
        </div>
      </div>

      {/* Purchase Date */}
      <div className="w-full sm:w-1/2 text-left">
        <Controller
          name="purchaseDate"
          control={control}
          render={({ field }) => (
            <DatePicker
              id="asset-purchase-date"
              label="Purchase Date"
              placeholder="Pick purchase date..."
              value={field.value || null}
              onChange={(val) => field.onChange(val || "")}
              error={errors.purchaseDate?.message}
            />
          )}
        />
      </div>

      {/* Form Action Buttons */}
      <div className="flex items-center justify-end gap-2 pt-3 border-t border-border">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onCancel}
          disabled={isSubmitting}
          className="h-8 text-xs cursor-pointer"
        >
          Cancel
        </Button>
        <Button
          type="submit"
          size="sm"
          disabled={isSubmitting}
          className="h-8 gap-1.5 text-xs cursor-pointer font-medium"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>Saving...</span>
            </>
          ) : (
            submitLabel
          )}
        </Button>
      </div>
    </form>
  );
}

export default AssetForm;

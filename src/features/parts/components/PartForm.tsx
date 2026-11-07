/**
 * @file PartForm.tsx
 * @description React Hook Form + Zod form component for creating and editing inventory parts.
 * Features searchable entity comboboxes for Location, Category, and Vendor, numeric stock inputs,
 * dynamic Unit of Measure dropdown with industrial presets and custom unit support, and Calm Precision styling.
 */
"use client";

import React from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { EntityCombobox } from "@/components/shared/EntityCombobox";
import { FormErrorSummary } from "@/components/shared";
import { UnitOfMeasureSelect } from "@/components/shared/UnitOfMeasureSelect";
import { unwrapArray } from "@/lib/api/unwrap";
import { partSchema, PartFormValues } from "../types";

export interface PartFormProps {
  initialValues?: Partial<PartFormValues>;
  categories?: { id: string; name: string }[];
  locations?: { id: string; name: string }[];
  vendors?: { id: string; name: string }[];
  onSubmit: (values: PartFormValues) => Promise<void> | void;
  onCancel: () => void;
  isSubmitting?: boolean;
  submitLabel?: string;
}

export function PartForm({
  initialValues,
  categories = [],
  locations = [],
  vendors = [],
  onSubmit,
  onCancel,
  isSubmitting = false,
  submitLabel = "Save part",
}: PartFormProps) {
  const {
    register,
    handleSubmit,
    control,
    setError,
    formState: { errors },
  } = useForm<PartFormValues>({
    mode: "onBlur",
    resolver: zodResolver(partSchema),
    defaultValues: {
      name: initialValues?.name ?? "",
      sku: initialValues?.sku ?? "",
      description: initialValues?.description ?? "",
      unitOfMeasure: initialValues?.unitOfMeasure ?? "pcs",
      costPerUnit: initialValues?.costPerUnit !== undefined ? Number(initialValues.costPerUnit) : 0,
      quantityOnHand: initialValues?.quantityOnHand !== undefined ? Number(initialValues.quantityOnHand) : 0,
      minimumQuantity: initialValues?.minimumQuantity !== undefined ? Number(initialValues.minimumQuantity) : 0,
      categoryId: initialValues?.categoryId ?? "",
      locationId: initialValues?.locationId ?? "",
      vendorId: initialValues?.vendorId ?? "",
    },
  });

  // Defensive array normalization for props using centralized unwrapArray helper
  const safeCategories = unwrapArray<{ id: string; name: string }>(categories);
  const safeLocations = unwrapArray<{ id: string; name: string }>(locations);
  const safeVendors = unwrapArray<{ id: string; name: string }>(vendors);

  const handleFormSubmit = async (values: PartFormValues) => {
    try {
      await onSubmit(values);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "";
      if (msg && /sku/i.test(msg)) {
        setError("sku", { type: "server", message: msg });
      }
    }
  };

  return (
    <form
      onSubmit={handleSubmit(handleFormSubmit)}
      className="space-y-4 max-h-[75vh] overflow-y-auto pr-1"
    >
      {/* Basic Info: Name & SKU */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left">
        <div className="space-y-1.5">
          <label
            htmlFor="part-name"
            className="text-xs font-medium text-foreground select-none"
          >
            Part name <span className="text-destructive">*</span>
          </label>
          <Input
            id="part-name"
            placeholder="e.g. Ball Bearing 608RS"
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
            htmlFor="part-sku"
            className="text-xs font-medium text-foreground select-none"
          >
            Part number / SKU
          </label>
          <Input
            id="part-sku"
            placeholder="e.g. BB-608RS, PN-9842"
            {...register("sku")}
            aria-invalid={!!errors.sku}
            className="h-8 text-xs bg-card border-border font-mono uppercase"
          />
          {errors.sku && (
            <p className="text-[11px] text-destructive font-medium">
              {errors.sku.message}
            </p>
          )}
        </div>
      </div>

      {/* Stock Quantities & Unit of Measure */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-left">
        <div className="space-y-1.5">
          <label
            htmlFor="part-qty"
            className="text-xs font-medium text-foreground select-none"
          >
            In stock <span className="text-destructive">*</span>
          </label>
          <Input
            id="part-qty"
            type="number"
            min={0}
            step="any"
            placeholder="0"
            {...register("quantityOnHand", { valueAsNumber: true })}
            aria-invalid={!!errors.quantityOnHand}
            className="h-8 text-xs font-mono tabular-nums bg-card border-border"
          />
          {errors.quantityOnHand && (
            <p className="text-[11px] text-destructive font-medium">
              {errors.quantityOnHand.message}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="part-min-qty"
            className="text-xs font-medium text-foreground select-none"
          >
            Min quantity <span className="text-destructive">*</span>
          </label>
          <Input
            id="part-min-qty"
            type="number"
            min={0}
            step="any"
            placeholder="0"
            {...register("minimumQuantity", { valueAsNumber: true })}
            aria-invalid={!!errors.minimumQuantity}
            className="h-8 text-xs font-mono tabular-nums bg-card border-border"
          />
          {errors.minimumQuantity && (
            <p className="text-[11px] text-destructive font-medium">
              {errors.minimumQuantity.message}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="part-cost"
            className="text-xs font-medium text-foreground select-none"
          >
            Unit cost ($) <span className="text-destructive">*</span>
          </label>
          <Input
            id="part-cost"
            type="number"
            min={0}
            step="0.01"
            placeholder="0.00"
            {...register("costPerUnit", { valueAsNumber: true })}
            aria-invalid={!!errors.costPerUnit}
            className="h-8 text-xs font-mono tabular-nums bg-card border-border"
          />
          {errors.costPerUnit && (
            <p className="text-[11px] text-destructive font-medium">
              {errors.costPerUnit.message}
            </p>
          )}
        </div>

        <Controller
          name="unitOfMeasure"
          control={control}
          render={({ field }) => (
            <UnitOfMeasureSelect
              id="part-uom"
              label="Unit of measure"
              required
              variant="parts"
              value={field.value}
              onChange={field.onChange}
              error={errors.unitOfMeasure?.message}
              disabled={isSubmitting}
            />
          )}
        />
      </div>

      {/* Relations: Category, Location, Vendor */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-left">
        <Controller
          name="categoryId"
          control={control}
          render={({ field }) => (
            <EntityCombobox
              id="part-category"
              label="Category"
              placeholder="None (uncategorized)"
              searchPlaceholder="Search categories..."
              emptyText="No categories found."
              clearLabel="None (uncategorized)"
              value={field.value || null}
              onChange={(val) => field.onChange(val || "")}
              options={safeCategories.map((c) => ({ id: c.id, name: c.name }))}
              error={errors.categoryId?.message}
            />
          )}
        />

        <Controller
          name="locationId"
          control={control}
          render={({ field }) => (
            <EntityCombobox
              id="part-location"
              label="Storage location"
              placeholder="None (unassigned)"
              searchPlaceholder="Search locations..."
              emptyText="No locations found."
              clearLabel="None (unassigned)"
              value={field.value || null}
              onChange={(val) => field.onChange(val || "")}
              options={safeLocations.map((l) => ({ id: l.id, name: l.name }))}
              error={errors.locationId?.message}
            />
          )}
        />

        <Controller
          name="vendorId"
          control={control}
          render={({ field }) => (
            <EntityCombobox
              id="part-vendor"
              label="Preferred vendor"
              placeholder="None (unassigned)"
              searchPlaceholder="Search vendors..."
              emptyText="No vendors found."
              clearLabel="None (unassigned)"
              value={field.value || null}
              onChange={(val) => field.onChange(val || "")}
              options={safeVendors.map((v) => ({ id: v.id, name: v.name }))}
              error={errors.vendorId?.message}
            />
          )}
        />
      </div>

      {/* Description */}
      <div className="space-y-1.5 text-left">
        <label
          htmlFor="part-description"
          className="text-xs font-medium text-foreground select-none"
        >
          Description / specifications
        </label>
        <textarea
          id="part-description"
          rows={3}
          placeholder="Dimensions, grade, supplier catalog notes..."
          {...register("description")}
          className="w-full rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs text-foreground placeholder:text-muted-foreground outline-none transition-colors focus-visible:border-ring focus-visible:ring-1 focus-visible:ring-ring resize-none"
        />
        {errors.description && (
          <p className="text-[11px] text-destructive font-medium">
            {errors.description.message}
          </p>
        )}
      </div>

      {/* Form Action Buttons */}
      <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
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

export default PartForm;

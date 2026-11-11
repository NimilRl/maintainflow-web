/**
 * @file LocationForm.tsx
 * @description React Hook Form + Zod form component for creating and editing locations.
 * Includes hierarchical parent location selection from existing locations.
 * Follows design.md Calm Precision aesthetic.
 */
"use client";

import React from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { EntityCombobox, FormErrorSummary } from "@/components/shared";
import { unwrapArray } from "@/lib/api/unwrap";
import { locationSchema, LocationFormValues, Location } from "../types";

export interface LocationFormProps {
  initialValues?: Partial<LocationFormValues>;
  existingLocations?: Location[];
  currentLocationId?: string;
  onSubmit: (values: LocationFormValues) => Promise<void> | void;
  onCancel: () => void;
  isSubmitting?: boolean;
  submitLabel?: string;
}

export function LocationForm({
  initialValues,
  existingLocations = [],
  currentLocationId,
  onSubmit,
  onCancel,
  isSubmitting = false,
  submitLabel = "Save location",
}: LocationFormProps) {
  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<LocationFormValues>({
    mode: "onBlur",
    resolver: zodResolver(locationSchema),
    defaultValues: {
      name: initialValues?.name ?? "",
      parentLocationId: initialValues?.parentLocationId ?? "",
      address: initialValues?.address ?? "",
      description: initialValues?.description ?? "",
    },
  });

  // Defensive array normalization for existingLocations prop using centralized helper
  const safeLocations = unwrapArray<Location>(existingLocations);

  // Filter out the current location from parent choices to prevent cyclic hierarchy
  const availableParents = safeLocations.filter(
    (loc) => !currentLocationId || loc.id !== currentLocationId
  );

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <FormErrorSummary errors={errors} />
      {/* Name Field */}
      <div className="space-y-1.5 text-left">
        <label
          htmlFor="location-name"
          className="text-xs font-medium text-foreground select-none"
        >
          Location name <span className="text-destructive">*</span>
        </label>
        <Input
          id="location-name"
          placeholder="e.g. Building A, Assembly Line 1, Boiler Room"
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

      {/* Parent Location Field */}
      <Controller
        name="parentLocationId"
        control={control}
        render={({ field }) => (
          <EntityCombobox
            id="parent-location"
            label="Parent location"
            placeholder="None (top-level location)"
            searchPlaceholder="Search locations by name or address..."
            emptyText="No locations found."
            clearLabel="None (top-level location)"
            value={field.value || null}
            onChange={(val) => field.onChange(val || null)}
            options={availableParents.map((parent) => ({
              id: parent.id,
              name: parent.name,
              subtitle: parent.address || undefined,
            }))}
            description="Nest this space inside an existing building, wing, or department."
            error={errors.parentLocationId?.message}
          />
        )}
      />

      {/* Address Field */}
      <div className="space-y-1.5 text-left">
        <label
          htmlFor="location-address"
          className="text-xs font-medium text-foreground select-none"
        >
          Physical address / floor
        </label>
        <Input
          id="location-address"
          placeholder="e.g. 100 Industrial Pkwy, Floor 2, Section B"
          {...register("address")}
          className="h-8 text-xs bg-card border-border"
        />
        {errors.address && (
          <p className="text-[11px] text-destructive font-medium">
            {errors.address.message}
          </p>
        )}
      </div>

      {/* Description Field */}
      <div className="space-y-1.5 text-left">
        <label
          htmlFor="location-description"
          className="text-xs font-medium text-foreground select-none"
        >
          Description
        </label>
        <textarea
          id="location-description"
          rows={3}
          placeholder="Details about equipment stationed here, access instructions, or hazards..."
          {...register("description")}
          className="w-full rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs text-foreground placeholder:text-muted-foreground outline-none transition-colors focus-visible:border-ring focus-visible:ring-1 focus-visible:ring-ring resize-none"
        />
        {errors.description && (
          <p className="text-[11px] text-destructive font-medium">
            {errors.description.message}
          </p>
        )}
      </div>

      {/* Action Buttons */}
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

export default LocationForm;

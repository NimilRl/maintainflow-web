/**
 * @file RequestForm.tsx
 * @description React Hook Form + Zod form for submitting a new Work Request.
 * Uses real DTO fields: title (req), description, priority, locationId, assetId.
 * Reuses shared FormSelect and EntityCombobox with guaranteed safe array extraction.
 * Per rules.md §2: strictly typed, zero 'any'.
 */
"use client";

import React from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { FormSelect } from "@/components/shared/FormSelect";
import { EntityCombobox } from "@/components/shared/EntityCombobox";
import { useLocations } from "@/features/locations/hooks/useLocations";
import { useAssets } from "@/features/assets/hooks/useAssets";
import { unwrapArray } from "@/lib/api/unwrap";
import type { Location } from "@/features/locations/types";
import type { Asset } from "@/features/assets/types";
import {
  createWorkRequestSchema,
  type CreateWorkRequestInput,
} from "../types";

const PRIORITY_OPTIONS = [
  { value: "none", label: "None" },
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
];

export interface RequestFormProps {
  onSubmit: (values: CreateWorkRequestInput) => Promise<void> | void;
  onCancel: () => void;
  isSubmitting?: boolean;
}

export function RequestForm({
  onSubmit,
  onCancel,
  isSubmitting = false,
}: RequestFormProps) {
  const { locations, isLoading: isLoadingLocations } = useLocations();
  const { assets, isLoading: isLoadingAssets } = useAssets();

  // Defensively unwrap option arrays using centralized unwrapArray helper
  const safeLocations = unwrapArray<Location>(locations);
  const safeAssets = unwrapArray<Asset>(assets);

  const locationOptions = safeLocations.map((l) => ({
    id: l.id,
    name: l.name,
    subtitle: l.description || undefined,
  }));

  const assetOptions = safeAssets.map((a) => ({
    id: a.id,
    name: a.name,
    subtitle: a.assetTag ?? undefined,
  }));

  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<CreateWorkRequestInput>({
    mode: "onBlur",
    resolver: zodResolver(createWorkRequestSchema),
    defaultValues: {
      title: "",
      description: "",
      priority: "none",
      locationId: undefined,
      assetId: undefined,
    },
  });

  const onInvalid = (formErrors: typeof errors) => {
    const errorKeys = Object.keys(formErrors);
    if (errorKeys.length > 0) {
      const firstError = formErrors[errorKeys[0] as keyof typeof formErrors];
      const message = firstError?.message || "Please correct the required fields.";
      toast.error(message);
    }
  };

  return (
    <form
      onSubmit={handleSubmit(onSubmit, onInvalid)}
      noValidate
      className="flex flex-col gap-4"
    >
      {/* ── Form-level Error Summary ─────────────── */}
      {Object.keys(errors).length > 0 && (
        <div
          role="alert"
          className="rounded-lg border border-danger/30 bg-danger/10 p-3 text-xs text-danger flex flex-col gap-1.5"
        >
          <div className="font-semibold flex items-center gap-1.5">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>Please correct the following errors before submitting:</span>
          </div>
          <ul className="list-disc list-inside space-y-0.5 pl-1 text-[11px]">
            {Object.entries(errors).map(([key, err]) => (
              <li key={key}>
                <span className="capitalize font-medium">{key}</span>:{" "}
                {err?.message || "Invalid value"}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* ── Title ─────────────────────────────────── */}
      <div className="space-y-1.5">
        <label
          htmlFor="req-title"
          className="block text-sm font-medium text-foreground"
        >
          Title <span className="text-danger" aria-hidden="true">*</span>
        </label>
        <Input
          id="req-title"
          placeholder="e.g. Broken conveyor belt roller on Line 2"
          aria-required="true"
          aria-invalid={!!errors.title}
          aria-describedby={errors.title ? "req-title-error" : undefined}
          {...register("title")}
        />
        {errors.title && (
          <p id="req-title-error" role="alert" className="text-xs text-danger">
            {errors.title.message}
          </p>
        )}
      </div>

      {/* ── Description ───────────────────────────── */}
      <div className="space-y-1.5">
        <label
          htmlFor="req-description"
          className="block text-sm font-medium text-foreground"
        >
          Description
        </label>
        <Textarea
          id="req-description"
          rows={3}
          placeholder="Describe the issue, symptoms, or requested maintenance..."
          {...register("description")}
        />
      </div>

      {/* ── Priority ──────────────────────────────── */}
      <Controller
        name="priority"
        control={control}
        render={({ field }) => (
          <FormSelect
            id="req-priority"
            label="Priority"
            value={field.value}
            onValueChange={field.onChange}
            options={PRIORITY_OPTIONS}
            error={errors.priority?.message}
          />
        )}
      />

      {/* ── Location + Asset ──────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Controller
          name="locationId"
          control={control}
          render={({ field }) => (
            <EntityCombobox
              id="req-location"
              label="Location"
              value={field.value ?? null}
              onChange={(val) => field.onChange(val ?? undefined)}
              options={locationOptions}
              disabled={isLoadingLocations}
              placeholder={isLoadingLocations ? "Loading locations..." : "Select location..."}
              searchPlaceholder="Search locations..."
              clearLabel="None"
              error={errors.locationId?.message}
            />
          )}
        />
        <Controller
          name="assetId"
          control={control}
          render={({ field }) => (
            <EntityCombobox
              id="req-asset"
              label="Asset"
              value={field.value ?? null}
              onChange={(val) => field.onChange(val ?? undefined)}
              options={assetOptions}
              disabled={isLoadingAssets}
              placeholder={isLoadingAssets ? "Loading assets..." : "Select asset..."}
              searchPlaceholder="Search assets..."
              clearLabel="None"
              error={errors.assetId?.message}
            />
          )}
        />
      </div>

      {/* ── Form Actions ──────────────────────────── */}
      <div className="flex justify-end gap-2 pt-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onCancel}
          disabled={isSubmitting}
        >
          Cancel
        </Button>
        <Button
          type="submit"
          variant="default"
          size="sm"
          disabled={isSubmitting}
          className="gap-1.5 font-semibold shadow-xs"
        >
          {isSubmitting && (
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          )}
          {isSubmitting ? "Submitting…" : "Submit request"}
        </Button>
      </div>
    </form>
  );
}

export default RequestForm;

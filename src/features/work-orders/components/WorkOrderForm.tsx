/**
 * @file WorkOrderForm.tsx
 * @description React Hook Form + Zod form for creating a Work Order.
 * Covers all real CreateWorkOrderDto fields in scope for this card:
 *   title (req), description, priority, workType, categoryId, locationId,
 *   assetIds[], assigneeUserIds[], dueDate, startDate, estimatedHours, estimatedMinutes.
 * Reuses shared FormSelect, EntityCombobox, MultiEntityCombobox, DatePicker.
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
import { Switch } from "@/components/ui/switch";
import { FormSelect } from "@/components/shared/FormSelect";
import { EntityCombobox } from "@/components/shared/EntityCombobox";
import { MultiEntityCombobox } from "@/components/shared/MultiEntityCombobox";
import { DatePicker } from "@/components/shared/DatePicker";
import { useCategories } from "@/features/categories/hooks/useCategories";
import { useLocations } from "@/features/locations/hooks/useLocations";
import { useAssets } from "@/features/assets/hooks/useAssets";
import { useUsers } from "@/features/users/hooks/useUsers";
import { useVendors } from "@/features/vendors/hooks/useVendors";
import { useParts } from "@/features/parts/hooks/useParts";
import { unwrapArray } from "@/lib/api/unwrap";
import type { Category } from "@/features/categories/types";
import type { Location } from "@/features/locations/types";
import type { Asset } from "@/features/assets/types";
import type { User } from "@/features/users/types";
import type { Vendor } from "@/features/vendors/types";
import type { Part } from "@/features/parts/types";
import { createWorkOrderSchema, type CreateWorkOrderInput } from "../types";

// ─── Static options ──────────────────────────────────────────

const PRIORITY_OPTIONS = [
  { value: "none", label: "None" },
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
];

const WORK_TYPE_OPTIONS = [
  { value: "corrective", label: "Corrective" },
  { value: "preventive", label: "Preventive" },
  { value: "inspection", label: "Inspection" },
  { value: "emergency", label: "Emergency" },
  { value: "other", label: "Other" },
];

const RECURRENCE_OPTIONS = [
  { value: "none", label: "Does not repeat" },
  { value: "daily", label: "Daily" },
  { value: "weekly", label: "Weekly" },
  { value: "monthly", label: "Monthly" },
  { value: "yearly", label: "Yearly" },
];

// ─── Props ───────────────────────────────────────────────────

export interface WorkOrderFormProps {
  /** Optional siteId (backend assigns site automatically from session) */
  siteId?: string;
  initialValues?: Partial<CreateWorkOrderInput>;
  onSubmit: (values: CreateWorkOrderInput) => Promise<void> | void;
  onCancel: () => void;
  isSubmitting?: boolean;
  submitLabel?: string;
}

// ─── Component ───────────────────────────────────────────────

export function WorkOrderForm({
  siteId,
  initialValues,
  onSubmit,
  onCancel,
  isSubmitting = false,
  submitLabel = "Create work order",
}: WorkOrderFormProps) {
  // Entity data for comboboxes
  const { categories, isLoading: isLoadingCategories } = useCategories();
  const { locations, isLoading: isLoadingLocations } = useLocations();
  const { assets, isLoading: isLoadingAssets } = useAssets();
  const { users, isLoading: isLoadingUsers } = useUsers();
  const { vendors, isLoading: isLoadingVendors } = useVendors();
  const { parts, isLoading: isLoadingParts } = useParts();

  // Defensively normalize all source data using centralized unwrapArray helper
  const safeCategories = unwrapArray<Category>(categories);
  const safeLocations = unwrapArray<Location>(locations);
  const safeAssets = unwrapArray<Asset>(assets);
  const safeUsers = unwrapArray<User>(users);
  const safeVendors = unwrapArray<Vendor>(vendors);
  const safeParts = unwrapArray<Part>(parts);

  // Build combobox option arrays from guaranteed arrays
  const categoryOptions = safeCategories.map((c) => ({
    id: c.id,
    name: c.name,
    badge: c.color ?? undefined,
  }));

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

  const userOptions = safeUsers.map((u) => ({
    id: u.id,
    name: `${u.firstName} ${u.lastName}`.trim() || u.email,
    subtitle: u.email,
  }));

  const vendorOptions = safeVendors.map((v) => ({
    id: v.id,
    name: v.name,
    subtitle: v.contact || v.email || v.phone || undefined,
  }));

  const partOptions = safeParts.map((p) => {
    const qty = typeof p.quantityOnHand === "number" ? p.quantityOnHand : Number(p.quantityOnHand);
    const stockBadge = !isNaN(qty) ? `${qty} in stock` : undefined;
    return {
      id: p.id,
      name: p.name,
      subtitle: p.sku ? `SKU: ${p.sku}` : undefined,
      badge: stockBadge,
    };
  });

  // ─── RHF setup ───────────────────────────────────────────
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CreateWorkOrderInput>({
    mode: "onBlur",
    resolver: zodResolver(createWorkOrderSchema),
    defaultValues: {
      title: initialValues?.title ?? "",
      description: initialValues?.description ?? "",
      priority: initialValues?.priority ?? "none",
      workType: initialValues?.workType ?? "corrective",
      siteId: initialValues?.siteId ?? siteId ?? undefined,
      categoryId: initialValues?.categoryId ?? undefined,
      locationId: initialValues?.locationId ?? undefined,
      dueDate: initialValues?.dueDate ?? undefined,
      startDate: initialValues?.startDate ?? undefined,
      estimatedHours: initialValues?.estimatedHours ?? undefined,
      estimatedMinutes: initialValues?.estimatedMinutes ?? undefined,
      assetIds: initialValues?.assetIds ?? [],
      assigneeUserIds: initialValues?.assigneeUserIds ?? [],
      vendorIds: initialValues?.vendorIds ?? [],
      partIds: initialValues?.partIds ?? [],
      recurrence: initialValues?.recurrence ?? "none",
      requiresApproval: initialValues?.requiresApproval ?? false,
    },
  });

  React.useEffect(() => {
    if (initialValues) {
      reset({
        title: initialValues.title ?? "",
        description: initialValues.description ?? "",
        priority: initialValues.priority ?? "none",
        workType: initialValues.workType ?? "corrective",
        siteId: initialValues.siteId ?? siteId ?? undefined,
        categoryId: initialValues.categoryId ?? undefined,
        locationId: initialValues.locationId ?? undefined,
        dueDate: initialValues.dueDate ?? undefined,
        startDate: initialValues.startDate ?? undefined,
        estimatedHours: initialValues.estimatedHours ?? undefined,
        estimatedMinutes: initialValues.estimatedMinutes ?? undefined,
        assetIds: initialValues.assetIds ?? [],
        assigneeUserIds: initialValues.assigneeUserIds ?? [],
        vendorIds: initialValues.vendorIds ?? [],
        partIds: initialValues.partIds ?? [],
        recurrence: initialValues.recurrence ?? "none",
        requiresApproval: initialValues.requiresApproval ?? false,
      });
    }
  }, [initialValues, reset, siteId]);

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
            <span>Please correct the following before submitting:</span>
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
          htmlFor="wo-title"
          className="block text-sm font-medium text-foreground"
        >
          Title <span className="text-danger" aria-hidden="true">*</span>
        </label>
        <Input
          id="wo-title"
          placeholder="e.g. Replace HVAC Air Filter"
          aria-required="true"
          aria-invalid={!!errors.title}
          aria-describedby={errors.title ? "wo-title-error" : undefined}
          {...register("title")}
        />
        {errors.title && (
          <p id="wo-title-error" role="alert" className="text-xs text-danger">
            {errors.title.message}
          </p>
        )}
      </div>

      {/* ── Description ───────────────────────────── */}
      <div className="space-y-1.5">
        <label
          htmlFor="wo-description"
          className="block text-sm font-medium text-foreground"
        >
          Description
        </label>
        <Textarea
          id="wo-description"
          rows={3}
          placeholder="Optional: describe the work required..."
          {...register("description")}
        />
      </div>

      {/* ── Priority + Work Type ───────────────────── */}
      <div className="grid grid-cols-2 gap-3">
        <Controller
          name="priority"
          control={control}
          render={({ field }) => (
            <FormSelect
              id="wo-priority"
              label="Priority"
              value={field.value}
              onValueChange={field.onChange}
              options={PRIORITY_OPTIONS}
              error={errors.priority?.message}
            />
          )}
        />
        <Controller
          name="workType"
          control={control}
          render={({ field }) => (
            <FormSelect
              id="wo-worktype"
              label="Work Type"
              value={field.value}
              onValueChange={field.onChange}
              options={WORK_TYPE_OPTIONS}
              error={errors.workType?.message}
            />
          )}
        />
      </div>

      {/* ── Category + Location ────────────────────── */}
      <div className="grid grid-cols-2 gap-3">
        <Controller
          name="categoryId"
          control={control}
          render={({ field }) => (
            <EntityCombobox
              id="wo-category"
              label="Category"
              value={field.value ?? null}
              onChange={(val) => field.onChange(val ?? undefined)}
              options={categoryOptions}
              disabled={isLoadingCategories}
              placeholder={isLoadingCategories ? "Loading categories..." : "Select category..."}
              searchPlaceholder="Search categories..."
              clearLabel="None"
              error={errors.categoryId?.message}
            />
          )}
        />
        <Controller
          name="locationId"
          control={control}
          render={({ field }) => (
            <EntityCombobox
              id="wo-location"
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
      </div>

      {/* ── Assets (multi) ────────────────────────── */}
      <Controller
        name="assetIds"
        control={control}
        render={({ field }) => (
          <MultiEntityCombobox
            id="wo-assets"
            label="Assets"
            values={field.value ?? []}
            onChange={field.onChange}
            options={assetOptions}
            disabled={isLoadingAssets}
            placeholder={isLoadingAssets ? "Loading assets..." : "Select assets..."}
            searchPlaceholder="Search assets..."
            emptyText="No assets found."
            error={errors.assetIds?.message}
          />
        )}
      />

      {/* ── Assignees (multi) ─────────────────────── */}
      <Controller
        name="assigneeUserIds"
        control={control}
        render={({ field }) => (
          <MultiEntityCombobox
            id="wo-assignees"
            label="Assignees"
            values={field.value ?? []}
            onChange={field.onChange}
            options={userOptions}
            disabled={isLoadingUsers}
            placeholder={isLoadingUsers ? "Loading assignees..." : "Select assignees..."}
            searchPlaceholder="Search users..."
            emptyText="No users found."
            error={errors.assigneeUserIds?.message}
          />
        )}
      />

      {/* ── Parts (multi) ─────────────────────────── */}
      <Controller
        name="partIds"
        control={control}
        render={({ field }) => (
          <MultiEntityCombobox
            id="wo-parts"
            label="Parts"
            values={field.value ?? []}
            onChange={field.onChange}
            options={partOptions}
            disabled={isLoadingParts}
            placeholder={isLoadingParts ? "Loading parts..." : "Select inventory parts..."}
            searchPlaceholder="Search parts by name or SKU..."
            emptyText="No inventory parts found."
            error={errors.partIds?.message}
          />
        )}
      />

      {/* ── Vendors (multi) ───────────────────────── */}
      <Controller
        name="vendorIds"
        control={control}
        render={({ field }) => (
          <MultiEntityCombobox
            id="wo-vendors"
            label="Vendors"
            values={field.value ?? []}
            onChange={field.onChange}
            options={vendorOptions}
            disabled={isLoadingVendors}
            placeholder={isLoadingVendors ? "Loading vendors..." : "Select external vendors or contractors..."}
            searchPlaceholder="Search vendors..."
            emptyText="No vendors found."
            error={errors.vendorIds?.message}
          />
        )}
      />

      {/* ── Due Date + Start Date ──────────────────── */}
      <div className="grid grid-cols-2 gap-3">
        <Controller
          name="dueDate"
          control={control}
          render={({ field }) => (
            <DatePicker
              id="wo-duedate"
              label="Due Date"
              value={field.value ?? null}
              onChange={(val) => field.onChange(val ?? undefined)}
              clearable
              error={errors.dueDate?.message}
            />
          )}
        />
        <Controller
          name="startDate"
          control={control}
          render={({ field }) => (
            <DatePicker
              id="wo-startdate"
              label="Start Date"
              value={field.value ?? null}
              onChange={(val) => field.onChange(val ?? undefined)}
              clearable
              error={errors.startDate?.message}
            />
          )}
        />
      </div>

      {/* ── Estimated Duration ────────────────────── */}
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <label
            htmlFor="wo-est-hours"
            className="block text-sm font-medium text-foreground"
          >
            Est. Hours
          </label>
          <Input
            id="wo-est-hours"
            type="number"
            min={0}
            step={1}
            placeholder="0"
            className="font-mono tabular-nums"
            aria-invalid={!!errors.estimatedHours}
            {...register("estimatedHours", { valueAsNumber: true })}
          />
          {errors.estimatedHours && (
            <p role="alert" className="text-xs text-danger">
              {errors.estimatedHours.message}
            </p>
          )}
        </div>
        <div className="space-y-1.5">
          <label
            htmlFor="wo-est-minutes"
            className="block text-sm font-medium text-foreground"
          >
            Est. Minutes
          </label>
          <Input
            id="wo-est-minutes"
            type="number"
            min={0}
            max={59}
            step={1}
            placeholder="0"
            className="font-mono tabular-nums"
            aria-invalid={!!errors.estimatedMinutes}
            {...register("estimatedMinutes", { valueAsNumber: true })}
          />
          {errors.estimatedMinutes && (
            <p role="alert" className="text-xs text-danger">
              {errors.estimatedMinutes.message}
            </p>
          )}
        </div>
      </div>

      {/* ── Recurrence ────────────────────────────── */}
      <Controller
        name="recurrence"
        control={control}
        render={({ field }) => (
          <FormSelect
            id="wo-recurrence"
            label="Recurrence"
            value={field.value ?? "none"}
            onValueChange={field.onChange}
            options={RECURRENCE_OPTIONS}
            error={errors.recurrence?.message}
          />
        )}
      />

      {/* ── Requires Approval ─────────────────────── */}
      <Controller
        name="requiresApproval"
        control={control}
        render={({ field }) => (
          <div className="flex items-center justify-between rounded-lg border border-border bg-card/50 p-3">
            <div className="space-y-0.5 pr-4">
              <label
                htmlFor="wo-requires-approval"
                className="text-sm font-medium text-foreground cursor-pointer select-none"
              >
                Require Approval
              </label>
              <p className="text-xs text-muted-foreground">
                Work order must be reviewed and approved by an administrator or manager before completion.
              </p>
            </div>
            <Switch
              id="wo-requires-approval"
              checked={field.value ?? false}
              onCheckedChange={field.onChange}
            />
          </div>
        )}
      />

      {/* ── Deferred Capabilities Note ────────────── */}
      <div className="rounded-lg border border-dashed border-border bg-muted/20 p-3 text-xs text-muted-foreground flex items-center justify-between gap-3">
        <p>
          <span className="font-medium text-foreground">Add from detail page later:</span> Procedures, checklists, file attachments, photos, and sub-work orders can be attached after creating the work order.
        </p>
        <span className="shrink-0 text-[10px] font-mono uppercase tracking-wider text-muted-foreground/80 bg-muted px-2 py-0.5 rounded border border-border/50">
          Detail view
        </span>
      </div>

      {/* ── Form actions ──────────────────────────── */}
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
          {isSubmitting ? "Creating…" : submitLabel}
        </Button>
      </div>
    </form>
  );
}

export default WorkOrderForm;

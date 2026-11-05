/**
 * @file WorkOrderForm.tsx
 * @description React Hook Form + Zod form for creating or editing a Work Order.
 * Covers all real CreateWorkOrderDto / UpdateWorkOrderDto fields:
 *   title (req), description, priority, workType, categoryId, locationId,
 *   assetIds[], assigneeUserIds[], dueDate, startDate, estimatedHours, estimatedMinutes.
 * Reuses shared FormSelect, EntityCombobox, MultiEntityCombobox, DatePicker.
 * Supports inline "Add New" modals for Category, Location, Asset, and Vendor
 * that preserve all uncommitted form fields and auto-select newly created records.
 * Per rules.md §2: strictly typed, zero 'any'.
 */
"use client";

import React, { useState, useEffect } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, AlertCircle, Clock } from "lucide-react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { FormSelect } from "@/components/shared/FormSelect";
import { EntityCombobox } from "@/components/shared/EntityCombobox";
import { MultiEntityCombobox } from "@/components/shared/MultiEntityCombobox";
import { DatePicker } from "@/components/shared/DatePicker";

// Dropdown entity hooks
import { useCategories } from "@/features/categories/hooks/useCategories";
import { useLocations } from "@/features/locations/hooks/useLocations";
import { useAssets } from "@/features/assets/hooks/useAssets";
import { useUsers } from "@/features/users/hooks/useUsers";
import { useVendors } from "@/features/vendors/hooks/useVendors";
import { useParts } from "@/features/parts/hooks/useParts";

// Quick-create dialogs for Add-and-Return workflow
import { CategoryDialog } from "@/features/categories/components/CategoryDialog";
import { LocationDialog } from "@/features/locations/components/LocationDialog";
import { AssetDialog } from "@/features/assets/components/AssetDialog";
import { VendorDialog } from "@/features/vendors/components/VendorDialog";

import { unwrapArray } from "@/lib/api/unwrap";
import type { Category, CategoryFormValues } from "@/features/categories/types";
import type { Location, LocationFormValues } from "@/features/locations/types";
import type { Asset, AssetFormValues } from "@/features/assets/types";
import type { User } from "@/features/users/types";
import type { Vendor, VendorFormValues } from "@/features/vendors/types";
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
  // Entity data for comboboxes & mutations for quick-create
  const {
    categories,
    isLoading: isLoadingCategories,
    createCategory,
    isCreating: isCreatingCategory,
  } = useCategories();

  const {
    locations,
    isLoading: isLoadingLocations,
    createLocation,
    isCreating: isCreatingLocation,
  } = useLocations();

  const {
    assets,
    isLoading: isLoadingAssets,
    createAsset,
    isCreating: isCreatingAsset,
  } = useAssets();

  const { users, isLoading: isLoadingUsers } = useUsers();

  const {
    vendors,
    isLoading: isLoadingVendors,
    createVendor,
    isCreating: isCreatingVendor,
  } = useVendors();

  const { parts, isLoading: isLoadingParts } = useParts();

  // Quick-create dialog states
  const [categoryDialogOpen, setCategoryDialogOpen] = useState(false);
  const [locationDialogOpen, setLocationDialogOpen] = useState(false);
  const [assetDialogOpen, setAssetDialogOpen] = useState(false);
  const [vendorDialogOpen, setVendorDialogOpen] = useState(false);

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
    setValue,
    getValues,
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

  useEffect(() => {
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

  // ─── Add-and-Return Handlers (Preserves WO Form State) ────
  const handleCategoryCreated = async (values: CategoryFormValues) => {
    try {
      const res = await createCategory(values);
      const newId =
        (res as { data?: { id?: string }; id?: string })?.data?.id ||
        (res as { id?: string })?.id;
      if (newId) {
        setValue("categoryId", newId, { shouldDirty: true, shouldValidate: true });
        toast.success("Category selected");
      }
      setCategoryDialogOpen(false);
    } catch {
      // Toast error handled by hook
    }
  };

  const handleLocationCreated = async (values: LocationFormValues) => {
    try {
      const res = await createLocation({
        name: values.name,
        address: values.address,
        description: values.description,
        parentLocationId: values.parentLocationId ?? undefined,
      });
      const newId =
        (res as { data?: { id?: string }; id?: string })?.data?.id ||
        (res as { id?: string })?.id;
      if (newId) {
        setValue("locationId", newId, { shouldDirty: true, shouldValidate: true });
        toast.success("Location selected");
      }
      setLocationDialogOpen(false);
    } catch {
      // Toast error handled by hook
    }
  };

  const handleAssetCreated = async (values: AssetFormValues) => {
    try {
      const res = await createAsset({
        ...values,
        parentAssetId: values.parentAssetId ?? undefined,
        purchaseCost: values.purchaseCost ? parseFloat(values.purchaseCost) : undefined,
      });
      const newId =
        (res as { data?: { id?: string }; id?: string })?.data?.id ||
        (res as { id?: string })?.id;
      if (newId) {
        const current = getValues("assetIds") || [];
        setValue("assetIds", [...current, newId], { shouldDirty: true, shouldValidate: true });
        toast.success("Asset added to work order");
      }
      setAssetDialogOpen(false);
    } catch {
      // Toast error handled by hook
    }
  };

  const handleVendorCreated = async (values: VendorFormValues) => {
    try {
      const res = await createVendor(values);
      const newId =
        (res as { data?: { id?: string }; id?: string })?.data?.id ||
        (res as { id?: string })?.id;
      if (newId) {
        const current = getValues("vendorIds") || [];
        setValue("vendorIds", [...current, newId], { shouldDirty: true, shouldValidate: true });
        toast.success("Vendor added to work order");
      }
      setVendorDialogOpen(false);
    } catch {
      // Toast error handled by hook
    }
  };

  const onInvalid = (formErrors: typeof errors) => {
    const errorKeys = Object.keys(formErrors);
    if (errorKeys.length > 0) {
      const firstError = formErrors[errorKeys[0] as keyof typeof formErrors];
      const message = firstError?.message || "Please correct the required fields.";
      toast.error(message);
    }
  };

  return (
    <>
      <form
        onSubmit={handleSubmit(onSubmit, onInvalid)}
        noValidate
        className="flex flex-col gap-4"
      >
        {/* ── Form-level Error Summary ─────────────── */}
        {Object.keys(errors).length > 0 && (
          <div
            role="alert"
            className="pointer-events-none rounded-lg border border-danger/30 bg-danger/10 p-3 text-xs text-danger flex flex-col gap-1.5 transition-all duration-150 animate-in fade-in-50"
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
            <p id="wo-title-error" role="alert" className="text-xs text-danger font-medium">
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

        {/* ── Category + Location with Add-New Dropdown Workflows ── */}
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
                emptyText="No categories available"
                clearLabel="None (uncategorized)"
                error={errors.categoryId?.message}
                onAddNew={() => setCategoryDialogOpen(true)}
                addNewLabel="+ Add Category"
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
                emptyText="No locations available"
                clearLabel="None (unassigned)"
                error={errors.locationId?.message}
                onAddNew={() => setLocationDialogOpen(true)}
                addNewLabel="+ Add Location"
              />
            )}
          />
        </div>

        {/* ── Assets (multi) with Add-New Workflow ─────── */}
        <Controller
          name="assetIds"
          control={control}
          render={({ field }) => (
            <MultiEntityCombobox
              id="wo-assets"
              label="Assets / Equipment"
              values={field.value ?? []}
              onChange={field.onChange}
              options={assetOptions}
              disabled={isLoadingAssets}
              placeholder={isLoadingAssets ? "Loading assets..." : "Select equipment or machinery..."}
              searchPlaceholder="Search assets..."
              emptyText="No assets found"
              error={errors.assetIds?.message}
              onAddNew={() => setAssetDialogOpen(true)}
              addNewLabel="+ Add Asset"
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
              label="Assigned Technicians"
              values={field.value ?? []}
              onChange={field.onChange}
              options={userOptions}
              disabled={isLoadingUsers}
              placeholder={isLoadingUsers ? "Loading assignees..." : "Select technicians..."}
              searchPlaceholder="Search technicians by name or email..."
              emptyText="No technicians found."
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
              label="Inventory Parts"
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

        {/* ── Vendors (multi) with Add-New Workflow ───── */}
        <Controller
          name="vendorIds"
          control={control}
          render={({ field }) => (
            <MultiEntityCombobox
              id="wo-vendors"
              label="Vendors & Contractors"
              values={field.value ?? []}
              onChange={field.onChange}
              options={vendorOptions}
              disabled={isLoadingVendors}
              placeholder={isLoadingVendors ? "Loading vendors..." : "Select external vendors or contractors..."}
              searchPlaceholder="Search vendors..."
              emptyText="No vendors found"
              error={errors.vendorIds?.message}
              onAddNew={() => setVendorDialogOpen(true)}
              addNewLabel="+ Add Vendor"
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

        {/* ── Estimated Duration (Grouped with validation) ── */}
        <div className="rounded-lg border border-border/70 bg-card/60 p-3 space-y-2">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-primary shrink-0" />
            <div>
              <label className="text-xs font-semibold text-foreground uppercase tracking-wider block">
                Estimated Duration
              </label>
              <p className="text-[11px] text-muted-foreground">
                Planned labor time required to complete this work order.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-1">
            <div className="space-y-1">
              <label
                htmlFor="wo-est-hours"
                className="block text-xs font-medium text-foreground"
              >
                Hours (hrs)
              </label>
              <Input
                id="wo-est-hours"
                type="number"
                min={0}
                step={1}
                placeholder="0"
                className="font-mono tabular-nums h-8 text-xs"
                aria-invalid={!!errors.estimatedHours}
                {...register("estimatedHours", { valueAsNumber: true })}
              />
              {errors.estimatedHours && (
                <p role="alert" className="text-[11px] text-danger font-medium">
                  {errors.estimatedHours.message}
                </p>
              )}
            </div>
            <div className="space-y-1">
              <label
                htmlFor="wo-est-minutes"
                className="block text-xs font-medium text-foreground"
              >
                Minutes (0–59 mins)
              </label>
              <Input
                id="wo-est-minutes"
                type="number"
                min={0}
                max={59}
                step={1}
                placeholder="0"
                className="font-mono tabular-nums h-8 text-xs"
                aria-invalid={!!errors.estimatedMinutes}
                {...register("estimatedMinutes", { valueAsNumber: true })}
              />
              {errors.estimatedMinutes && (
                <p role="alert" className="text-[11px] text-danger font-medium">
                  {errors.estimatedMinutes.message}
                </p>
              )}
            </div>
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

      {/* ── Quick Create Modals (preserving WO form state) ──── */}
      <CategoryDialog
        open={categoryDialogOpen}
        onOpenChange={setCategoryDialogOpen}
        onSubmit={handleCategoryCreated}
        isSubmitting={isCreatingCategory}
      />
      <LocationDialog
        open={locationDialogOpen}
        onOpenChange={setLocationDialogOpen}
        existingLocations={safeLocations}
        onSubmit={handleLocationCreated}
        isSubmitting={isCreatingLocation}
      />
      <AssetDialog
        open={assetDialogOpen}
        onOpenChange={setAssetDialogOpen}
        categories={categoryOptions}
        locations={locationOptions}
        existingAssets={safeAssets}
        onSubmit={handleAssetCreated}
        isSubmitting={isCreatingAsset}
      />
      <VendorDialog
        open={vendorDialogOpen}
        onOpenChange={setVendorDialogOpen}
        onSubmit={handleVendorCreated}
        isSubmitting={isCreatingVendor}
      />
    </>
  );
}

export default WorkOrderForm;

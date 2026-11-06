"use client";

import React, { useEffect, useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Boxes,
  Zap,
  Gauge,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { FormSelect } from "@/components/shared/FormSelect";
import { EntityCombobox } from "@/components/shared/EntityCombobox";
import { useAssets } from "@/features/assets/hooks/useAssets";
import { useUsers } from "@/features/users/hooks/useUsers";
import type { UpdateMeterDto } from "@/lib/api/generated/model";
import type { Meter } from "../types";

const editMeterSchema = z
  .object({
    name: z.string().min(1, "Name is required").max(255),
    assetId: z.string().nullable().optional(),
    unitOfMeasure: z.string().min(1, "Unit of measure is required").max(50),
    type: z.enum(["MANUAL", "AUTOMATED"]),
    frequency: z.string().max(100).optional(),
    isCumulative: z.boolean(),
    triggerEnabled: z.boolean(),
    triggerCondition: z.enum(["every_n_units", "greater_than", "less_than"]),
    triggerThreshold: z.string().optional(),
    pmTitle: z.string().max(255).optional(),
    pmDescription: z.string().optional(),
    pmPriority: z.enum(["low", "medium", "high", "critical"]),
    pmAssignedToUserId: z.string().nullable().optional(),
  })
  .refine(
    (data) => {
      if (data.triggerEnabled) {
        if (!data.triggerThreshold || isNaN(parseFloat(data.triggerThreshold))) {
          return false;
        }
      }
      return true;
    },
    {
      message: "A numeric trigger threshold is required when PM trigger is enabled",
      path: ["triggerThreshold"],
    }
  )
  .refine(
    (data) => {
      if (data.triggerEnabled) {
        if (!data.pmTitle || data.pmTitle.trim().length === 0) {
          return false;
        }
      }
      return true;
    },
    {
      message: "PM work order title is required when PM trigger is enabled",
      path: ["pmTitle"],
    }
  );

export type EditMeterFormValues = z.infer<typeof editMeterSchema>;

interface EditMeterDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  meter: Meter | null;
  onSubmit: (id: string, dto: UpdateMeterDto) => Promise<void>;
  isSubmitting: boolean;
}

export function EditMeterDialog({
  open,
  onOpenChange,
  meter,
  onSubmit,
  isSubmitting,
}: EditMeterDialogProps) {
  const { assets } = useAssets();
  const { users } = useUsers();
  const [showPmSection, setShowPmSection] = useState(false);

  const {
    register,
    handleSubmit,
    control,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm<EditMeterFormValues>({
    resolver: zodResolver(editMeterSchema),
    defaultValues: {
      name: "",
      assetId: null,
      unitOfMeasure: "",
      type: "MANUAL",
      frequency: "",
      isCumulative: false,
      triggerEnabled: false,
      triggerCondition: "every_n_units",
      triggerThreshold: "",
      pmTitle: "",
      pmDescription: "",
      pmPriority: "medium",
      pmAssignedToUserId: null,
    },
  });

  useEffect(() => {
    if (meter) {
      reset({
        name: meter.name,
        assetId: meter.assetId ?? (meter.asset?.id || null),
        unitOfMeasure: meter.unitOfMeasure,
        type: meter.type === "AUTOMATED" ? "AUTOMATED" : "MANUAL",
        frequency: meter.frequency || "",
        isCumulative: Boolean(meter.isCumulative),
        triggerEnabled: Boolean(meter.triggerEnabled),
        triggerCondition:
          (meter.triggerCondition as "every_n_units" | "greater_than" | "less_than") ||
          "every_n_units",
        triggerThreshold:
          meter.triggerThreshold != null ? String(meter.triggerThreshold) : "",
        pmTitle: meter.pmTitle || "",
        pmDescription: meter.pmDescription || "",
        pmPriority:
          (meter.pmPriority as "low" | "medium" | "high" | "critical") || "medium",
        pmAssignedToUserId: meter.pmAssignedToUserId || null,
      });
      setShowPmSection(Boolean(meter.triggerEnabled));
    }
  }, [meter, reset]);

  const triggerEnabled = watch("triggerEnabled");
  const triggerCondition = watch("triggerCondition");
  const typeVal = watch("type");
  const priorityVal = watch("pmPriority");

  const assetOptions = assets.map((a) => ({
    id: a.id,
    name: `${a.name} (${a.assetTag})`,
  }));

  const userOptions = users.map((u) => ({
    id: u.id,
    name: `${u.firstName} ${u.lastName} (${u.email})`,
  }));

  const handleFormSubmit = async (values: EditMeterFormValues) => {
    if (!meter) return;

    const dto: UpdateMeterDto = {
      name: values.name.trim(),
      unitOfMeasure: values.unitOfMeasure.trim(),
      type: values.type,
      assetId: values.assetId ? values.assetId : null,
      frequency: values.frequency?.trim() || null,
      isCumulative: values.isCumulative,
      triggerEnabled: values.triggerEnabled,
    };

    if (values.triggerEnabled) {
      dto.triggerCondition = values.triggerCondition;
      dto.triggerThreshold = values.triggerThreshold
        ? parseFloat(values.triggerThreshold)
        : null;
      dto.pmTitle = values.pmTitle?.trim() || null;
      dto.pmDescription = values.pmDescription?.trim() || null;
      dto.pmPriority = values.pmPriority;
      dto.pmAssignedToUserId = values.pmAssignedToUserId || null;
    } else {
      dto.triggerCondition = null;
      dto.triggerThreshold = null;
      dto.pmTitle = null;
      dto.pmDescription = null;
      dto.pmPriority = null;
      dto.pmAssignedToUserId = null;
    }

    await onSubmit(meter.id, dto);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
              <Gauge className="h-4 w-4" />
            </div>
            <div>
              <DialogTitle>Edit Meter & PM Rules</DialogTitle>
              <DialogDescription>
                Update meter configuration, bound equipment, and condition-based PM triggers.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4 pt-2">
          {/* Meter Name */}
          <div className="space-y-1.5 text-left">
            <label className="text-xs font-medium text-foreground">
              Meter Name <span className="text-destructive">*</span>
            </label>
            <Input
              {...register("name")}
              placeholder="e.g. Carrier Chiller #1 Operating Hours"
              disabled={isSubmitting}
            />
            {errors.name && (
              <p className="text-xs text-destructive">{errors.name.message}</p>
            )}
          </div>

          {/* Equipment Linkage */}
          <div className="space-y-1.5 text-left">
            <label className="text-xs font-medium text-foreground flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Boxes className="w-3.5 h-3.5 text-primary" />
                Monitored Machine / Equipment
              </span>
              <span className="text-[10px] text-muted-foreground">Database FK</span>
            </label>
            <Controller
              name="assetId"
              control={control}
              render={({ field }) => (
                <EntityCombobox
                  id="edit-meter-asset-selector"
                  placeholder="Select machine to link this meter to..."
                  searchPlaceholder="Search machine by name or tag..."
                  emptyText="No equipment found."
                  clearLabel="No machine linked"
                  value={field.value || null}
                  onChange={(val) => field.onChange(val || null)}
                  options={assetOptions}
                  disabled={isSubmitting}
                />
              )}
            />
            <p className="text-[11px] text-muted-foreground">
              Associate meter with physical equipment to automatically include asset context in triggered Work Orders.
            </p>
          </div>

          {/* Unit and Type */}
          <div className="grid grid-cols-2 gap-3 text-left">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-foreground">
                Unit of Measure <span className="text-destructive">*</span>
              </label>
              <Input
                {...register("unitOfMeasure")}
                placeholder="e.g. Hours, PSI, °C, RPM, Bar"
                disabled={isSubmitting}
                maxLength={50}
              />
              {errors.unitOfMeasure && (
                <p className="text-xs text-destructive">
                  {errors.unitOfMeasure.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-foreground">Meter Type</label>
              <FormSelect
                value={typeVal}
                onValueChange={(val) =>
                  setValue("type", val as "MANUAL" | "AUTOMATED")
                }
                options={[
                  { value: "MANUAL", label: "Manual (Technician Entered)" },
                  { value: "AUTOMATED", label: "Automated (IoT / SCADA)" },
                ]}
                disabled={isSubmitting}
              />
            </div>
          </div>

          {/* Reading Frequency */}
          <div className="space-y-1.5 text-left">
            <label className="text-xs font-medium text-foreground">
              Inspection / Reading Frequency
            </label>
            <Input
              {...register("frequency")}
              placeholder="e.g. Daily shift round, Weekly, Every 250 Hours"
              disabled={isSubmitting}
              maxLength={100}
            />
          </div>

          {/* Cumulative Checkbox */}
          <div className="flex items-center gap-2 pt-1 text-left">
            <input
              type="checkbox"
              id="editIsCumulative"
              {...register("isCumulative")}
              disabled={isSubmitting}
              className="h-4 w-4 rounded border-border text-primary focus:ring-primary/20"
            />
            <label
              htmlFor="editIsCumulative"
              className="text-xs cursor-pointer select-none text-foreground"
            >
              Cumulative Odometer (reading values strictly increase over time)
            </label>
          </div>

          {/* Condition-Based PM Accordion */}
          <div className="border border-border/80 rounded-xl overflow-hidden bg-card mt-3">
            <button
              type="button"
              onClick={() => {
                setShowPmSection((prev) => !prev);
                if (!triggerEnabled && !showPmSection) {
                  setValue("triggerEnabled", true);
                }
              }}
              className="w-full flex items-center justify-between p-3 bg-muted/30 hover:bg-muted/50 transition-colors text-left"
            >
              <div className="flex items-center gap-2">
                <div className="h-6 w-6 rounded-md bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                  <Zap className="h-3.5 w-3.5" />
                </div>
                <div>
                  <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                    Condition-Based PM Trigger
                    {triggerEnabled && (
                      <span className="text-[10px] font-medium bg-amber-500/15 text-amber-700 dark:text-amber-300 px-1.5 py-0.5 rounded-full border border-amber-500/20">
                        Active
                      </span>
                    )}
                  </span>
                  <p className="text-[11px] text-muted-foreground">
                    Automatically generate a Work Order when readings breach a set threshold.
                  </p>
                </div>
              </div>
              {showPmSection ? (
                <ChevronUp className="h-4 w-4 text-muted-foreground" />
              ) : (
                <ChevronDown className="h-4 w-4 text-muted-foreground" />
              )}
            </button>

            {(showPmSection || triggerEnabled) && (
              <div className="p-3.5 space-y-3.5 border-t border-border/60 bg-muted/10">
                {/* Enable Switch */}
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="editTriggerEnabled"
                    className="text-xs font-medium text-foreground cursor-pointer"
                  >
                    Enable Automatic PM Generation
                  </label>
                  <Controller
                    name="triggerEnabled"
                    control={control}
                    render={({ field }) => (
                      <Switch
                        id="editTriggerEnabled"
                        checked={field.value}
                        onCheckedChange={field.onChange}
                        disabled={isSubmitting}
                      />
                    )}
                  />
                </div>

                {triggerEnabled && (
                  <div className="space-y-3 pt-1 border-t border-dashed border-border/60">
                    {/* Trigger Condition & Threshold */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left">
                      <div className="space-y-1.5">
                        <label className="text-xs font-medium text-foreground">
                          Trigger Condition <span className="text-destructive">*</span>
                        </label>
                        <FormSelect
                          value={triggerCondition}
                          onValueChange={(val) =>
                            setValue(
                              "triggerCondition",
                              val as "every_n_units" | "greater_than" | "less_than"
                            )
                          }
                          options={[
                            {
                              value: "every_n_units",
                              label: "Every N Units (Usage interval)",
                            },
                            {
                              value: "greater_than",
                              label: "Threshold Exceeded (Reading > X)",
                            },
                            {
                              value: "less_than",
                              label: "Fallen Below (Reading < X)",
                            },
                          ]}
                          disabled={isSubmitting}
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-medium text-foreground">
                          Trigger Threshold <span className="text-destructive">*</span>
                        </label>
                        <Input
                          {...register("triggerThreshold")}
                          type="number"
                          step="any"
                          placeholder={
                            triggerCondition === "every_n_units"
                              ? "e.g. 500 (every 500 hrs)"
                              : triggerCondition === "greater_than"
                              ? "e.g. 85 (above 85 °C)"
                              : "e.g. 25 (below 25 PSI)"
                          }
                          disabled={isSubmitting}
                        />
                        {errors.triggerThreshold && (
                          <p className="text-xs text-destructive">
                            {errors.triggerThreshold.message}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* PM Work Order Title */}
                    <div className="space-y-1.5 text-left">
                      <label className="text-xs font-medium text-foreground">
                        Generated Work Order Title <span className="text-destructive">*</span>
                      </label>
                      <Input
                        {...register("pmTitle")}
                        placeholder="e.g. 500-Hour Chiller Oil & Filter Overhaul"
                        disabled={isSubmitting}
                      />
                      {errors.pmTitle && (
                        <p className="text-xs text-destructive">
                          {errors.pmTitle.message}
                        </p>
                      )}
                    </div>

                    {/* PM Priority & Assignee */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left">
                      <div className="space-y-1.5">
                        <label className="text-xs font-medium text-foreground">
                          Priority
                        </label>
                        <FormSelect
                          value={priorityVal}
                          onValueChange={(val) =>
                            setValue(
                              "pmPriority",
                              val as "low" | "medium" | "high" | "critical"
                            )
                          }
                          options={[
                            { value: "low", label: "Low Priority" },
                            { value: "medium", label: "Medium Priority" },
                            { value: "high", label: "High Priority" },
                            { value: "critical", label: "Critical Priority" },
                          ]}
                          disabled={isSubmitting}
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-medium text-foreground">
                          Assigned Technician
                        </label>
                        <Controller
                          name="pmAssignedToUserId"
                          control={control}
                          render={({ field }) => (
                            <EntityCombobox
                              id="edit-pm-assignee-selector"
                              placeholder="Select technician to auto-assign..."
                              searchPlaceholder="Search technician..."
                              emptyText="No technicians found."
                              clearLabel="Unassigned"
                              value={field.value || null}
                              onChange={(val) => field.onChange(val || null)}
                              options={userOptions}
                              disabled={isSubmitting}
                            />
                          )}
                        />
                      </div>
                    </div>

                    {/* PM Work Order Instructions */}
                    <div className="space-y-1.5 text-left">
                      <label className="text-xs font-medium text-foreground">
                        Maintenance Instructions / SOP Checklist
                      </label>
                      <Textarea
                        {...register("pmDescription")}
                        placeholder="1. Lock out / tag out unit&#10;2. Drain and replace compressor lubrication oil&#10;3. Replace oil filter element and verify seal&#10;4. Inspect belts and clean condenser coils"
                        rows={3}
                        disabled={isSubmitting}
                        className="text-xs font-mono"
                      />
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={isSubmitting}>
              {isSubmitting ? "Saving…" : "Save Changes"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
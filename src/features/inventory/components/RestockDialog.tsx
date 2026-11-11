/**
 * @file RestockDialog.tsx
 * @description Dialog modal for restocking parts inventory with live balance preview,
 * location stock display, PO/reference tracking, unit cost adjustment, and quick-add chips.
 *
 * Implements the core Work Order -> Inventory Restock loop:
 * - Select part (searchable EntityCombobox or preselected)
 * - Select warehouse location with current stock visibility
 * - Quantity stepper + quick-add chips (+5, +10, +25, +50, +100)
 * - Unit cost & PO reference for the stock ledger
 * - Live balance preview calculation
 * - Fully accessible, strictly typed, zero 'any'
 */
"use client";

import React, { useState, useMemo, useEffect } from "react";
import { useForm, Controller, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  PackagePlus,
  AlertCircle,
  Loader2,
  DollarSign,
  Hash,
  ArrowRight,
  TrendingUp,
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
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { EntityCombobox, type EntityOption } from "@/components/shared/EntityCombobox";
import { FormSelect, type FormSelectOption } from "@/components/shared/FormSelect";
import { useInventory } from "../hooks/useInventory";
import type { Part } from "@/features/parts/types";
import { toast } from "sonner";

export interface RestockDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  preselectedPart?: Part | null;
  parts: Part[];
  locations: Array<{ id: string; name: string }>;
  onSuccess?: () => void;
}

const restockSchema = z.object({
  partId: z.string().min(1, "Please select a part to restock"),
  locationId: z.string().min(1, "Please select a warehouse location"),
  quantity: z
    .number()
    .or(z.nan())
    .refine((v) => !isNaN(v), { message: "Quantity is required" })
    .refine((v) => isNaN(v) || v > 0, { message: "Restock quantity must be greater than 0" }),
  unitCost: z
    .number()
    .or(z.nan())
    .optional()
    .refine((v) => v === undefined || isNaN(v) || v >= 0, {
      message: "Unit cost must be a positive number",
    }),
  referenceId: z.string().max(100, "Reference ID cannot exceed 100 characters").optional(),
  notes: z.string().max(500, "Notes cannot exceed 500 characters").optional(),
});

type RestockFormValues = z.infer<typeof restockSchema>;

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

const QUICK_ADD_AMOUNTS = [5, 10, 25, 50, 100];

export function RestockDialog({
  open,
  onOpenChange,
  preselectedPart,
  parts,
  locations,
  onSuccess,
}: RestockDialogProps) {
  const { adjustInventory, isAdjusting } = useInventory();
  const [formError, setFormError] = useState<string | null>(null);

  const initialPartId = preselectedPart?.id || "";
  const initialCost = preselectedPart ? Number(preselectedPart.costPerUnit) || 0 : undefined;

  const {
    register,
    control,
    handleSubmit,
    setValue,
    reset,
    formState: { errors },
  } = useForm<RestockFormValues>({
    resolver: zodResolver(restockSchema),
    defaultValues: {
      partId: initialPartId,
      locationId: "",
      quantity: 10,
      unitCost: initialCost,
      referenceId: "",
      notes: "",
    },
  });

  const selectedPartId = useWatch({ control, name: "partId" });
  const selectedLocationId = useWatch({ control, name: "locationId" });
  const watchedQuantity = useWatch({ control, name: "quantity" });
  const watchedUnitCost = useWatch({ control, name: "unitCost" });

  // Currently selected part
  const selectedPart = useMemo(() => {
    if (preselectedPart && preselectedPart.id === selectedPartId) {
      return preselectedPart;
    }
    return parts.find((p) => p.id === selectedPartId) ?? null;
  }, [parts, preselectedPart, selectedPartId]);

  // Sync default unitCost & location when selectedPart changes
  useEffect(() => {
    if (selectedPart) {
      if (selectedPart.costPerUnit !== undefined && selectedPart.costPerUnit !== null) {
        setValue("unitCost", Number(selectedPart.costPerUnit));
      }
      // If part has inventories, pre-select first location if none selected
      if (selectedPart.inventories && selectedPart.inventories.length > 0 && !selectedLocationId) {
        setValue("locationId", selectedPart.inventories[0].locationId);
      } else if (locations.length > 0 && !selectedLocationId) {
        setValue("locationId", locations[0].id);
      }
    }
  }, [selectedPart, selectedLocationId, setValue, locations]);

  // When preselectedPart changes from parent
  useEffect(() => {
    if (preselectedPart) {
      setValue("partId", preselectedPart.id);
      if (preselectedPart.costPerUnit !== undefined) {
        setValue("unitCost", Number(preselectedPart.costPerUnit));
      }
      if (preselectedPart.inventories && preselectedPart.inventories.length > 0) {
        setValue("locationId", preselectedPart.inventories[0].locationId);
      }
    }
  }, [preselectedPart, setValue]);

  // Options for EntityCombobox part picker
  const partOptions: EntityOption[] = useMemo(() => {
    return parts.map((p) => {
      const totalStock = Number(p.quantityOnHand) || 0;
      return {
        id: p.id,
        name: p.name,
        subtitle: p.sku ? `SKU: ${p.sku}` : undefined,
        badge: `${totalStock} ${p.unitOfMeasure || "pcs"} in stock`,
      };
    });
  }, [parts]);

  // Current stock at selected location
  const currentStockAtLocation = useMemo(() => {
    if (!selectedPart || !selectedLocationId) return 0;
    const inv = selectedPart.inventories?.find((i) => i.locationId === selectedLocationId);
    return inv ? Number(inv.quantityOnHand) || 0 : 0;
  }, [selectedPart, selectedLocationId]);

  // New stock calculation
  const restockQty = Number(watchedQuantity) || 0;
  const newStockAtLocation = currentStockAtLocation + (restockQty > 0 ? restockQty : 0);

  // Total restock value calculation
  const unitPrice = Number(watchedUnitCost) || 0;
  const totalValue = restockQty > 0 ? restockQty * unitPrice : 0;

  // Options for FormSelect location picker
  const locationOptions: FormSelectOption[] = useMemo(() => {
    return locations.map((loc) => {
      const inv = selectedPart?.inventories?.find((i) => i.locationId === loc.id);
      const stock = inv ? Number(inv.quantityOnHand) || 0 : 0;
      const unit = selectedPart?.unitOfMeasure || "pcs";
      return {
        value: loc.id,
        label: `${loc.name} (${stock} ${unit} currently)`,
      };
    });
  }, [locations, selectedPart]);

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      setTimeout(() => {
        reset();
        setFormError(null);
      }, 150);
    }
    onOpenChange(nextOpen);
  };

  const handleQuickAdd = (amount: number) => {
    const current = Number(watchedQuantity) || 0;
    setValue("quantity", current + amount, { shouldValidate: true });
  };

  const onSubmit = async (values: RestockFormValues) => {
    setFormError(null);
    try {
      await adjustInventory(values.partId, {
        locationId: values.locationId,
        quantity: values.quantity,
        type: "receipt",
        unitCost: values.unitCost !== undefined && !isNaN(values.unitCost) ? values.unitCost : undefined,
        referenceId: values.referenceId?.trim() || undefined,
        notes: values.notes?.trim() || undefined,
      });

      toast.success(
        `Successfully received ${values.quantity} ${selectedPart?.unitOfMeasure || "units"} of ${selectedPart?.name || "part"}. New stock: ${newStockAtLocation}`
      );
      onSuccess?.();
      handleOpenChange(false);
    } catch (err: unknown) {
      let msg = "Failed to restock inventory";
      if (err instanceof Error && err.message) {
        msg = err.message;
      }
      if (typeof err === "object" && err !== null) {
        const errObj = err as {
          response?: { data?: { message?: string | string[]; error?: string } };
          message?: string;
        };
        const backendMsg = errObj.response?.data?.message;
        if (typeof backendMsg === "string") {
          msg = backendMsg;
        } else if (Array.isArray(backendMsg) && backendMsg.length > 0) {
          msg = backendMsg.join(", ");
        }
      }
      setFormError(msg);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        data-testid="restock-dialog"
        className="sm:max-w-lg"
        aria-describedby="restock-dialog-desc"
      >
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <PackagePlus className="w-5 h-5 text-primary" aria-hidden="true" />
            <span>Restock Parts Inventory</span>
          </DialogTitle>
          <DialogDescription id="restock-dialog-desc" className="text-xs text-muted-foreground">
            Receive incoming parts stock, log purchase references, and update warehouse stock balances.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4 pt-1">
          {formError && (
            <div
              role="alert"
              className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive flex items-start gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{formError}</span>
            </div>
          )}

          {/* Part Picker */}
          {preselectedPart ? (
            <div className="space-y-1.5 text-left">
              <Label className="text-xs font-medium">Part</Label>
              <div className="p-2.5 rounded-lg border border-border/70 bg-muted/30 flex items-center justify-between">
                <div>
                  <div className="text-sm font-medium text-foreground">{preselectedPart.name}</div>
                  {preselectedPart.sku && (
                    <div className="text-xs font-mono text-muted-foreground">
                      SKU: {preselectedPart.sku}
                    </div>
                  )}
                </div>
                <div className="text-xs font-mono tabular-nums bg-background px-2.5 py-1 rounded-md border border-border/60">
                  {Number(preselectedPart.quantityOnHand).toLocaleString()}{" "}
                  {preselectedPart.unitOfMeasure || "pcs"} total
                </div>
              </div>
            </div>
          ) : (
            <Controller
              name="partId"
              control={control}
              render={({ field }) => (
                <EntityCombobox
                  id="restock-part-select"
                  label="Part"
                  required
                  disabled={isAdjusting}
                  placeholder="Select part to restock..."
                  searchPlaceholder="Search by part name or SKU..."
                  emptyText="No matching parts found."
                  value={field.value}
                  onChange={(val) => {
                    field.onChange(val || "");
                  }}
                  options={partOptions}
                  error={errors.partId?.message}
                />
              )}
            />
          )}

          {/* Warehouse Location Picker */}
          <Controller
            name="locationId"
            control={control}
            render={({ field }) => (
              <FormSelect
                id="restock-location-select"
                label="Destination location"
                required
                disabled={isAdjusting}
                placeholder="Select receiving location..."
                options={locationOptions}
                value={field.value}
                onValueChange={field.onChange}
                error={errors.locationId?.message}
              />
            )}
          />

          {/* Quantity Stepper & Quick Add Chips */}
          <div className="space-y-2 text-left">
            <div className="flex items-center justify-between">
              <Label htmlFor="restock-qty" className="text-xs font-medium flex items-center gap-1">
                <span>Quantity received</span>
                <span className="text-destructive">*</span>
              </Label>
              <div className="flex items-center gap-1">
                {QUICK_ADD_AMOUNTS.map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => handleQuickAdd(amt)}
                    disabled={isAdjusting}
                    className="px-1.5 py-0.5 text-[10px] font-mono font-medium rounded border border-border/80 bg-background hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
                  >
                    +{amt}
                  </button>
                ))}
              </div>
            </div>
            <Input
              id="restock-qty"
              data-testid="restock-quantity-input"
              type="number"
              step="1"
              min="1"
              disabled={isAdjusting}
              {...register("quantity", { valueAsNumber: true })}
              placeholder="e.g. 25"
              className="h-8 text-xs font-mono tabular-nums"
              aria-invalid={Boolean(errors.quantity)}
            />
            {errors.quantity && (
              <p className="text-xs text-destructive">{errors.quantity.message}</p>
            )}
          </div>

          {/* Unit Cost & PO Reference Grid */}
          <div className="grid grid-cols-2 gap-3 text-left">
            <div className="space-y-1.5">
              <Label htmlFor="restock-unit-cost" className="text-xs font-medium flex items-center gap-1">
                <DollarSign className="w-3 h-3 text-muted-foreground" />
                <span>Unit purchase cost</span>
              </Label>
              <Input
                id="restock-unit-cost"
                data-testid="restock-cost-input"
                type="number"
                step="0.01"
                min="0"
                disabled={isAdjusting}
                {...register("unitCost", { valueAsNumber: true })}
                placeholder="0.00"
                className="h-8 text-xs font-mono tabular-nums"
                aria-invalid={Boolean(errors.unitCost)}
              />
              {errors.unitCost && (
                <p className="text-xs text-destructive">{errors.unitCost.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="restock-reference" className="text-xs font-medium flex items-center gap-1">
                <Hash className="w-3 h-3 text-muted-foreground" />
                <span>PO / Slip reference</span>
              </Label>
              <Input
                id="restock-reference"
                data-testid="restock-reference-input"
                type="text"
                disabled={isAdjusting}
                {...register("referenceId")}
                placeholder="e.g. PO-2026-089"
                className="h-8 text-xs font-mono"
                aria-invalid={Boolean(errors.referenceId)}
              />
              {errors.referenceId && (
                <p className="text-xs text-destructive">{errors.referenceId.message}</p>
              )}
            </div>
          </div>

          {/* Live Balance Preview Box */}
          {selectedLocationId && (
            <div
              data-testid="restock-preview-box"
              className="rounded-lg border border-primary/20 bg-primary/5 p-3 space-y-2 text-xs"
            >
              <div className="flex items-center justify-between text-muted-foreground text-[11px] font-medium uppercase tracking-wider">
                <span className="flex items-center gap-1 text-primary">
                  <TrendingUp className="w-3.5 h-3.5" />
                  Stock Balance Preview
                </span>
                {totalValue > 0 && (
                  <span className="font-mono text-foreground font-semibold">
                    Total Value: {formatCurrency(totalValue)}
                  </span>
                )}
              </div>

              <div className="flex items-center justify-between pt-1 font-mono tabular-nums">
                <div className="text-left">
                  <div className="text-[10px] text-muted-foreground">Current Stock</div>
                  <div className="text-sm font-semibold text-foreground">
                    {currentStockAtLocation} {selectedPart?.unitOfMeasure || "pcs"}
                  </div>
                </div>

                <div className="text-muted-foreground flex items-center gap-1 text-xs">
                  <span className="text-primary font-bold">+{restockQty}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </div>

                <div className="text-right">
                  <div className="text-[10px] text-muted-foreground">New Balance</div>
                  <div className="text-sm font-bold text-primary">
                    {newStockAtLocation} {selectedPart?.unitOfMeasure || "pcs"}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Notes / Reason */}
          <div className="space-y-1.5 text-left">
            <Label htmlFor="restock-notes" className="text-xs font-medium flex items-center justify-between">
              <span>Receipt notes (optional)</span>
              <span className="text-[10px] text-muted-foreground">max 500 chars</span>
            </Label>
            <Textarea
              id="restock-notes"
              data-testid="restock-notes-input"
              placeholder="e.g. Received shipment from supplier. Packaging inspected and intact."
              {...register("notes")}
              disabled={isAdjusting}
              className="min-h-[55px] text-xs resize-none"
            />
          </div>

          <DialogFooter className="gap-2 pt-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => handleOpenChange(false)}
              disabled={isAdjusting}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              size="sm"
              data-testid="submit-restock-btn"
              disabled={isAdjusting || !selectedPartId || !selectedLocationId || restockQty <= 0}
              className="min-w-[120px]"
            >
              {isAdjusting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" aria-hidden="true" />
                  Receiving…
                </>
              ) : (
                "Confirm receipt"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default RestockDialog;


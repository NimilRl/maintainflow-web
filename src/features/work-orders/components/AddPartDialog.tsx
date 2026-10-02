/**
 * @file AddPartDialog.tsx
 * @description Modal dialog for consuming an inventory part onto a Work Order.
 *
 * Requirements:
 * - Select part via searchable EntityCombobox (name, SKU, total stock).
 * - Location select: lists only locations from selectedPart.inventories where quantityOnHand > 0.
 * - Quantity input: numeric > 0, max = stock at selected location.
 * - Read-only price preview: "${quantity} × ${costPerUnit} = ${total} (price from inventory)".
 * - Notes textarea (optional, max 500).
 * - Visible validation: onInvalid + banner alert + field errors.
 * - Calls useConsumePart mutation hook.
 * - Success toast shows remaining stock. 409/404/403 backend messages handled safely.
 * - Strictly typed, zero 'any', WCAG AA accessible, dark mode compatible.
 */
"use client";

import React, { useState, useMemo, useEffect } from "react";
import { useForm, Controller, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Package, AlertCircle, Loader2 } from "lucide-react";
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
import { useParts } from "@/features/parts/hooks/useParts";
import { useConsumePart } from "../hooks/useConsumePart";

export interface AddPartDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  workOrderId: string;
  onSuccess?: () => void;
}

const addPartSchema = z.object({
  partId: z.string().min(1, "Please select a part"),
  locationId: z.string().min(1, "Please select a location with available stock"),
  quantity: z
    .number()
    .or(z.nan())
    .refine((v) => !isNaN(v), { message: "Quantity is required" })
    .refine((v) => isNaN(v) || v > 0, { message: "Quantity must be greater than 0" }),
  notes: z.string().max(500, "Notes cannot exceed 500 characters").optional(),
});

type AddPartFormValues = z.infer<typeof addPartSchema>;

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function AddPartDialog({
  open,
  onOpenChange,
  workOrderId,
  onSuccess,
}: AddPartDialogProps) {
  const { parts, isLoading: isLoadingParts } = useParts();
  const { consumePart, isConsuming } = useConsumePart(workOrderId);
  const [formBannerError, setFormBannerError] = useState<string | null>(null);

  const {
    register,
    control,
    handleSubmit,
    setValue,
    reset,
    formState: { errors },
  } = useForm<AddPartFormValues>({
    resolver: zodResolver(addPartSchema),
    defaultValues: {
      partId: "",
      locationId: "",
      quantity: 1,
      notes: "",
    },
  });

  const selectedPartId = useWatch({ control, name: "partId" });
  const selectedLocationId = useWatch({ control, name: "locationId" });
  const watchedQuantity = useWatch({ control, name: "quantity" });

  // Find currently selected part
  const selectedPart = useMemo(
    () => parts.find((p) => p.id === selectedPartId) ?? null,
    [parts, selectedPartId]
  );

  // Available inventory locations with positive stock for selected part
  const availableInventories = useMemo(() => {
    if (!selectedPart?.inventories) return [];
    return selectedPart.inventories.filter((inv) => Number(inv.quantityOnHand) > 0);
  }, [selectedPart]);

  // Selected inventory item for the chosen location
  const selectedInventory = useMemo(
    () => availableInventories.find((inv) => inv.locationId === selectedLocationId) ?? null,
    [availableInventories, selectedLocationId]
  );

  // Maximum stock available at chosen location
  const maxStock = useMemo(() => {
    if (!selectedInventory) return 0;
    return Number(selectedInventory.quantityOnHand) || 0;
  }, [selectedInventory]);

  // Unit price from part
  const costPerUnit = useMemo(() => {
    if (!selectedPart) return 0;
    return Number(selectedPart.costPerUnit) || 0;
  }, [selectedPart]);

  // Total price calculation
  const totalAmount = useMemo(() => {
    const q = Number(watchedQuantity);
    if (isNaN(q) || q <= 0) return 0;
    return q * costPerUnit;
  }, [watchedQuantity, costPerUnit]);

  // Auto-select location if only 1 location has stock
  useEffect(() => {
    if (availableInventories.length === 1 && !selectedLocationId) {
      setValue("locationId", availableInventories[0].locationId, { shouldValidate: true });
    }
  }, [availableInventories, selectedLocationId, setValue]);

  // Options for EntityCombobox part picker
  const partOptions: EntityOption[] = useMemo(() => {
    return parts.map((p) => {
      const totalStock = Number(p.quantityOnHand) || 0;
      return {
        id: p.id,
        name: p.name,
        subtitle: p.sku ? `SKU: ${p.sku}` : undefined,
        badge: `${totalStock} ${p.unitOfMeasure || "pcs"}`,
      };
    });
  }, [parts]);

  // Options for FormSelect location picker
  const locationOptions: FormSelectOption[] = useMemo(() => {
    return availableInventories.map((inv) => ({
      value: inv.locationId,
      label: `${inv.location?.name || "Location"} (${inv.quantityOnHand} ${selectedPart?.unitOfMeasure || "pcs"} available)`,
    }));
  }, [availableInventories, selectedPart]);

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      setTimeout(() => {
        reset();
        setFormBannerError(null);
      }, 150);
    }
    onOpenChange(nextOpen);
  };

  const onSubmit = async (values: AddPartFormValues) => {
    setFormBannerError(null);

    // Quantity vs stock validation
    if (maxStock > 0 && values.quantity > maxStock) {
      setFormBannerError(
        `Quantity (${values.quantity}) exceeds available stock at this location (${maxStock} ${selectedPart?.unitOfMeasure || "pcs"}).`
      );
      return;
    }

    try {
      await consumePart({
        partId: values.partId,
        locationId: values.locationId,
        quantity: values.quantity,
        notes: values.notes?.trim() || undefined,
      });

      onSuccess?.();
      handleOpenChange(false);
    } catch (err: unknown) {
      // Backend error message extraction
      let msg = "Failed to add part to work order";
      if (err instanceof Error && err.message) {
        msg = err.message;
      }
      if (typeof err === "object" && err !== null) {
        const errObj = err as {
          response?: { data?: { message?: string | string[]; error?: string | { message?: string } } };
          message?: string;
        };
        const backendMsg = errObj.response?.data?.message;
        if (typeof backendMsg === "string") {
          msg = backendMsg;
        } else if (Array.isArray(backendMsg) && backendMsg.length > 0) {
          msg = backendMsg.join(", ");
        } else if (typeof errObj.response?.data?.error === "object" && errObj.response?.data?.error?.message) {
          msg = errObj.response.data.error.message;
        } else if (typeof errObj.response?.data?.error === "string") {
          msg = errObj.response.data.error;
        }
      }
      setFormBannerError(msg);
    }
  };

  const onInvalid = () => {
    setFormBannerError("Please fill out all required fields with valid values before submitting.");
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        data-testid="add-part-dialog"
        className="sm:max-w-lg"
        aria-describedby="add-part-desc"
      >
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Package className="w-4 h-4 text-primary" aria-hidden="true" />
            <span>Add part to work order</span>
          </DialogTitle>
          <DialogDescription id="add-part-desc" className="text-xs text-muted-foreground">
            Consume inventory parts onto this work order. Stock is decremented immediately and cost is logged.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit, onInvalid)} noValidate className="space-y-4 pt-1">
          {/* Form Banner Error */}
          {formBannerError && (
            <div
              role="alert"
              className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive flex items-start gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{formBannerError}</span>
            </div>
          )}

          {/* Part Selection */}
          <Controller
            name="partId"
            control={control}
            render={({ field }) => (
              <EntityCombobox
                id="part-select"
                label="Part"
                required
                disabled={isConsuming || isLoadingParts}
                placeholder={isLoadingParts ? "Loading parts..." : "Select an inventory part..."}
                searchPlaceholder="Search parts by name or SKU..."
                emptyText="No inventory parts found."
                value={field.value}
                onChange={(val) => {
                  field.onChange(val || "");
                  // Reset location selection when part changes
                  setValue("locationId", "");
                }}
                options={partOptions}
                error={errors.partId?.message}
              />
            )}
          />

          {/* Location Selection */}
          {selectedPartId && (
            <div>
              {availableInventories.length === 0 ? (
                <div className="rounded-md border border-warning/30 bg-warning/10 p-3 text-xs text-warning flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>This part has no available stock in any location.</span>
                </div>
              ) : (
                <Controller
                  name="locationId"
                  control={control}
                  render={({ field }) => (
                    <FormSelect
                      id="location-select"
                      label="Location"
                      required
                      disabled={isConsuming}
                      placeholder="Select a location..."
                      options={locationOptions}
                      value={field.value}
                      onValueChange={field.onChange}
                      error={errors.locationId?.message}
                    />
                  )}
                />
              )}
            </div>
          )}

          {/* Quantity Input */}
          <div className="space-y-1.5 text-left">
            <div className="flex items-center justify-between">
              <Label htmlFor="part-quantity" className="text-xs font-medium flex items-center gap-1">
                <span>Quantity</span>
                <span className="text-destructive">*</span>
              </Label>
              {selectedInventory && (
                <span className="text-[11px] font-mono text-muted-foreground">
                  Available: {maxStock} {selectedPart?.unitOfMeasure || "pcs"}
                </span>
              )}
            </div>
            <Input
              id="part-quantity"
              data-testid="quantity-input"
              type="number"
              step="1"
              min="1"
              max={maxStock > 0 ? maxStock : undefined}
              defaultValue={1}
              disabled={isConsuming || !selectedPartId}
              {...register("quantity", { valueAsNumber: true })}
              placeholder="1"
              className="h-8 text-xs font-mono tabular-nums"
              aria-invalid={!!errors.quantity}
            />
            {errors.quantity && (
              <p className="text-xs text-destructive">{errors.quantity.message}</p>
            )}
          </div>

          {/* Read-only Price Preview */}
          {selectedPart && (
            <div
              data-testid="cost-preview-box"
              className="rounded-lg border border-border/60 bg-muted/40 p-3 space-y-1 text-xs"
            >
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Cost preview</span>
                <span className="font-mono tabular-nums font-semibold text-foreground">
                  {formatCurrency(totalAmount)}
                </span>
              </div>
              <p className="font-mono tabular-nums text-muted-foreground text-[11px]">
                {watchedQuantity || 0} × {formatCurrency(costPerUnit)} = {formatCurrency(totalAmount)} (price from inventory)
              </p>
            </div>
          )}

          {/* Optional Notes */}
          <div className="space-y-1.5 text-left">
            <Label htmlFor="part-notes" className="text-xs font-medium flex items-center justify-between">
              <span>Notes (optional)</span>
              <span className="text-[10px] text-muted-foreground">max 500 chars</span>
            </Label>
            <Textarea
              id="part-notes"
              data-testid="notes-input"
              placeholder="Optional notes or reason for part consumption..."
              {...register("notes")}
              disabled={isConsuming}
              aria-invalid={Boolean(errors.notes)}
              className="min-h-[60px] text-xs resize-none"
            />
            {errors.notes && (
              <p className="text-xs text-destructive">{errors.notes.message}</p>
            )}
          </div>

          <DialogFooter className="gap-2 pt-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => handleOpenChange(false)}
              disabled={isConsuming}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              size="sm"
              data-testid="submit-add-part-btn"
              disabled={
                isConsuming ||
                !selectedPartId ||
                !selectedLocationId ||
                availableInventories.length === 0
              }
              className="min-w-[110px]"
            >
              {isConsuming ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" aria-hidden="true" />
                  Adding…
                </>
              ) : (
                "Add part"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default AddPartDialog;

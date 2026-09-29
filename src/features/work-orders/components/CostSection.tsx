/**
 * @file CostSection.tsx
 * @description Displays work order cost entries, add cost form with strict Zod validation matching backend AddCostDto, and computed total.
 */
"use client";

import React, { useState } from "react";
import { useForm, Controller, useWatch, type FieldErrors } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { DollarSign, Plus, X, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { FormSelect, type FormSelectOption } from "@/components/shared/FormSelect";
import { unwrapArray } from "@/lib/api/unwrap";
import {
  type CostEntry,
  type AddCostFormValues,
  addCostSchema,
  getCostAmount,
} from "../types";

export interface CostSectionProps {
  costs: CostEntry[];
  onAddCost: (
    payload: AddCostFormValues,
    options?: { onSuccess?: () => void; onError?: (err: unknown) => void }
  ) => Promise<unknown> | void;
  isAddingCost: boolean;
  readOnly?: boolean;
}

const COST_TYPE_OPTIONS: FormSelectOption[] = [
  { label: "Labor", value: "labor" },
  { label: "Parts", value: "parts" },
  { label: "Other", value: "other" },
];

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
  }).format(amount);
}

export function CostSection({
  costs,
  onAddCost,
  isAddingCost,
  readOnly = false,
}: CostSectionProps) {
  const [showForm, setShowForm] = useState(false);

  const safeCosts = unwrapArray<CostEntry>(costs);
  const totalCost = safeCosts.reduce((sum, c) => sum + getCostAmount(c), 0);

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<AddCostFormValues>({
    resolver: zodResolver(addCostSchema),
    defaultValues: {
      costType: "labor",
      description: "",
      quantity: 1,
      unitCost: 0,
      partId: undefined,
      locationId: undefined,
    },
  });

  const watchQuantity = useWatch({ control, name: "quantity" });
  const watchUnitCost = useWatch({ control, name: "unitCost" });

  const estSubtotal = React.useMemo(() => {
    const q = Number(watchQuantity);
    const u = Number(watchUnitCost);
    if (!isNaN(q) && !isNaN(u) && q > 0 && u >= 0) {
      return q * u;
    }
    return 0;
  }, [watchQuantity, watchUnitCost]);

  const onSubmit = async (values: AddCostFormValues) => {
    try {
      const result = onAddCost(values, {
        onSuccess: () => {
          reset();
          setShowForm(false);
        },
        onError: (err: unknown) => {
          const msg =
            err instanceof Error ? err.message : "Failed to add cost";
          toast.error(msg);
        },
      });
      if (result && typeof (result as Promise<unknown>).then === "function") {
        await result;
        reset();
        setShowForm(false);
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Failed to add cost";
      toast.error(msg);
    }
  };

  const onInvalid = (fieldErrors: FieldErrors<AddCostFormValues>) => {
    const count = Object.keys(fieldErrors).length;
    toast.error(
      `Please fix ${count} validation error${count > 1 ? "s" : ""} before saving`
    );
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <DollarSign className="h-4 w-4 text-muted-foreground" />
            Costs
          </CardTitle>
          {!readOnly && (
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5"
              onClick={() => {
                if (showForm) {
                  reset();
                }
                setShowForm(!showForm);
              }}
            >
              {showForm ? (
                <X className="h-3.5 w-3.5" />
              ) : (
                <Plus className="h-3.5 w-3.5" />
              )}
              {showForm ? "Cancel" : "Add Cost"}
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Total Header Bar */}
        <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
          <span className="text-sm text-muted-foreground">Total Costs</span>
          <span className="font-mono tabular-nums text-base font-semibold">
            {formatCurrency(totalCost)}
          </span>
        </div>

        {/* Add cost form */}
        {showForm && (
          <form
            onSubmit={handleSubmit(onSubmit, onInvalid)}
            noValidate
            className="space-y-3.5 p-4 border rounded-lg bg-card/60"
          >
            {/* Form-level Error Summary */}
            {Object.keys(errors).length > 0 && (
              <div
                role="alert"
                className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive flex flex-col gap-1.5"
              >
                <div className="font-semibold flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>Please correct the following before saving:</span>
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

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Cost Type */}
              <Controller
                name="costType"
                control={control}
                render={({ field }) => (
                  <FormSelect
                    id="cost-type"
                    label="Cost Type"
                    required
                    options={COST_TYPE_OPTIONS}
                    value={field.value}
                    onValueChange={field.onChange}
                    error={errors.costType?.message}
                  />
                )}
              />

              {/* Description */}
              <div className="space-y-1.5 text-left">
                <Label htmlFor="cost-description" className="text-xs font-medium flex items-center gap-1">
                  <span>Description</span>
                  <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="cost-description"
                  {...register("description")}
                  placeholder="e.g. Technician labor or replacement valve"
                  className="h-8 text-xs"
                  aria-invalid={!!errors.description}
                />
                {errors.description && (
                  <p className="text-xs text-destructive">{errors.description.message}</p>
                )}
              </div>

              {/* Quantity */}
              <div className="space-y-1.5 text-left">
                <Label htmlFor="cost-quantity" className="text-xs font-medium flex items-center gap-1">
                  <span>Quantity</span>
                  <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="cost-quantity"
                  type="number"
                  step="any"
                  min="0.01"
                  defaultValue={1}
                  {...register("quantity", { valueAsNumber: true })}
                  placeholder="1"
                  className="h-8 text-xs font-mono tabular-nums"
                  aria-invalid={!!errors.quantity}
                />
                {errors.quantity && (
                  <p className="text-xs text-destructive">{errors.quantity.message}</p>
                )}
              </div>

              {/* Unit Cost */}
              <div className="space-y-1.5 text-left">
                <Label htmlFor="cost-unit-cost" className="text-xs font-medium flex items-center gap-1">
                  <span>Unit Cost ($)</span>
                  <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="cost-unit-cost"
                  type="number"
                  step="0.01"
                  min="0"
                  defaultValue={0}
                  {...register("unitCost", { valueAsNumber: true })}
                  placeholder="0.00"
                  className="h-8 text-xs font-mono tabular-nums"
                  aria-invalid={!!errors.unitCost}
                />
                {errors.unitCost && (
                  <p className="text-xs text-destructive">{errors.unitCost.message}</p>
                )}
              </div>
            </div>

            {/* Estimated Item Subtotal */}
            <div className="flex items-center justify-between text-xs text-muted-foreground bg-muted/40 px-3 py-2 rounded-lg border">
              <span>Item Subtotal</span>
              <span className="font-mono tabular-nums font-semibold text-foreground">
                {formatCurrency(estSubtotal)}
              </span>
            </div>

            {/* Form actions */}
            <div className="flex items-center justify-end gap-2 pt-1">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  reset();
                  setShowForm(false);
                }}
                disabled={isAddingCost}
              >
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={isAddingCost}>
                {isAddingCost ? "Saving…" : "Save Cost"}
              </Button>
            </div>
          </form>
        )}

        {/* Cost entries list */}
        {safeCosts.length > 0 ? (
          <div className="divide-y divide-border">
            {safeCosts.map((cost) => {
              const costAmount = getCostAmount(cost);
              const hasQtyAndUnit =
                cost.quantity !== undefined &&
                cost.quantity !== null &&
                cost.unitCost !== undefined &&
                cost.unitCost !== null;

              return (
                <div
                  key={cost.id}
                  className="flex items-center justify-between py-2.5 px-1 text-sm"
                >
                  <div className="space-y-1 text-left">
                    <div className="flex items-center gap-2">
                      <Badge
                        variant="outline"
                        className="text-[11px] capitalize font-medium py-0 px-2 h-4"
                      >
                        {cost.costType || "other"}
                      </Badge>
                      <span className="font-medium text-foreground text-xs sm:text-sm">
                        {cost.description || "Cost item"}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 text-xs text-muted-foreground">
                      {hasQtyAndUnit && (
                        <span className="font-mono tabular-nums">
                          {cost.quantity} × {formatCurrency(Number(cost.unitCost))}
                        </span>
                      )}
                      {cost.createdAt && (
                        <span className="font-mono tabular-nums text-[11px]">
                          {new Date(cost.createdAt).toLocaleDateString()}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="font-mono tabular-nums text-sm font-semibold text-foreground">
                      {formatCurrency(costAmount)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground text-center py-6">
            No cost entries yet
          </p>
        )}
      </CardContent>
    </Card>
  );
}

export default CostSection;

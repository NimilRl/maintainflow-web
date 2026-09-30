/**
 * @file CostSection.tsx
 * @description Displays work order cost entries from the cost ledger endpoint,
 * add cost form with strict validation, Net Total calculation with negative amount support,
 * and Reverse action modal for reversible entries.
 *
 * Rules:
 * - Reads costs from the new GET /api/v1/work-orders/:id/costs endpoint via useWorkOrderCosts hook.
 * - Reversal rows: muted, "Reversal" badge, negative amount, reason shown.
 * - Reversed originals: "Reversed" badge and strikethrough amount.
 * - No Reverse button on rows that are already reversed or are reversals.
 * - Reverse action opens ReverseCostDialog.
 * - Cosmetic role gating: admin / manager / owner.
 * - Net Total = sum of all rows (negatives included), formatted as "-$50.00".
 * - 4 states: loading (skeletons), error (retry), empty, success.
 */
"use client";

import React, { useState } from "react";
import { useForm, Controller, useWatch, type FieldErrors } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { DollarSign, Plus, X, AlertCircle, RotateCcw, Package } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { FormSelect, type FormSelectOption } from "@/components/shared/FormSelect";
import { useAuthStore } from "@/stores/authStore";
import { unwrapArray } from "@/lib/api/unwrap";
import {
  type CostEntry,
  type AddCostFormValues,
  addCostSchema,
  getCostAmount,
} from "../types";
import { useWorkOrderCosts } from "../hooks/useWorkOrderCosts";
import { ReverseCostDialog } from "./ReverseCostDialog";
import { AddPartDialog } from "./AddPartDialog";
import { cn } from "@/lib/utils";

export interface CostSectionProps {
  workOrderId?: string;
  costs?: CostEntry[];
  onAddCost?: (
    payload: AddCostFormValues,
    options?: { onSuccess?: () => void; onError?: (err: unknown) => void }
  ) => Promise<unknown> | void;
  isAddingCost?: boolean;
  readOnly?: boolean;
}

const COST_TYPE_OPTIONS: FormSelectOption[] = [
  { label: "Labor", value: "labor" },
  { label: "Other", value: "other" },
];

/** Format currency with clean negative notation e.g. "-$50.00" */
function formatCurrency(amount: number): string {
  const isNegative = amount < 0;
  const absAmount = Math.abs(amount);
  const formatted = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(absAmount);
  return isNegative ? `-${formatted}` : formatted;
}

export function CostSection({
  workOrderId,
  costs: fallbackCosts = [],
  onAddCost,
  isAddingCost = false,
  readOnly = false,
}: CostSectionProps) {
  const [showForm, setShowForm] = useState(false);
  const [showAddPart, setShowAddPart] = useState(false);
  const [selectedCostForReverse, setSelectedCostForReverse] = useState<CostEntry | null>(null);

  // User role for cosmetic gating
  const user = useAuthStore((s) => s.user);
  const role = user?.role?.toLowerCase();
  const isAuthorizedToReverse = !role || role === "admin" || role === "manager" || role === "owner";
  const canConsumePart = !role || role === "admin" || role === "manager" || role === "technician" || role === "owner";

  // Query new costs ledger if workOrderId is provided
  const {
    costs: liveCosts,
    isLoading,
    isError,
    error,
    refetch,
  } = useWorkOrderCosts(workOrderId);

  // Use live ledger costs if workOrderId exists, otherwise fallback to prop
  const activeCosts = workOrderId ? liveCosts : unwrapArray<CostEntry>(fallbackCosts);

  // Net total = sum of all rows (negatives included)
  const totalCost = activeCosts.reduce((sum, c) => sum + getCostAmount(c), 0);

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
    if (!onAddCost) return;
    try {
      const result = onAddCost(values, {
        onSuccess: () => {
          reset();
          setShowForm(false);
          if (workOrderId) refetch();
        },
        onError: (err: unknown) => {
          const msg = err instanceof Error ? err.message : "Failed to add cost";
          toast.error(msg);
        },
      });
      if (result && typeof (result as Promise<unknown>).then === "function") {
        await result;
        reset();
        setShowForm(false);
        if (workOrderId) refetch();
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to add cost";
      toast.error(msg);
    }
  };

  const onInvalid = (fieldErrors: FieldErrors<AddCostFormValues>) => {
    const count = Object.keys(fieldErrors).length;
    toast.error(`Please fix ${count} validation error${count > 1 ? "s" : ""} before saving`);
  };

  return (
    <>
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <DollarSign className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
              <span>Costs</span>
            </CardTitle>
            <div className="flex items-center gap-2">
              {!readOnly && canConsumePart && Boolean(workOrderId) && (
                <Button
                  variant="outline"
                  size="sm"
                  className="gap-1.5"
                  onClick={() => setShowAddPart(true)}
                  data-testid="add-part-btn"
                >
                  <Package className="h-3.5 w-3.5 text-primary" />
                  <span>Add Part</span>
                </Button>
              )}
              {!readOnly && onAddCost && (
                <Button
                  variant="outline"
                  size="sm"
                  className="gap-1.5"
                  onClick={() => {
                    if (showForm) reset();
                    setShowForm(!showForm);
                  }}
                  data-testid="add-cost-btn"
                >
                  {showForm ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                  {showForm ? "Cancel" : "Add Cost"}
                </Button>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Total Header Bar */}
          <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
            <span className="text-sm text-muted-foreground">Total Costs</span>
            <span
              className={cn(
                "font-mono tabular-nums text-base font-semibold",
                totalCost < 0 ? "text-destructive" : "text-foreground"
              )}
            >
              {formatCurrency(totalCost)}
            </span>
          </div>

          {/* Add cost form */}
          {showForm && onAddCost && (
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

          {/* 4 States Handling */}
          {/* 1. Loading state */}
          {isLoading && workOrderId && (
            <div className="space-y-2 py-2" aria-label="Loading costs…">
              <Skeleton className="h-10 w-full rounded-md" />
              <Skeleton className="h-10 w-full rounded-md" />
              <Skeleton className="h-10 w-full rounded-md" />
            </div>
          )}

          {/* 2. Error state */}
          {isError && workOrderId && !isLoading && (
            <div className="flex flex-col items-center gap-2 py-6 text-center rounded-lg border border-destructive/20 bg-destructive/5 p-4">
              <AlertCircle className="w-5 h-5 text-destructive" aria-hidden="true" />
              <p className="text-xs font-medium text-destructive">
                {error instanceof Error ? error.message : "Failed to load costs"}
              </p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => refetch()}
                className="h-7 text-xs gap-1 mt-1"
              >
                <RotateCcw className="w-3 h-3" />
                Retry
              </Button>
            </div>
          )}

          {/* 3. Empty state */}
          {!isLoading && !isError && activeCosts.length === 0 && (
            <p className="text-sm text-muted-foreground text-center py-6">
              No cost entries yet
            </p>
          )}

          {/* 4. Success state — Cost entries list */}
          {!isLoading && !isError && activeCosts.length > 0 && (
            <div className="divide-y divide-border">
              {activeCosts.map((cost) => {
                const isReversal = Boolean(
                  cost.isReversal ||
                    cost.reversesCostId ||
                    (cost.totalCost !== null && cost.totalCost !== undefined && Number(cost.totalCost) < 0)
                );
                const isReversed = Boolean(cost.reversedByCostId);
                const costAmount = getCostAmount(cost);
                const hasQtyAndUnit =
                  cost.quantity !== undefined &&
                  cost.quantity !== null &&
                  cost.unitCost !== undefined &&
                  cost.unitCost !== null &&
                  Number(cost.quantity) > 0;

                const canReverse =
                  !isReversal &&
                  !isReversed &&
                  !readOnly &&
                  isAuthorizedToReverse &&
                  Boolean(workOrderId);

                return (
                  <div
                    key={cost.id}
                    data-slot="cost-row"
                    data-cost-id={cost.id}
                    className={cn(
                      "flex flex-col sm:flex-row sm:items-center justify-between py-2.5 px-2 text-sm gap-2 rounded-md transition-colors",
                      isReversal && "bg-muted/30 opacity-80 border-l-2 border-l-warning pl-2.5",
                      isReversed && "opacity-70 bg-muted/15"
                    )}
                  >
                    <div className="space-y-1 text-left min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Badge
                          variant="outline"
                          className="text-[11px] capitalize font-medium py-0 px-2 h-4"
                        >
                          {cost.costType || "other"}
                        </Badge>

                        {/* Part badge for inventory consumed parts */}
                        {cost.sourceKind === "inventory_part" && (
                          <Badge
                            variant="outline"
                            className="text-[10px] font-medium py-0 px-1.5 h-4 border-primary/30 bg-primary/10 text-primary"
                          >
                            Part
                          </Badge>
                        )}

                        {/* Reversal badge for reversing entries */}
                        {isReversal && (
                          <Badge
                            variant="outline"
                            className="text-[10px] font-medium py-0 px-1.5 h-4 border-warning/40 bg-warning/10 text-warning"
                          >
                            Reversal
                          </Badge>
                        )}

                        {/* Reversed badge for original entries that were cancelled */}
                        {isReversed && (
                          <Badge
                            variant="outline"
                            className="text-[10px] font-medium py-0 px-1.5 h-4 border-muted-foreground/30 bg-muted text-muted-foreground"
                          >
                            Reversed
                          </Badge>
                        )}

                        <span
                          className={cn(
                            "font-medium text-xs sm:text-sm truncate",
                            isReversed ? "line-through text-muted-foreground" : "text-foreground"
                          )}
                        >
                          {cost.description || "Cost item"}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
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
                        {/* Display reason for reversal rows */}
                        {isReversal && cost.reason && (
                          <span className="italic text-[11px] text-muted-foreground">
                            Reason: {cost.reason}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-3 justify-end shrink-0">
                      <div className="text-right">
                        <span
                          className={cn(
                            "font-mono tabular-nums text-sm font-semibold",
                            isReversal && "text-muted-foreground",
                            isReversed && "line-through text-muted-foreground",
                            !isReversal && !isReversed && "text-foreground"
                          )}
                        >
                          {formatCurrency(costAmount)}
                        </span>
                      </div>

                      {/* Reverse button — only on non-reversed, non-reversal rows */}
                      {canReverse && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-7 px-2 text-xs text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                          onClick={() => setSelectedCostForReverse(cost)}
                          aria-label={`Reverse ${cost.description || "cost"}`}
                        >
                          <RotateCcw className="h-3 w-3 mr-1" aria-hidden="true" />
                          Reverse
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Reversal dialog */}
      {workOrderId && (
        <ReverseCostDialog
          open={Boolean(selectedCostForReverse)}
          onOpenChange={(open) => {
            if (!open) setSelectedCostForReverse(null);
          }}
          cost={selectedCostForReverse}
          workOrderId={workOrderId}
          onSuccess={() => {
            refetch();
          }}
        />
      )}

      {/* Add part dialog */}
      {workOrderId && (
        <AddPartDialog
          open={showAddPart}
          onOpenChange={setShowAddPart}
          workOrderId={workOrderId}
          onSuccess={() => {
            refetch();
          }}
        />
      )}
    </>
  );
}

export default CostSection;

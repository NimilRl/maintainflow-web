/**
 * @file ReverseCostDialog.tsx
 * @description Modal dialog for reversing a Work Order cost entry.
 *
 * Rules:
 * - Required reason between 1 and 255 characters.
 * - Visible validation errors: field-level error + banner alert on invalid submission.
 * - Exact copy: "This adds a reversing entry. The original stays for audit."
 * - Displays backend error message on 409/400/403 as a toast. Never crashes.
 * - Design tokens only, WCAG AA accessible, dark mode support.
 */
"use client";

import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, Loader2, RotateCcw } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import {
  type CostEntry,
  type ReverseCostFormValues,
  reverseCostSchema,
  getCostAmount,
} from "../types";
import { useReverseCost } from "../hooks/useReverseCost";
import { cn } from "@/lib/utils";

export interface ReverseCostDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  cost: CostEntry | null;
  workOrderId: string;
  onSuccess?: () => void;
}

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

export function ReverseCostDialog({
  open,
  onOpenChange,
  cost,
  workOrderId,
  onSuccess,
}: ReverseCostDialogProps) {
  const { reverseCost, isReversing } = useReverseCost(workOrderId);
  const [formBannerError, setFormBannerError] = useState<string | null>(null);
  const [returnToStock, setReturnToStock] = useState(true);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ReverseCostFormValues>({
    resolver: zodResolver(reverseCostSchema),
    defaultValues: {
      reason: "",
    },
  });

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      setTimeout(() => {
        reset();
        setFormBannerError(null);
        setReturnToStock(true);
      }, 150);
    }
    onOpenChange(nextOpen);
  };

  const onSubmit = async (values: ReverseCostFormValues) => {
    if (!cost) return;
    setFormBannerError(null);

    const isInventoryPart = cost.sourceKind === "inventory_part";

    try {
      await reverseCost({
        costId: cost.id,
        reason: values.reason.trim(),
        returnToStock: isInventoryPart ? returnToStock : undefined,
        partId: cost.partId,
      });
      onSuccess?.();
      handleOpenChange(false);
    } catch (err: unknown) {
      // Backend error message extraction
      let msg = "Failed to reverse cost entry";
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
        } else if (errObj.message) {
          msg = errObj.message;
        }
      }
      setFormBannerError(msg);
    }
  };

  const onInvalid = () => {
    setFormBannerError("Please enter a valid reason between 1 and 255 characters.");
  };

  if (!cost) return null;

  const costAmount = getCostAmount(cost);

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md" aria-describedby="reverse-cost-desc">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <RotateCcw className="w-4 h-4 text-warning" aria-hidden="true" />
            <span>Reverse Cost Entry</span>
          </DialogTitle>
          <DialogDescription id="reverse-cost-desc" className="text-xs text-muted-foreground">
            This adds a reversing entry. The original stays for audit.
          </DialogDescription>
        </DialogHeader>

        {/* Cost Summary Box */}
        <div className="rounded-lg border border-border/60 bg-muted/30 p-3 space-y-1.5 text-xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="text-[10px] capitalize font-medium py-0 px-1.5 h-4">
                {cost.costType || "other"}
              </Badge>
              <span className="font-semibold text-foreground">
                {cost.description || "Cost item"}
              </span>
            </div>
            <span className="font-mono tabular-nums font-semibold text-foreground">
              {formatCurrency(costAmount)}
            </span>
          </div>
          {cost.quantity !== undefined && cost.unitCost !== undefined && (
            <p className="font-mono tabular-nums text-muted-foreground text-[11px]">
              {cost.quantity} × {formatCurrency(Number(cost.unitCost))}
            </p>
          )}
        </div>

        <form onSubmit={handleSubmit(onSubmit, onInvalid)} noValidate className="space-y-4 pt-1">
          {/* Validation Banner Error */}
          {formBannerError && (
            <div
              role="alert"
              className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive flex items-start gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{formBannerError}</span>
            </div>
          )}

          {/* Reason Input */}
          <div className="space-y-1.5">
            <Label htmlFor="reverse-reason" className="text-xs font-medium flex items-center gap-1">
              <span>Reason for reversal</span>
              <span className="text-destructive" aria-hidden="true">*</span>
            </Label>
            <Textarea
              id="reverse-reason"
              placeholder="Explain why this cost is being reversed (e.g. Billed in error, duplicate entry)..."
              {...register("reason")}
              disabled={isReversing}
              aria-invalid={Boolean(errors.reason)}
              aria-describedby={errors.reason ? "reason-error" : undefined}
              className={cn(
                "min-h-[80px] text-xs resize-none",
                errors.reason && "border-destructive focus-visible:ring-destructive"
              )}
            />
            {errors.reason && (
              <p id="reason-error" className="text-xs text-destructive" role="alert">
                {errors.reason.message}
              </p>
            )}
          </div>

          {/* Return to stock checkbox for inventory_part */}
          {cost.sourceKind === "inventory_part" && (
            <div className="flex items-center space-x-2 pt-1 pb-1">
              <Checkbox
                id="return-to-stock"
                checked={returnToStock}
                onCheckedChange={(checked) => setReturnToStock(Boolean(checked))}
                disabled={isReversing}
              />
              <Label
                htmlFor="return-to-stock"
                className="text-xs font-normal text-foreground cursor-pointer select-none"
              >
                Return {cost.quantity ?? 1} × {cost.description || "part"} to stock
              </Label>
            </div>
          )}

          <DialogFooter className="gap-2 pt-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => handleOpenChange(false)}
              disabled={isReversing}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="destructive"
              size="sm"
              disabled={isReversing}
              className="min-w-[120px]"
            >
              {isReversing ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" aria-hidden="true" />
                  Reversing…
                </>
              ) : (
                "Reverse Cost"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default ReverseCostDialog;

/**
 * @file CompleteWorkOrderDialog.tsx
 * @description Dialog modal for completing a Work Order with automatic parts inventory deduction,
 * stock balance check, completion notes, and cost ledger preview.
 *
 * Implements the core Work Order -> Inventory Consumption loop:
 * - Review parts planned or consumed during the work order
 * - Add/adjust consumed parts with location picker and live stock display
 * - Toggle "Automatically deduct consumed parts from inventory stock" (default ON)
 * - Completion notes entry
 * - Clean atomic execution via backend CompleteWorkOrderDto
 * - Strictly typed, zero 'any', WCAG AA accessible
 */
"use client";

import React, { useState, useMemo, useEffect } from "react";
import {
  CheckCircle2,
  AlertCircle,
  Loader2,
  Package,
  Plus,
  Trash2,
  Layers,
  Info,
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
import { Switch } from "@/components/ui/switch";
import { FormSelect, type FormSelectOption } from "@/components/shared/FormSelect";
import { EntityCombobox, type EntityOption } from "@/components/shared/EntityCombobox";
import { useParts } from "@/features/parts/hooks/useParts";
import type { WorkOrderDetail } from "../types";

export interface PartConsumptionItem {
  clientId: string;
  partId: string;
  partName: string;
  sku?: string | null;
  unitOfMeasure?: string | null;
  costPerUnit: number;
  locationId: string;
  quantity: number;
  availableStock: number;
}

export interface CompleteWorkOrderDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  workOrder: WorkOrderDetail;
  onComplete: (data: {
    notes?: string;
    parts?: Array<{ partId: string; locationId: string; quantity: number; notes?: string }>;
  }) => Promise<void>;
  isCompleting: boolean;
}

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function CompleteWorkOrderDialog({
  open,
  onOpenChange,
  workOrder,
  onComplete,
  isCompleting,
}: CompleteWorkOrderDialogProps) {
  const { parts: allParts, isLoading: isLoadingParts } = useParts();

  const [notes, setNotes] = useState("");
  const [deductInventory, setDeductInventory] = useState(true);
  const [consumedParts, setConsumedParts] = useState<PartConsumptionItem[]>([]);
  const [selectedNewPartId, setSelectedNewPartId] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  // Initialize consumed parts from workOrder.parts and workOrder.costs
  useEffect(() => {
    if (open) {
      setNotes("");
      setFormError(null);

      // Check parts already planned or linked to the work order
      const initialItems: PartConsumptionItem[] = [];
      const woParts = Array.isArray(workOrder.parts) ? workOrder.parts : [];

      woParts.forEach((wp, idx) => {
        const fullPart = allParts.find((p) => p.id === wp.partId);
        const partName = wp.part?.name || fullPart?.name || "Unknown Part";
        const sku = fullPart?.sku || null;
        const uom = fullPart?.unitOfMeasure || "pcs";
        const cost = fullPart ? Number(fullPart.costPerUnit) || 0 : 0;

        // Choose location with positive stock if available
        const preferredLoc =
          fullPart?.inventories?.find((i) => Number(i.quantityOnHand) > 0) ||
          fullPart?.inventories?.[0];
        const locationId = preferredLoc?.locationId || "";
        const availableStock = preferredLoc ? Number(preferredLoc.quantityOnHand) || 0 : 0;

        initialItems.push({
          clientId: `initial-${wp.partId}-${idx}`,
          partId: wp.partId,
          partName,
          sku,
          unitOfMeasure: uom,
          costPerUnit: cost,
          locationId,
          quantity: 1,
          availableStock,
        });
      });

      setConsumedParts(initialItems);
    }
  }, [open, workOrder, allParts]);

  // Options for EntityCombobox for adding more parts
  const partOptions: EntityOption[] = useMemo(() => {
    return allParts.map((p) => {
      const totalStock = Number(p.quantityOnHand) || 0;
      return {
        id: p.id,
        name: p.name,
        subtitle: p.sku ? `SKU: ${p.sku}` : undefined,
        badge: `${totalStock} ${p.unitOfMeasure || "pcs"} in stock`,
      };
    });
  }, [allParts]);

  // Add new part to consumption list
  const handleAddNewPart = (partId: string) => {
    if (!partId) return;
    const part = allParts.find((p) => p.id === partId);
    if (!part) return;

    // Default to first location with positive stock
    const preferredLoc =
      part.inventories?.find((i) => Number(i.quantityOnHand) > 0) || part.inventories?.[0];
    const locationId = preferredLoc?.locationId || "";
    const availableStock = preferredLoc ? Number(preferredLoc.quantityOnHand) || 0 : 0;

    const newItem: PartConsumptionItem = {
      clientId: `custom-${partId}-${Date.now()}`,
      partId: part.id,
      partName: part.name,
      sku: part.sku,
      unitOfMeasure: part.unitOfMeasure || "pcs",
      costPerUnit: Number(part.costPerUnit) || 0,
      locationId,
      quantity: 1,
      availableStock,
    };

    setConsumedParts((prev) => [...prev, newItem]);
    setSelectedNewPartId("");
  };

  const handleUpdatePartQuantity = (clientId: string, qty: number) => {
    setConsumedParts((prev) =>
      prev.map((item) => (item.clientId === clientId ? { ...item, quantity: qty } : item))
    );
  };

  const handleUpdatePartLocation = (clientId: string, locationId: string) => {
    setConsumedParts((prev) =>
      prev.map((item) => {
        if (item.clientId !== clientId) return item;
        const part = allParts.find((p) => p.id === item.partId);
        const inv = part?.inventories?.find((i) => i.locationId === locationId);
        const availableStock = inv ? Number(inv.quantityOnHand) || 0 : 0;
        return { ...item, locationId, availableStock };
      })
    );
  };

  const handleRemovePart = (clientId: string) => {
    setConsumedParts((prev) => prev.filter((item) => item.clientId !== clientId));
  };

  // Total parts cost calculation
  const totalPartsCost = useMemo(() => {
    return consumedParts.reduce((sum, item) => sum + item.quantity * item.costPerUnit, 0);
  }, [consumedParts]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    // Validate if deductInventory is checked
    if (deductInventory && consumedParts.length > 0) {
      for (const item of consumedParts) {
        if (!item.locationId) {
          setFormError(`Please select a storage location for "${item.partName}".`);
          return;
        }
        if (item.quantity <= 0) {
          setFormError(`Quantity for "${item.partName}" must be greater than 0.`);
          return;
        }
        if (item.availableStock > 0 && item.quantity > item.availableStock) {
          setFormError(
            `Quantity (${item.quantity}) for "${item.partName}" exceeds available stock (${item.availableStock}).`
          );
          return;
        }
      }
    }

    try {
      const partsPayload =
        deductInventory && consumedParts.length > 0
          ? consumedParts.map((item) => ({
              partId: item.partId,
              locationId: item.locationId,
              quantity: item.quantity,
              notes: `Consumed on completion of ${workOrder.woNumber || workOrder.id}`,
            }))
          : undefined;

      await onComplete({
        notes: notes.trim() || undefined,
        parts: partsPayload,
      });

      onOpenChange(false);
    } catch (err: unknown) {
      let msg = "Failed to complete work order";
      if (err instanceof Error && err.message) {
        msg = err.message;
      }
      if (typeof err === "object" && err !== null) {
        const errObj = err as {
          response?: { data?: { message?: string | string[]; error?: string } };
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
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        data-testid="complete-work-order-dialog"
        className="sm:max-w-xl max-h-[90vh] flex flex-col"
        aria-describedby="complete-wo-desc"
      >
        <DialogHeader className="shrink-0">
          <DialogTitle className="flex items-center gap-2 text-success">
            <CheckCircle2 className="w-5 h-5 text-success" aria-hidden="true" />
            <span>Complete Work Order</span>
          </DialogTitle>
          <DialogDescription id="complete-wo-desc" className="text-xs text-muted-foreground">
            Mark{" "}
            <strong className="text-foreground">
              {workOrder.woNumber ? `${workOrder.woNumber}: ` : ""}
              {workOrder.title}
            </strong>{" "}
            as finished. Review consumed parts to automatically update warehouse stock.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} noValidate className="space-y-4 pt-1 overflow-y-auto pr-1 flex-1">
          {formError && (
            <div
              role="alert"
              className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive flex items-start gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{formError}</span>
            </div>
          )}

          {/* Completion Notes */}
          <div className="space-y-1.5 text-left">
            <Label htmlFor="wo-completion-notes" className="text-xs font-medium">
              Completion notes & summary
            </Label>
            <Textarea
              id="wo-completion-notes"
              data-testid="completion-notes-input"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              disabled={isCompleting}
              placeholder="e.g. Work completed according to procedure. Equipment tested and operating within nominal parameters."
              className="min-h-[70px] text-xs resize-none"
            />
          </div>

          {/* Parts Deduction Section */}
          <div className="rounded-lg border border-border/80 bg-muted/20 p-3.5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5 text-left">
                <Label
                  htmlFor="deduct-inventory-toggle"
                  className="text-xs font-semibold text-foreground flex items-center gap-1.5 cursor-pointer"
                >
                  <Package className="w-4 h-4 text-primary" />
                  <span>Deduct parts from inventory stock</span>
                </Label>
                <p className="text-[11px] text-muted-foreground">
                  Automatically decrement quantity on hand and record stock consumption transactions.
                </p>
              </div>
              <Switch
                id="deduct-inventory-toggle"
                checked={deductInventory}
                onCheckedChange={setDeductInventory}
                disabled={isCompleting}
              />
            </div>

            {deductInventory && (
              <div className="space-y-3 pt-2 border-t border-border/60">
                {/* Consumed parts list */}
                {consumedParts.length === 0 ? (
                  <div className="rounded-md border border-dashed border-border p-3 text-center text-xs text-muted-foreground">
                    No parts linked yet. Use the picker below if any spare parts were consumed.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {consumedParts.map((item) => {
                      const part = allParts.find((p) => p.id === item.partId);
                      const locationOptions: FormSelectOption[] =
                        part?.inventories && part.inventories.length > 0
                          ? part.inventories.map((inv) => ({
                              value: inv.locationId,
                              label: `${inv.location?.name || "Warehouse"} (${inv.quantityOnHand} ${item.unitOfMeasure || "pcs"})`,
                            }))
                          : [{ value: "", label: "No stock location configured" }];

                      return (
                        <div
                          key={item.clientId}
                          className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-2.5 rounded-lg border border-border/70 bg-card text-xs"
                        >
                          <div className="min-w-0 flex-1 text-left">
                            <div className="font-medium text-foreground truncate">
                              {item.partName}
                            </div>
                            <div className="flex items-center gap-2 text-[11px] text-muted-foreground font-mono">
                              {item.sku && <span>SKU: {item.sku}</span>}
                              <span>•</span>
                              <span>{formatCurrency(item.costPerUnit)}/unit</span>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            {/* Location Select */}
                            <div className="w-[180px]">
                              <FormSelect
                                id={`loc-${item.clientId}`}
                                options={locationOptions}
                                value={item.locationId}
                                onValueChange={(val) => handleUpdatePartLocation(item.clientId, val)}
                                placeholder="Select location..."
                                disabled={isCompleting}
                              />
                            </div>

                            {/* Quantity Input */}
                            <div className="w-16">
                              <Input
                                type="number"
                                min="1"
                                step="1"
                                value={item.quantity}
                                onChange={(e) =>
                                  handleUpdatePartQuantity(
                                    item.clientId,
                                    Math.max(1, parseInt(e.target.value, 10) || 1)
                                  )
                                }
                                disabled={isCompleting}
                                className="h-8 text-xs font-mono tabular-nums text-center"
                              />
                            </div>

                            {/* Remove button */}
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={() => handleRemovePart(item.clientId)}
                              disabled={isCompleting}
                              className="h-8 w-8 text-muted-foreground hover:text-destructive shrink-0 cursor-pointer"
                              aria-label={`Remove ${item.partName}`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </Button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Add another part picker */}
                <div className="flex items-center gap-2 pt-1">
                  <div className="flex-1">
                    <EntityCombobox
                      id="add-wo-part-picker"
                      disabled={isCompleting || isLoadingParts}
                      placeholder={isLoadingParts ? "Loading parts..." : "Add another consumed part..."}
                      searchPlaceholder="Search parts by name or SKU..."
                      emptyText="No inventory parts found."
                      value={selectedNewPartId}
                      onChange={(val) => handleAddNewPart(val || "")}
                      options={partOptions}
                    />
                  </div>
                </div>

                {/* Cost summary preview */}
                {totalPartsCost > 0 && (
                  <div className="flex items-center justify-between text-xs pt-1 px-1 text-muted-foreground">
                    <span>Estimated parts cost to be recorded:</span>
                    <span className="font-mono tabular-nums font-semibold text-foreground">
                      {formatCurrency(totalPartsCost)}
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>

          <DialogFooter className="gap-2 pt-3 shrink-0">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => onOpenChange(false)}
              disabled={isCompleting}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              size="sm"
              data-testid="confirm-complete-wo-btn"
              disabled={isCompleting}
              className="min-w-[140px] bg-success hover:bg-success/90 text-white"
            >
              {isCompleting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" aria-hidden="true" />
                  Completing…
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5 mr-1.5" />
                  Complete Work Order
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default CompleteWorkOrderDialog;

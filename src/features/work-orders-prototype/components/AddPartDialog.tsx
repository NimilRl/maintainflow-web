/**
 * @file AddPartDialog.tsx
 * @description Dialog to allocate parts/materials to a work order from the catalog or custom entry.
 */
"use client";

import React, { useState } from "react";
import { Package, Plus } from "lucide-react";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { MOCK_PARTS_CATALOG, MOCK_VENDORS } from "../mock-data";
import { usePrototypeStore } from "../store/prototypeStore";

export interface AddPartDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  workOrderId: string;
}

export function AddPartDialog({
  open,
  onOpenChange,
  workOrderId,
}: AddPartDialogProps) {
  const { addPart } = usePrototypeStore();
  const [selectedCatalogPart, setSelectedCatalogPart] = useState(
    MOCK_PARTS_CATALOG[0].partNumber
  );
  const [isCustom, setIsCustom] = useState(false);

  const [partNumber, setPartNumber] = useState(MOCK_PARTS_CATALOG[0].partNumber);
  const [partName, setPartName] = useState(MOCK_PARTS_CATALOG[0].partName);
  const [quantity, setQuantity] = useState(1);
  const [unitCost, setUnitCost] = useState(MOCK_PARTS_CATALOG[0].unitCost);
  const [status, setStatus] = useState<"required" | "reserved" | "issued" | "returned" | "consumed">("issued");
  const [vendorName, setVendorName] = useState(MOCK_VENDORS[0]);

  const handleSelectCatalog = (sku: string) => {
    setSelectedCatalogPart(sku);
    if (sku === "custom") {
      setIsCustom(true);
      setPartNumber("CUST-PART-001");
      setPartName("");
      setUnitCost(0);
    } else {
      setIsCustom(false);
      const found = MOCK_PARTS_CATALOG.find((p) => p.partNumber === sku);
      if (found) {
        setPartNumber(found.partNumber);
        setPartName(found.partName);
        setUnitCost(found.unitCost);
      }
    }
  };

  const lineTotal = quantity * unitCost;

  const handleSave = () => {
    if (!partName.trim()) return;

    addPart(workOrderId, {
      partNumber: partNumber.trim() || "SKU-GEN",
      partName: partName.trim(),
      quantity: Math.max(1, quantity),
      unitCost: Math.max(0, unitCost),
      status,
      vendorName,
    });

    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md bg-card border-border">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Package className="w-5 h-5 text-primary" />
            Add Part / Material to Work Order
          </DialogTitle>
          <DialogDescription>
            Select a spare part from the inventory catalog or enter a custom supply item.
          </DialogDescription>
        </DialogHeader>

        <div className="py-2 space-y-3">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-foreground">Catalog Item</label>
            <Select
              value={selectedCatalogPart}
              onValueChange={(val) => {
                if (val) handleSelectCatalog(val);
              }}
            >
              <SelectTrigger className="h-9 text-xs bg-card border-border">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {MOCK_PARTS_CATALOG.map((item) => (
                  <SelectItem key={item.partNumber} value={item.partNumber}>
                    {item.partName} (${item.unitCost.toFixed(2)}) - In Stock: {item.stock}
                  </SelectItem>
                ))}
                <SelectItem value="custom">Custom / Non-Catalog Part...</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {isCustom && (
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-foreground">Part SKU / Number</label>
                <Input
                  value={partNumber}
                  onChange={(e) => setPartNumber(e.target.value)}
                  className="h-8 text-xs bg-card border-border"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-foreground">Part Description</label>
                <Input
                  value={partName}
                  onChange={(e) => setPartName(e.target.value)}
                  className="h-8 text-xs bg-card border-border"
                />
              </div>
            </div>
          )}

          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-foreground">Quantity</label>
              <Input
                type="number"
                min="1"
                value={quantity}
                onChange={(e) => setQuantity(parseInt(e.target.value, 10) || 1)}
                className="h-8 text-xs bg-card border-border"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-foreground">Unit Cost ($)</label>
              <Input
                type="number"
                step="0.01"
                min="0"
                value={unitCost}
                onChange={(e) => setUnitCost(parseFloat(e.target.value) || 0)}
                className="h-8 text-xs bg-card border-border"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-foreground">Inventory Status</label>
              <Select
                value={status}
                onValueChange={(val) => {
                  if (val) setStatus(val as typeof status);
                }}
              >
                <SelectTrigger className="h-8 text-xs bg-card border-border">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="required">Required</SelectItem>
                  <SelectItem value="reserved">Reserved</SelectItem>
                  <SelectItem value="issued">Issued</SelectItem>
                  <SelectItem value="consumed">Consumed</SelectItem>
                  <SelectItem value="returned">Returned</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-foreground">Vendor / Supplier</label>
            <Select
              value={vendorName}
              onValueChange={(val) => {
                if (val) setVendorName(val);
              }}
            >
              <SelectTrigger className="h-8 text-xs bg-card border-border">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {MOCK_VENDORS.map((v) => (
                  <SelectItem key={v} value={v}>
                    {v}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="p-2.5 rounded bg-muted/60 border border-border flex items-center justify-between text-xs">
            <span className="text-muted-foreground">Line Total Material Cost:</span>
            <span className="font-mono font-bold text-foreground text-sm">
              ${lineTotal.toFixed(2)}
            </span>
          </div>
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSave} className="bg-primary text-primary-foreground">
            Allocate Part
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

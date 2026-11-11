/**
 * @file PartsAndCostsSection.tsx
 * @description Section G: Parts inventory allocation ledger (required, reserved, issued, consumed, returned)
 * and comprehensive work order cost rollup (materials, labor, external vendors, total cost).
 */
"use client";

import React, { useState } from "react";
import { Package, Plus } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import type { PrototypeWorkOrder, PrototypePartItem } from "../../types";
import { AddPartDialog } from "../AddPartDialog";
import { usePrototypeStore } from "../../store/prototypeStore";

export interface PartsAndCostsSectionProps {
  workOrder: PrototypeWorkOrder;
}

export function PartsAndCostsSection({ workOrder }: PartsAndCostsSectionProps) {
  const { updatePartStatus } = usePrototypeStore();
  const [addOpen, setAddOpen] = useState(false);

  // Material Costs
  const totalMaterialCost = workOrder.parts.reduce((sum, p) => sum + p.totalCost, 0);

  // Labor Costs
  const totalLaborCost = workOrder.laborEntries.reduce((sum, l) => sum + l.laborCost, 0);

  // External Costs
  const externalCost = workOrder.estimatedExternalCost || 0;

  // Grand Total Cost
  const totalWorkOrderCost = totalMaterialCost + totalLaborCost + externalCost;

  const getStatusBadge = (status: PrototypePartItem["status"]) => {
    switch (status) {
      case "required":
        return <Badge variant="outline" className="text-[10px] text-muted-foreground">Required</Badge>;
      case "reserved":
        return <Badge variant="outline" className="text-[10px] text-info border-info/30 bg-info/10">Reserved</Badge>;
      case "issued":
        return <Badge variant="outline" className="text-[10px] text-progress border-progress/30 bg-progress/10">Issued</Badge>;
      case "consumed":
        return <Badge variant="outline" className="text-[10px] text-success border-success/30 bg-success/10">Consumed</Badge>;
      case "returned":
        return <Badge variant="outline" className="text-[10px] text-warning border-warning/30 bg-warning/10">Returned</Badge>;
      default:
        return null;
    }
  };

  return (
    <Card className="border border-border bg-card">
      <CardHeader className="p-4 pb-2 border-b border-border/60">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle className="text-sm font-semibold flex items-center gap-2 text-foreground">
            <Package className="w-4 h-4 text-primary" />
            <span>Section G: Spare Parts & Total Cost Ledger</span>
          </CardTitle>

          <Button
            variant="outline"
            size="sm"
            onClick={() => setAddOpen(true)}
            className="h-7 text-xs border-border bg-card hover:bg-muted cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 mr-1" />
            Allocate Part
          </Button>
        </div>
      </CardHeader>

      <CardContent className="p-4 space-y-4">
        {/* Parts Table */}
        {workOrder.parts.length === 0 ? (
          <div className="p-5 text-center text-xs text-muted-foreground italic border border-dashed rounded-lg">
            No spare parts assigned to this work order. Click &quot;Allocate Part&quot; to issue materials from stock.
          </div>
        ) : (
          <div className="rounded border border-border overflow-hidden">
            <Table>
              <TableHeader className="bg-muted/60 text-xs">
                <TableRow className="border-border">
                  <TableHead className="h-8">Part Number</TableHead>
                  <TableHead className="h-8">Description</TableHead>
                  <TableHead className="h-8">Inventory Status</TableHead>
                  <TableHead className="h-8 text-right">Quantity</TableHead>
                  <TableHead className="h-8 text-right">Unit Price</TableHead>
                  <TableHead className="h-8 text-right">Total Cost</TableHead>
                  <TableHead className="h-8">Vendor / Supplier</TableHead>
                  <TableHead className="h-8 text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody className="text-xs">
                {workOrder.parts.map((part) => (
                  <TableRow key={part.id} className="border-border-subtle">
                    <TableCell className="font-mono font-medium text-foreground py-2">
                      {part.partNumber}
                    </TableCell>
                    <TableCell className="text-foreground py-2">{part.partName}</TableCell>
                    <TableCell className="py-2">{getStatusBadge(part.status)}</TableCell>
                    <TableCell className="font-mono text-right font-medium py-2">
                      {part.quantity}
                    </TableCell>
                    <TableCell className="font-mono text-right text-muted-foreground py-2">
                      ${part.unitCost.toFixed(2)}
                    </TableCell>
                    <TableCell className="font-mono text-right font-bold text-foreground py-2">
                      ${part.totalCost.toFixed(2)}
                    </TableCell>
                    <TableCell className="text-muted-foreground py-2">
                      {part.vendorName || "In-House Stock"}
                    </TableCell>
                    <TableCell className="text-right py-2">
                      {part.status === "issued" ? (
                        <button
                          type="button"
                          onClick={() => updatePartStatus(workOrder.id, part.id, "consumed")}
                          className="text-[11px] text-success hover:underline font-semibold cursor-pointer"
                        >
                          Mark Consumed
                        </button>
                      ) : part.status === "required" ? (
                        <button
                          type="button"
                          onClick={() => updatePartStatus(workOrder.id, part.id, "issued")}
                          className="text-[11px] text-progress hover:underline font-semibold cursor-pointer"
                        >
                          Issue from Stock
                        </button>
                      ) : (
                        <span className="text-[11px] text-muted-foreground">—</span>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}

        {/* Cost Ledger Summary Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3 rounded-lg bg-muted/40 border border-border text-xs">
          <div>
            <span className="text-muted-foreground block text-[11px]">Material Costs</span>
            <span className="font-mono font-bold text-foreground text-sm">
              ${totalMaterialCost.toFixed(2)}
            </span>
          </div>

          <div>
            <span className="text-muted-foreground block text-[11px]">Direct Labor Cost</span>
            <span className="font-mono font-bold text-foreground text-sm">
              ${totalLaborCost.toFixed(2)}
            </span>
          </div>

          <div>
            <span className="text-muted-foreground block text-[11px]">External Contractor</span>
            <span className="font-mono font-bold text-foreground text-sm">
              ${externalCost.toFixed(2)}
            </span>
          </div>

          <div className="p-2 rounded bg-card border border-border">
            <span className="text-muted-foreground block text-[10px] uppercase font-bold">
              Total Work Order Cost
            </span>
            <span className="font-mono font-black text-primary text-base">
              ${totalWorkOrderCost.toFixed(2)}
            </span>
          </div>
        </div>

        <AddPartDialog
          open={addOpen}
          onOpenChange={setAddOpen}
          workOrderId={workOrder.id}
        />
      </CardContent>
    </Card>
  );
}

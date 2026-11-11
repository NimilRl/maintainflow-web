/**
 * @file EquipmentDowntimeSection.tsx
 * @description Section F: Equipment downtime tracking strictly separate from technician labor.
 * Tracks line stoppage start/end, impact, reasons, total hours, and calculated financial loss.
 */
"use client";

import React, { useState } from "react";
import { format, parseISO } from "date-fns";
import { Plus, Timer } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { PrototypeWorkOrder } from "../../types";
import { AddDowntimeDialog } from "../AddDowntimeDialog";

export interface EquipmentDowntimeSectionProps {
  workOrder: PrototypeWorkOrder;
}

export function EquipmentDowntimeSection({ workOrder }: EquipmentDowntimeSectionProps) {
  const [addOpen, setAddOpen] = useState(false);

  const totalDowntimeMinutes = workOrder.downtimeEntries.reduce(
    (sum, d) => sum + d.durationMinutes,
    0
  );
  const totalDowntimeHours = totalDowntimeMinutes / 60;
  const totalEstimatedLoss = workOrder.downtimeEntries.reduce(
    (sum, d) => sum + (d.totalLoss || 0),
    0
  );

  return (
    <Card className="border border-border bg-card">
      <CardHeader className="p-4 pb-2 border-b border-border/60">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle className="text-sm font-semibold flex items-center gap-2 text-foreground">
            <Timer className="w-4 h-4 text-danger" />
            <span>Section F: Equipment Downtime & Stoppage Tracking</span>
          </CardTitle>

          <Button
            variant="outline"
            size="sm"
            onClick={() => setAddOpen(true)}
            className="h-7 text-xs border-border bg-card hover:bg-muted cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 mr-1" />
            Log Machine Downtime
          </Button>
        </div>
      </CardHeader>

      <CardContent className="p-4 space-y-3.5">
        {workOrder.downtimeEntries.length === 0 ? (
          <div className="p-5 text-center text-xs text-muted-foreground italic border border-dashed rounded-lg">
            No equipment downtime recorded for this work order. Click &quot;Log Machine Downtime&quot; if the line or machine experienced an outage.
          </div>
        ) : (
          <div className="rounded border border-border overflow-hidden">
            <Table>
              <TableHeader className="bg-muted/60 text-xs">
                <TableRow className="border-border">
                  <TableHead className="h-8">Downtime Start</TableHead>
                  <TableHead className="h-8">Downtime End</TableHead>
                  <TableHead className="h-8 text-right">Duration</TableHead>
                  <TableHead className="h-8">Production Impact</TableHead>
                  <TableHead className="h-8">Primary Reason</TableHead>
                  <TableHead className="h-8 text-right">Estimated Financial Loss</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody className="text-xs">
                {workOrder.downtimeEntries.map((entry) => (
                  <TableRow key={entry.id} className="border-border-subtle">
                    <TableCell className="font-mono text-muted-foreground py-2">
                      {format(parseISO(entry.startTime), "MMM dd, HH:mm")}
                    </TableCell>
                    <TableCell className="font-mono text-muted-foreground py-2">
                      {entry.endTime
                        ? format(parseISO(entry.endTime), "MMM dd, HH:mm")
                        : "Ongoing"}
                    </TableCell>
                    <TableCell className="font-mono text-right font-bold text-danger py-2">
                      {(entry.durationMinutes / 60).toFixed(1)} hrs
                    </TableCell>
                    <TableCell className="py-2">
                      <span className="capitalize font-medium text-foreground">
                        {entry.productionImpact.replace("_", " ")}
                      </span>
                    </TableCell>
                    <TableCell className="text-foreground max-w-[220px] truncate py-2">
                      {entry.reason}
                    </TableCell>
                    <TableCell className="font-mono text-right text-danger font-semibold py-2">
                      {entry.totalLoss
                        ? `$${entry.totalLoss.toLocaleString()}`
                        : "—"}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}

        {/* Downtime Metric Summary */}
        <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-lg bg-danger/10 border border-danger/20 text-xs">
          <div>
            <span className="text-muted-foreground block text-[11px]">Total Machine Stoppage:</span>
            <span className="font-mono font-bold text-danger text-base">
              {totalDowntimeHours.toFixed(2)} hours
            </span>
          </div>

          <div className="text-right">
            <span className="text-muted-foreground block text-[11px]">Total Estimated Production Loss:</span>
            <span className="font-mono font-bold text-danger text-base">
              ${totalEstimatedLoss.toLocaleString()}
            </span>
          </div>
        </div>

        <AddDowntimeDialog
          open={addOpen}
          onOpenChange={setAddOpen}
          workOrderId={workOrder.id}
        />
      </CardContent>
    </Card>
  );
}

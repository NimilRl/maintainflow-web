/**
 * @file AddDowntimeDialog.tsx
 * @description Dialog to log machine downtime events separately from technician labor.
 * Tracks equipment start, stop, duration, downtime reason, production impact, and financial loss estimates.
 */
"use client";

import React, { useState } from "react";
import { AlertTriangle, Clock } from "lucide-react";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { PrototypeProductionImpact } from "../types";
import { usePrototypeStore } from "../store/prototypeStore";

export interface AddDowntimeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  workOrderId: string;
}

const DOWNTIME_REASONS = [
  "Catastrophic mechanical failure",
  "Electrical trip / power loss",
  "Hydraulic pressure loss",
  "Emergency stop triggered",
  "Awaiting technician arrival",
  "Awaiting replacement spare parts",
  "Scheduled preventive maintenance window",
  "Other downtime cause",
];

export function AddDowntimeDialog({
  open,
  onOpenChange,
  workOrderId,
}: AddDowntimeDialogProps) {
  const { addDowntimeEntry } = usePrototypeStore();
  const [startTime, setStartTime] = useState(
    new Date(Date.now() - 3600000).toISOString().slice(0, 16)
  );
  const [endTime, setEndTime] = useState(new Date().toISOString().slice(0, 16));
  const [durationMinutes, setDurationMinutes] = useState(60);
  const [reason, setReason] = useState(DOWNTIME_REASONS[0]);
  const [productionImpact, setProductionImpact] =
    useState<PrototypeProductionImpact>("production_stopped");
  const [lossPerHour, setLossPerHour] = useState("2500");
  const [notes, setNotes] = useState("");

  const lossPerHourNum = parseFloat(lossPerHour) || 0;
  const durationHours = durationMinutes / 60;
  const totalFinancialLoss = durationHours * lossPerHourNum;

  const handleSave = () => {
    addDowntimeEntry(workOrderId, {
      startTime,
      endTime,
      durationMinutes,
      reason,
      productionImpact,
      lossEstimatePerHour: lossPerHourNum,
      totalLoss: Math.round(totalFinancialLoss),
      loggedBy: "Plant Floor System",
      notes: notes.trim() || undefined,
    });

    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md bg-card border-border">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-danger" />
            Log Equipment Downtime
          </DialogTitle>
          <DialogDescription>
            Record equipment stoppage time and estimated production loss independently of labor logs.
          </DialogDescription>
        </DialogHeader>

        <div className="py-2 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-foreground">Downtime Start</label>
              <Input
                type="datetime-local"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="h-8 text-xs bg-card border-border"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-foreground">Downtime End</label>
              <Input
                type="datetime-local"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="h-8 text-xs bg-card border-border"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-foreground">Duration (Minutes)</label>
              <Input
                type="number"
                min="1"
                step="5"
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(parseInt(e.target.value, 10) || 0)}
                className="h-8 text-xs bg-card border-border"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-foreground">Production Impact</label>
              <Select
                value={productionImpact}
                onValueChange={(val) => {
                  if (val) setProductionImpact(val as PrototypeProductionImpact);
                }}
              >
                <SelectTrigger className="h-8 text-xs bg-card border-border">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="production_stopped">Production Stopped</SelectItem>
                  <SelectItem value="reduced_production">Reduced Production</SelectItem>
                  <SelectItem value="no_impact">No Impact</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-foreground">Primary Stoppage Reason</label>
            <Select
              value={reason}
              onValueChange={(val) => {
                if (val) setReason(val);
              }}
            >
              <SelectTrigger className="h-9 text-xs bg-card border-border">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {DOWNTIME_REASONS.map((r) => (
                  <SelectItem key={r} value={r}>
                    {r}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-foreground">Estimated Line Cost / Hour ($)</label>
            <Input
              type="number"
              value={lossPerHour}
              onChange={(e) => setLossPerHour(e.target.value)}
              className="h-8 text-xs bg-card border-border"
            />
          </div>

          <div className="p-2.5 rounded bg-muted/60 border border-border flex items-center justify-between text-xs">
            <span className="text-muted-foreground">
              Total Downtime: <strong className="text-foreground">{durationHours.toFixed(2)} hrs</strong>
            </span>
            <span className="font-mono font-bold text-danger text-sm">
              Est. Loss: ${Math.round(totalFinancialLoss).toLocaleString()}
            </span>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-foreground">Operational Notes</label>
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Line backed up to station 4; operators reassigned..."
              rows={2}
              className="text-xs bg-card border-border"
            />
          </div>
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSave} className="bg-primary text-primary-foreground">
            Save Downtime Record
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

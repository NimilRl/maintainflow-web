/**
 * @file AddLaborDialog.tsx
 * @description Dialog to log technician labor hours, duration, break time, and hourly rates.
 */
"use client";

import React, { useState } from "react";
import { Clock, Plus } from "lucide-react";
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
import { MOCK_TECHNICIANS } from "../mock-data";
import { usePrototypeStore } from "../store/prototypeStore";

export interface AddLaborDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  workOrderId: string;
}

export function AddLaborDialog({
  open,
  onOpenChange,
  workOrderId,
}: AddLaborDialogProps) {
  const { addLaborEntry } = usePrototypeStore();
  const [selectedTechId, setSelectedTechId] = useState(MOCK_TECHNICIANS[0].id);
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [startTime, setStartTime] = useState("08:00");
  const [stopTime, setStopTime] = useState("11:30");
  const [durationMinutes, setDurationMinutes] = useState(210);
  const [breakMinutes, setBreakMinutes] = useState(15);
  const [notes, setNotes] = useState("");

  const tech = MOCK_TECHNICIANS.find((t) => t.id === selectedTechId) || MOCK_TECHNICIANS[0];
  const netDurationHours = Math.max(0, (durationMinutes - breakMinutes) / 60);
  const totalCost = netDurationHours * tech.hourlyRate;

  const handleSave = () => {
    addLaborEntry(workOrderId, {
      technicianId: tech.id,
      technicianName: tech.name,
      date,
      startTime,
      stopTime,
      durationMinutes,
      breakMinutes,
      hourlyRate: tech.hourlyRate,
      notes: notes.trim() || undefined,
    });

    onOpenChange(false);
    setNotes("");
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md bg-card border-border">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Clock className="w-5 h-5 text-primary" />
            Log Technician Labor
          </DialogTitle>
          <DialogDescription>
            Record work time spent on this work order for costing and technician productivity.
          </DialogDescription>
        </DialogHeader>

        <div className="py-2 space-y-3">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-foreground">Technician</label>
            <Select
              value={selectedTechId}
              onValueChange={(val) => {
                if (val) setSelectedTechId(val);
              }}
            >
              <SelectTrigger className="h-9 text-xs bg-card border-border">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {MOCK_TECHNICIANS.map((t) => (
                  <SelectItem key={t.id} value={t.id}>
                    {t.name} (${t.hourlyRate}/hr)
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-foreground">Date</label>
              <Input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="h-8 text-xs bg-card border-border"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-foreground">Start Time</label>
              <Input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="h-8 text-xs bg-card border-border"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-foreground">Stop Time</label>
              <Input
                type="time"
                value={stopTime}
                onChange={(e) => setStopTime(e.target.value)}
                className="h-8 text-xs bg-card border-border"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-foreground">Duration (Minutes)</label>
              <Input
                type="number"
                min="5"
                step="5"
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(parseInt(e.target.value, 10) || 0)}
                className="h-8 text-xs bg-card border-border"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-foreground">Break (Minutes)</label>
              <Input
                type="number"
                min="0"
                step="5"
                value={breakMinutes}
                onChange={(e) => setBreakMinutes(parseInt(e.target.value, 10) || 0)}
                className="h-8 text-xs bg-card border-border"
              />
            </div>
          </div>

          {/* Cost preview ledger */}
          <div className="p-2.5 rounded bg-muted/50 border border-border flex items-center justify-between text-xs">
            <span className="text-muted-foreground">
              Net: <strong className="text-foreground">{netDurationHours.toFixed(2)} hrs</strong> @ ${tech.hourlyRate}/hr
            </span>
            <span className="font-mono font-bold text-sm text-foreground">
              ${totalCost.toFixed(2)}
            </span>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-foreground">Work Performed Notes</label>
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="What specific tasks were completed during this block..."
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
            Save Labor Entry
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

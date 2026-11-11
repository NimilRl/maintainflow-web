/**
 * @file LaborTrackingSection.tsx
 * @description Section E: Detailed technician labor tracking, multiple time logs,
 * break durations, hourly rates, calculated costs, and an interactive active timer.
 */
"use client";

import React, { useState, useEffect } from "react";
import { Clock, Plus, Play, Pause } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { PrototypeWorkOrder } from "../../types";
import { AddLaborDialog } from "../AddLaborDialog";
import { usePrototypeStore } from "../../store/prototypeStore";

export interface LaborTrackingSectionProps {
  workOrder: PrototypeWorkOrder;
}

export function LaborTrackingSection({ workOrder }: LaborTrackingSectionProps) {
  const { addLaborEntry } = usePrototypeStore();
  const [addOpen, setAddOpen] = useState(false);

  // Live Timer State (Simulates a technician clocking in/out)
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isTimerRunning) {
      interval = setInterval(() => {
        setElapsedSeconds((prev) => prev + 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isTimerRunning]);

  const handleStopAndSaveTimer = () => {
    setIsTimerRunning(false);
    const durationMins = Math.max(1, Math.round(elapsedSeconds / 60));
    addLaborEntry(workOrder.id, {
      technicianId: "tech-1",
      technicianName: "Marcus Vance",
      date: new Date().toISOString().slice(0, 10),
      startTime: new Date(Date.now() - elapsedSeconds * 1000).toTimeString().slice(0, 5),
      stopTime: new Date().toTimeString().slice(0, 5),
      durationMinutes: durationMins,
      breakMinutes: 0,
      hourlyRate: 58,
      notes: "Logged via live mobile stopwatch timer",
    });
    setElapsedSeconds(0);
  };

  const totalMinutes = workOrder.laborEntries.reduce(
    (sum, l) => sum + (l.durationMinutes - l.breakMinutes),
    0
  );
  const totalHours = totalMinutes / 60;
  const totalCost = workOrder.laborEntries.reduce((sum, l) => sum + l.laborCost, 0);

  const formatTimer = (totalSec: number) => {
    const hrs = Math.floor(totalSec / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;
    return `${hrs.toString().padStart(2, "0")}:${mins
      .toString()
      .padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  return (
    <Card className="border border-border bg-card">
      <CardHeader className="p-4 pb-2 border-b border-border/60">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle className="text-sm font-semibold flex items-center gap-2 text-foreground">
            <Clock className="w-4 h-4 text-primary" />
            <span>Section E: Technician Labor Tracking</span>
          </CardTitle>

          <div className="flex items-center gap-2">
            {/* Live Stopwatch widget */}
            {isTimerRunning ? (
              <div className="flex items-center gap-2 px-2.5 py-1 rounded-md bg-progress/15 border border-progress/30 text-progress text-xs font-mono font-bold">
                <span className="w-2 h-2 rounded-full bg-progress animate-pulse" />
                <span>{formatTimer(elapsedSeconds)}</span>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={handleStopAndSaveTimer}
                  className="h-6 px-1.5 text-xs text-progress hover:bg-progress/20 font-sans cursor-pointer"
                >
                  <Pause className="w-3 h-3 mr-1" />
                  Stop & Log
                </Button>
              </div>
            ) : (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsTimerRunning(true)}
                className="h-7 text-xs border-progress/40 text-progress hover:bg-progress/10 cursor-pointer"
              >
                <Play className="w-3 h-3 mr-1 fill-current" />
                Start Work Timer
              </Button>
            )}

            <Button
              variant="outline"
              size="sm"
              onClick={() => setAddOpen(true)}
              className="h-7 text-xs border-border bg-card hover:bg-muted cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 mr-1" />
              Add Manual Log
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-4 space-y-3.5">
        {workOrder.laborEntries.length === 0 ? (
          <div className="p-6 text-center text-xs text-muted-foreground italic border border-dashed rounded-lg">
            No technician labor hours logged yet. Start the work timer or click &quot;Add Manual Log&quot; to record time.
          </div>
        ) : (
          <div className="rounded border border-border overflow-hidden">
            <Table>
              <TableHeader className="bg-muted/60 text-xs">
                <TableRow className="border-border">
                  <TableHead className="h-8">Technician</TableHead>
                  <TableHead className="h-8">Date</TableHead>
                  <TableHead className="h-8">Time Window</TableHead>
                  <TableHead className="h-8 text-right">Net Duration</TableHead>
                  <TableHead className="h-8 text-right">Rate</TableHead>
                  <TableHead className="h-8 text-right">Labor Cost</TableHead>
                  <TableHead className="h-8">Task Notes</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody className="text-xs">
                {workOrder.laborEntries.map((entry) => {
                  const netMins = entry.durationMinutes - entry.breakMinutes;
                  return (
                    <TableRow key={entry.id} className="border-border-subtle">
                      <TableCell className="font-medium text-foreground py-2">
                        {entry.technicianName}
                      </TableCell>
                      <TableCell className="font-mono text-muted-foreground py-2">
                        {entry.date}
                      </TableCell>
                      <TableCell className="font-mono text-muted-foreground py-2">
                        {entry.startTime} – {entry.stopTime}
                        {entry.breakMinutes > 0 && ` (${entry.breakMinutes}m break)`}
                      </TableCell>
                      <TableCell className="font-mono text-right font-semibold text-foreground py-2">
                        {(netMins / 60).toFixed(2)} hrs
                      </TableCell>
                      <TableCell className="font-mono text-right text-muted-foreground py-2">
                        ${entry.hourlyRate}/hr
                      </TableCell>
                      <TableCell className="font-mono text-right font-bold text-foreground py-2">
                        ${entry.laborCost.toFixed(2)}
                      </TableCell>
                      <TableCell className="text-muted-foreground max-w-[200px] truncate py-2">
                        {entry.notes || "—"}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}

        {/* Labor Summary Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-lg bg-muted/40 border border-border text-xs">
          <div className="flex items-center gap-4">
            <div>
              <span className="text-muted-foreground block text-[11px]">Total Labor Entries:</span>
              <strong className="text-foreground">{workOrder.laborEntries.length} entries</strong>
            </div>
            <div>
              <span className="text-muted-foreground block text-[11px]">Total Actual Labor:</span>
              <span className="font-mono font-bold text-foreground text-sm">
                {totalHours.toFixed(2)} hrs
              </span>
            </div>
          </div>

          <div className="text-right">
            <span className="text-muted-foreground block text-[11px]">Cumulative Labor Cost:</span>
            <span className="font-mono font-bold text-sm text-foreground">
              ${totalCost.toFixed(2)}
            </span>
          </div>
        </div>

        <AddLaborDialog
          open={addOpen}
          onOpenChange={setAddOpen}
          workOrderId={workOrder.id}
        />
      </CardContent>
    </Card>
  );
}

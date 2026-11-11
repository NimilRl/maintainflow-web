/**
 * @file ProceduresChecklistSection.tsx
 * @description Section I: Standard operating procedures with interactive Pass / Fail / N/A items,
 * quantitative measurement recordings, technician notes, completion progress meter, and sign-off.
 */
"use client";

import React from "react";
import { CheckSquare, CheckCircle2, UserCheck } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { PrototypeWorkOrder, PrototypeChecklistItem } from "../../types";
import { usePrototypeStore } from "../../store/prototypeStore";

export interface ProceduresChecklistSectionProps {
  workOrder: PrototypeWorkOrder;
}

export function ProceduresChecklistSection({ workOrder }: ProceduresChecklistSectionProps) {
  const { updateChecklistItem, signOffProcedure } = usePrototypeStore();
  const procedure = workOrder.procedure;

  if (!procedure) {
    return (
      <Card className="border border-border bg-card">
        <CardContent className="p-6 text-center text-xs text-muted-foreground italic">
          No formal SOP procedure attached to this work order.
        </CardContent>
      </Card>
    );
  }

  const items = procedure.checklistItems;
  const completedCount = items.filter(
    (i) => i.status === "pass" || i.status === "fail" || i.status === "na"
  ).length;
  const progressPercent = items.length > 0 ? Math.round((completedCount / items.length) * 100) : 0;

  const handleStatusChange = (itemId: string, status: PrototypeChecklistItem["status"]) => {
    updateChecklistItem(workOrder.id, itemId, { status });
  };

  const handleMeasurementChange = (itemId: string, val: string) => {
    updateChecklistItem(workOrder.id, itemId, { measurementValue: val });
  };

  const handleNotesChange = (itemId: string, notes: string) => {
    updateChecklistItem(workOrder.id, itemId, { technicianNotes: notes });
  };

  return (
    <Card className="border border-border bg-card">
      <CardHeader className="p-4 pb-2 border-b border-border/60">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle className="text-sm font-semibold flex items-center gap-2 text-foreground">
            <CheckSquare className="w-4 h-4 text-primary" />
            <span>Section I: Standard Operating Procedure & Checklists</span>
          </CardTitle>

          <div className="flex items-center gap-2 text-xs">
            <span className="text-muted-foreground">Progress:</span>
            <span className="font-mono font-bold text-foreground">{progressPercent}%</span>
            <div className="w-20 h-2 bg-muted rounded-full overflow-hidden">
              <div
                className="h-full bg-primary transition-all duration-300"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-4 space-y-4">
        {/* Procedure Title & Description */}
        <div className="p-3 rounded-lg bg-muted/40 border border-border flex items-center justify-between">
          <div>
            <div className="text-xs font-semibold text-foreground">{procedure.title}</div>
            <div className="text-[11px] text-muted-foreground">{procedure.description}</div>
          </div>
          {procedure.isSignedOff && (
            <Badge variant="outline" className="text-xs bg-success/15 text-success border-success/30 gap-1 font-semibold">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Procedure Certified
            </Badge>
          )}
        </div>

        {/* Interactive Checklist Items */}
        <div className="space-y-2.5">
          {items.map((item, idx) => {
            const hasMeasurement = item.unit !== undefined;
            return (
              <div
                key={item.id}
                className="p-3 rounded-lg border border-border bg-card space-y-2 text-xs transition-colors hover:border-border/80"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="space-y-0.5">
                    <span className="font-semibold text-foreground">
                      {idx + 1}. {item.title}
                    </span>
                    {item.description && (
                      <p className="text-[11px] text-muted-foreground">{item.description}</p>
                    )}
                  </div>

                  {/* Pass / Fail / N/A Toggle */}
                  <div className="flex items-center gap-1 shrink-0 self-start sm:self-auto">
                    <button
                      type="button"
                      onClick={() => handleStatusChange(item.id, "pass")}
                      className={cn(
                        "px-2.5 py-1 rounded text-xs font-semibold transition-colors cursor-pointer border",
                        item.status === "pass"
                          ? "bg-success text-success-foreground border-success"
                          : "border-border hover:bg-muted text-muted-foreground"
                      )}
                    >
                      Pass
                    </button>
                    <button
                      type="button"
                      onClick={() => handleStatusChange(item.id, "fail")}
                      className={cn(
                        "px-2.5 py-1 rounded text-xs font-semibold transition-colors cursor-pointer border",
                        item.status === "fail"
                          ? "bg-danger text-destructive-foreground border-danger"
                          : "border-border hover:bg-muted text-muted-foreground"
                      )}
                    >
                      Fail
                    </button>
                    <button
                      type="button"
                      onClick={() => handleStatusChange(item.id, "na")}
                      className={cn(
                        "px-2.5 py-1 rounded text-xs font-semibold transition-colors cursor-pointer border",
                        item.status === "na"
                          ? "bg-muted-foreground text-background border-muted-foreground"
                          : "border-border hover:bg-muted text-muted-foreground"
                      )}
                    >
                      N/A
                    </button>
                  </div>
                </div>

                {/* Quantitative Measurement Field */}
                {hasMeasurement && (
                  <div className="flex items-center gap-2 p-2 rounded bg-muted/40 border border-border-subtle">
                    <span className="text-[11px] text-muted-foreground">Recorded Measurement:</span>
                    <Input
                      value={item.measurementValue || ""}
                      onChange={(e) => handleMeasurementChange(item.id, e.target.value)}
                      placeholder={`e.g. 0.02`}
                      className="w-24 h-7 text-xs bg-card border-border font-mono font-bold"
                    />
                    <span className="text-xs font-mono text-muted-foreground">{item.unit}</span>
                    {item.minAcceptable && item.maxAcceptable && (
                      <span className="text-[11px] text-muted-foreground ml-auto">
                        Acceptable Spec: {item.minAcceptable} – {item.maxAcceptable} {item.unit}
                      </span>
                    )}
                  </div>
                )}

                {/* Technician Notes input */}
                <div className="pt-1">
                  <Input
                    value={item.technicianNotes || ""}
                    onChange={(e) => handleNotesChange(item.id, e.target.value)}
                    placeholder="Technician observation note for this step..."
                    className="h-7 text-xs bg-muted/20 border-border text-foreground"
                  />
                </div>
              </div>
            );
          })}
        </div>

        {/* Procedure Sign-off action */}
        {!procedure.isSignedOff && progressPercent === 100 && (
          <div className="p-3 rounded-lg border border-primary/30 bg-primary/10 flex items-center justify-between text-xs">
            <span className="text-foreground font-semibold">
              All checklist steps completed. Ready for technician sign-off.
            </span>
            <Button
              size="sm"
              onClick={() => signOffProcedure(workOrder.id, "Marcus Vance")}
              className="bg-primary text-primary-foreground h-8 text-xs cursor-pointer font-semibold"
            >
              <UserCheck className="w-3.5 h-3.5 mr-1" />
              Sign Off Procedure
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

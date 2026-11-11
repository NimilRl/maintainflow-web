/**
 * @file FailureAnalysisSection.tsx
 * @description Section D: Reliability engineering failure analysis:
 * problem code, symptoms, root cause (5-Whys), remedy, corrective actions, and recurring failure tracking.
 */
import React from "react";
import { AlertTriangle, RotateCcw, CheckCircle2, ShieldAlert } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { PrototypeWorkOrder } from "../../types";

export interface FailureAnalysisSectionProps {
  workOrder: PrototypeWorkOrder;
}

export function FailureAnalysisSection({ workOrder }: FailureAnalysisSectionProps) {
  const fa = workOrder.failureAnalysis;

  return (
    <Card className="border border-border bg-card">
      <CardHeader className="p-4 pb-2 border-b border-border/60">
        <CardTitle className="text-sm font-semibold flex items-center justify-between text-foreground">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-warning" />
            <span>Section D: Failure Analysis & Reliability Engineering</span>
          </div>

          {fa.isRecurring && (
            <Badge variant="outline" className="text-xs bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30 gap-1">
              <RotateCcw className="w-3 h-3" />
              Recurring Failure ({fa.previousFailureReference || "Past WO"})
            </Badge>
          )}
        </CardTitle>
      </CardHeader>

      <CardContent className="p-4 space-y-3.5 text-xs">
        {/* Codes & Classification */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 rounded-lg bg-muted/40 border border-border">
          <div>
            <span className="text-muted-foreground block text-[11px]">Failure Classification</span>
            <span className="font-semibold text-foreground text-sm">{fa.failureType}</span>
          </div>
          <div>
            <span className="text-muted-foreground block text-[11px]">Standard Problem Code</span>
            <span className="font-mono font-bold text-foreground bg-card px-2 py-0.5 rounded border border-border inline-block">
              {fa.problemCode}
            </span>
          </div>
        </div>

        {/* Symptoms */}
        <div className="space-y-1">
          <span className="font-semibold text-muted-foreground uppercase tracking-wider block">
            Observed Physical Symptoms
          </span>
          <div className="flex flex-wrap gap-1.5">
            {fa.symptoms.map((s, idx) => (
              <span
                key={idx}
                className="px-2.5 py-1 rounded-md bg-muted text-foreground border border-border font-medium"
              >
                • {s}
              </span>
            ))}
          </div>
        </div>

        {/* Failure Description */}
        {fa.failureDescription && (
          <div className="space-y-1">
            <span className="font-semibold text-muted-foreground uppercase tracking-wider block">
              Mechanistic Failure Description
            </span>
            <p className="p-2.5 rounded bg-card border border-border text-foreground leading-relaxed">
              {fa.failureDescription}
            </p>
          </div>
        )}

        {/* Root Cause & Corrective Action */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          <div className="p-3 rounded-lg border border-border bg-card space-y-1">
            <span className="font-semibold text-danger flex items-center gap-1 text-xs">
              <AlertTriangle className="w-3.5 h-3.5" />
              Root Cause (5-Whys Analysis)
            </span>
            <p className="text-foreground leading-relaxed">
              {fa.rootCause || fa.cause || "Under active technician investigation during disassembly."}
            </p>
          </div>

          <div className="p-3 rounded-lg border border-border bg-card space-y-1">
            <span className="font-semibold text-success flex items-center gap-1 text-xs">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Permanent Corrective Action
            </span>
            <p className="text-foreground leading-relaxed">
              {fa.correctiveAction || fa.remedy || "Replace component with OEM parts and retorque to specification."}
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

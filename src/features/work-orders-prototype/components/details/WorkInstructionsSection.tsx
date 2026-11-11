/**
 * @file WorkInstructionsSection.tsx
 * @description Section C: Maintenance and repair standard work instructions,
 * technician trade skills, and technical document references.
 */
import React from "react";
import { BookOpen, ExternalLink } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { PrototypeWorkOrder } from "../../types";

export interface WorkInstructionsSectionProps {
  workOrder: PrototypeWorkOrder;
}

export function WorkInstructionsSection({ workOrder }: WorkInstructionsSectionProps) {
  return (
    <Card className="border border-border bg-card">
      <CardHeader className="p-4 pb-2 border-b border-border/60">
        <CardTitle className="text-sm font-semibold flex items-center gap-2 text-foreground">
          <BookOpen className="w-4 h-4 text-primary" />
          Section C: Standard Work Instructions & Technical Procedures
        </CardTitle>
      </CardHeader>

      <CardContent className="p-4 space-y-4 text-xs">
        {/* Step-by-step Repair Instructions */}
        <div className="space-y-1.5">
          <span className="font-semibold text-muted-foreground uppercase tracking-wider block">
            Repair Execution Instructions
          </span>
          <div className="p-3 rounded-lg bg-muted/30 border border-border leading-relaxed text-foreground whitespace-pre-wrap font-sans">
            {workOrder.repairInstructions ||
              "1. Isolate and verify LOTO.\n2. Dismantle inspection cover.\n3. Execute replacement or service per SOP.\n4. Clean and test rotation."}
          </div>
        </div>

        {/* Maintenance Notes */}
        {workOrder.maintenanceNotes && (
          <div className="space-y-1">
            <span className="font-semibold text-muted-foreground uppercase tracking-wider block">
              Field Technician Notes & Caveats
            </span>
            <p className="p-2.5 rounded bg-muted/20 border border-border text-foreground">
              {workOrder.maintenanceNotes}
            </p>
          </div>
        )}

        {/* Required Skills & Technical References */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          <div className="space-y-1.5">
            <span className="font-semibold text-muted-foreground uppercase tracking-wider block">
              Required Certified Skills
            </span>
            <div className="flex flex-wrap gap-1.5">
              {workOrder.requiredSkills.map((skill) => (
                <Badge
                  key={skill}
                  variant="outline"
                  className="bg-card border-border text-foreground text-[11px]"
                >
                  ✓ {skill}
                </Badge>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="font-semibold text-muted-foreground uppercase tracking-wider block">
              Technical Manual References
            </span>
            <div className="space-y-1">
              {(workOrder.technicalReferences || ["OEM Technical Manual §4", "Plant SOP-MECH-04"]).map(
                (ref, i) => (
                  <div
                    key={i}
                    className="flex items-center gap-1.5 text-muted-foreground font-mono text-[11px]"
                  >
                    <ExternalLink className="w-3 h-3 text-primary shrink-0" />
                    <span>{ref}</span>
                  </div>
                )
              )}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

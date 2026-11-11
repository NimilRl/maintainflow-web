/**
 * @file SafetyComplianceSection.tsx
 * @description Section H: Industrial safety & statutory compliance:
 * LOTO lock status, permit requirements, mandatory PPE checklist, hazard assessment,
 * and digital safety sign-off verification.
 */
"use client";

import React, { useState } from "react";
import { format, parseISO } from "date-fns";
import { Shield, ShieldAlert, CheckCircle2, Lock, AlertTriangle, UserCheck } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { PrototypeWorkOrder } from "../../types";
import { usePrototypeStore } from "../../store/prototypeStore";

export interface SafetyComplianceSectionProps {
  workOrder: PrototypeWorkOrder;
}

export function SafetyComplianceSection({ workOrder }: SafetyComplianceSectionProps) {
  const { signOffSafety } = usePrototypeStore();
  const [technicianSignName] = useState("Marcus Vance");
  const safety = workOrder.safety;

  const handleSignOff = () => {
    signOffSafety(workOrder.id, technicianSignName);
  };

  return (
    <Card className="border border-border bg-card">
      <CardHeader className="p-4 pb-2 border-b border-border/60">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-semibold flex items-center gap-2 text-foreground">
            <Shield className="w-4 h-4 text-primary" />
            <span>Section H: Safety & Environmental Compliance (EHS)</span>
          </CardTitle>

          {safety.safetySignedOff ? (
            <Badge variant="outline" className="text-xs bg-success/15 text-success border-success/30 gap-1 font-semibold">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Safety Sign-off Verified
            </Badge>
          ) : (
            <Badge variant="outline" className="text-xs bg-warning/15 text-warning border-warning/30 gap-1 font-semibold">
              <AlertTriangle className="w-3.5 h-3.5" />
              Pending Pre-Task Sign-off
            </Badge>
          )}
        </div>
      </CardHeader>

      <CardContent className="p-4 space-y-4 text-xs">
        {/* LOTO and Permit Bar */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="p-3 rounded-lg border border-border bg-muted/30 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Lock className="w-4 h-4 text-danger shrink-0" />
              <div>
                <span className="font-semibold text-foreground block">Lockout / Tagout (LOTO)</span>
                <span className="text-muted-foreground text-[11px]">
                  {safety.lotoRequired ? "Mandatory Zero Electrical Potential" : "Not Required"}
                </span>
              </div>
            </div>
            <Badge
              variant="outline"
              className={
                safety.lotoStatus === "active"
                  ? "bg-danger/15 text-danger border-danger/30 font-bold"
                  : safety.lotoStatus === "cleared"
                  ? "bg-success/15 text-success border-success/30"
                  : "bg-muted text-muted-foreground"
              }
            >
              {safety.lotoStatus?.toUpperCase() || "PENDING"}
            </Badge>
          </div>

          <div className="p-3 rounded-lg border border-border bg-muted/30 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <ShieldAlert className="w-4 h-4 text-warning shrink-0" />
              <div>
                <span className="font-semibold text-foreground block">Special Safety Permit</span>
                <span className="text-muted-foreground text-[11px] capitalize">
                  {safety.permitRequired.replace("_", " ")}
                </span>
              </div>
            </div>
            <Badge variant="outline" className="text-[11px] uppercase border-border font-medium">
              {safety.permitRequired === "none" ? "Standard" : "Permit Active"}
            </Badge>
          </div>
        </div>

        {/* PPE Requirements */}
        <div className="space-y-1.5">
          <span className="font-semibold text-muted-foreground uppercase tracking-wider block">
            Required Personal Protective Equipment (PPE)
          </span>
          <div className="flex flex-wrap gap-1.5">
            {safety.ppeRequirements.map((ppe) => (
              <span
                key={ppe}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-muted/80 border border-border text-foreground font-medium"
              >
                ✓ {ppe}
              </span>
            ))}
          </div>
        </div>

        {/* Hazard Assessment & Instructions */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="p-3 rounded-lg border border-border bg-card space-y-1">
            <span className="font-semibold text-foreground block">Hazard Assessment Notes</span>
            <p className="text-muted-foreground leading-relaxed">
              {safety.hazardAssessment || "Standard industrial hazards applicable."}
            </p>
          </div>

          <div className="p-3 rounded-lg border border-border bg-card space-y-1">
            <span className="font-semibold text-foreground block">Safety Action Instructions</span>
            <p className="text-muted-foreground leading-relaxed">
              {safety.safetyInstructions || "Ensure perimeter barrier tape and safety locks deployed."}
            </p>
          </div>
        </div>

        {/* Digital Sign-off Banner */}
        <div className="p-3 rounded-lg border border-border bg-muted/40 flex flex-wrap items-center justify-between gap-3">
          {safety.safetySignedOff ? (
            <div className="flex items-center gap-2 text-success">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>
                Safety verified and digitally certified by{" "}
                <strong className="text-foreground">{safety.signedBy}</strong> on{" "}
                {safety.signedAt ? format(parseISO(safety.signedAt), "MMM dd, yyyy HH:mm") : "Today"}
              </span>
            </div>
          ) : (
            <div className="flex items-center justify-between w-full gap-3">
              <div className="text-warning flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>Pre-task safety inspection must be certified before starting mechanical work.</span>
              </div>
              <Button
                size="sm"
                onClick={handleSignOff}
                className="bg-primary text-primary-foreground h-8 text-xs font-semibold cursor-pointer shrink-0"
              >
                <UserCheck className="w-3.5 h-3.5 mr-1.5" />
                Sign Off Safety
              </Button>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

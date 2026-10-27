"use client";

import React from "react";
import { Zap } from "lucide-react";
import { SoonRoutePlaceholder } from "@/components/shared/SoonRoutePlaceholder";

export default function AutomationsPage() {
  return (
    <SoonRoutePlaceholder
      icon={Zap}
      title="Automations"
      description="Automate preventive maintenance triggers, status transitions, and webhook notifications based on sensor readings and schedule events."
      roadmapQuarter="Q2 2026"
    />
  );
}

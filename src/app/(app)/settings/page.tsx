"use client";

import React from "react";
import { Settings } from "lucide-react";
import { SoonRoutePlaceholder } from "@/components/shared/SoonRoutePlaceholder";

export default function SettingsPage() {
  return (
    <SoonRoutePlaceholder
      icon={Settings}
      title="Settings"
      description="Manage organizational configurations, feature flags, custom fields, and workspace preferences."
      roadmapQuarter="Q2 2026"
    />
  );
}

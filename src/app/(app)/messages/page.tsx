"use client";

import React from "react";
import { MessageSquare } from "lucide-react";
import { SoonRoutePlaceholder } from "@/components/shared/SoonRoutePlaceholder";

export default function MessagesPage() {
  return (
    <SoonRoutePlaceholder
      icon={MessageSquare}
      title="Messages"
      description="In-app real-time technician chat, shift handoffs, and work order comment threads."
      roadmapQuarter="Q3 2026"
    />
  );
}

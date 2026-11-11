/**
 * @file WorkOrderDetailView.tsx
 * @description Comprehensive manufacturing Work Order Detail view composed of
 * Sections A through L, status header, tabbed operational sections, and real-time activity feed.
 */
"use client";

import React, { useState } from "react";
import {
  FileText,
  Wrench,
  Clock,
  Package,
  Shield,
  Paperclip,
  ShieldCheck,
} from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { PrototypeWorkOrder } from "../../types";
import { WorkOrderDetailHeader } from "./WorkOrderDetailHeader";
import { OverviewSection } from "./OverviewSection";
import { EquipmentSection } from "./EquipmentSection";
import { WorkInstructionsSection } from "./WorkInstructionsSection";
import { FailureAnalysisSection } from "./FailureAnalysisSection";
import { LaborTrackingSection } from "./LaborTrackingSection";
import { EquipmentDowntimeSection } from "./EquipmentDowntimeSection";
import { PartsAndCostsSection } from "./PartsAndCostsSection";
import { SafetyComplianceSection } from "./SafetyComplianceSection";
import { ProceduresChecklistSection } from "./ProceduresChecklistSection";
import { AttachmentsSection } from "./AttachmentsSection";
import { ActivityCommentsSection } from "./ActivityCommentsSection";
import { CompletionApprovalSection } from "./CompletionApprovalSection";
import { DemoModeBadge } from "../DemoModeBadge";

export interface WorkOrderDetailViewProps {
  workOrder: PrototypeWorkOrder;
}

export function WorkOrderDetailView({ workOrder }: WorkOrderDetailViewProps) {
  const [activeTab, setActiveTab] = useState("overview");

  return (
    <div className="space-y-4 max-w-7xl mx-auto">
      {/* Demo Mode Badge */}
      <DemoModeBadge />

      {/* Top Header & Actions */}
      <WorkOrderDetailHeader workOrder={workOrder} />

      {/* 2-Column Responsive Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Column: Tabbed Sections (8 cols) */}
        <div className="lg:col-span-8 space-y-4">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <div className="overflow-x-auto scroll-thin pb-1">
              <TabsList className="bg-muted/70 p-1 h-auto flex flex-nowrap gap-1">
                <TabsTrigger
                  value="overview"
                  className="text-xs px-3 py-1.5 data-[state=active]:bg-card cursor-pointer shrink-0"
                >
                  <FileText className="w-3.5 h-3.5 mr-1.5 text-primary" />
                  Overview & Asset
                </TabsTrigger>

                <TabsTrigger
                  value="instructions"
                  className="text-xs px-3 py-1.5 data-[state=active]:bg-card cursor-pointer shrink-0"
                >
                  <Wrench className="w-3.5 h-3.5 mr-1.5 text-primary" />
                  Instructions & Failure
                </TabsTrigger>

                <TabsTrigger
                  value="labor"
                  className="text-xs px-3 py-1.5 data-[state=active]:bg-card cursor-pointer shrink-0"
                >
                  <Clock className="w-3.5 h-3.5 mr-1.5 text-primary" />
                  Labor & Downtime
                </TabsTrigger>

                <TabsTrigger
                  value="parts"
                  className="text-xs px-3 py-1.5 data-[state=active]:bg-card cursor-pointer shrink-0"
                >
                  <Package className="w-3.5 h-3.5 mr-1.5 text-primary" />
                  Parts & Costs
                </TabsTrigger>

                <TabsTrigger
                  value="safety"
                  className="text-xs px-3 py-1.5 data-[state=active]:bg-card cursor-pointer shrink-0"
                >
                  <Shield className="w-3.5 h-3.5 mr-1.5 text-primary" />
                  Safety & SOP
                </TabsTrigger>

                <TabsTrigger
                  value="attachments"
                  className="text-xs px-3 py-1.5 data-[state=active]:bg-card cursor-pointer shrink-0"
                >
                  <Paperclip className="w-3.5 h-3.5 mr-1.5 text-primary" />
                  Photos & Docs
                </TabsTrigger>

                <TabsTrigger
                  value="completion"
                  className="text-xs px-3 py-1.5 data-[state=active]:bg-card cursor-pointer shrink-0 font-semibold text-teal-600 dark:text-teal-400"
                >
                  <ShieldCheck className="w-3.5 h-3.5 mr-1.5" />
                  Sign-off
                </TabsTrigger>
              </TabsList>
            </div>

            {/* Tab 1: Overview & Asset (Sections A & B) */}
            <TabsContent value="overview" className="space-y-4 pt-3 mt-0">
              <OverviewSection workOrder={workOrder} />
              <EquipmentSection workOrder={workOrder} />
            </TabsContent>

            {/* Tab 2: Work Instructions & Failure Analysis (Sections C & D) */}
            <TabsContent value="instructions" className="space-y-4 pt-3 mt-0">
              <WorkInstructionsSection workOrder={workOrder} />
              <FailureAnalysisSection workOrder={workOrder} />
            </TabsContent>

            {/* Tab 3: Labor & Downtime (Sections E & F) */}
            <TabsContent value="labor" className="space-y-4 pt-3 mt-0">
              <LaborTrackingSection workOrder={workOrder} />
              <EquipmentDowntimeSection workOrder={workOrder} />
            </TabsContent>

            {/* Tab 4: Parts & Costs (Section G) */}
            <TabsContent value="parts" className="space-y-4 pt-3 mt-0">
              <PartsAndCostsSection workOrder={workOrder} />
            </TabsContent>

            {/* Tab 5: Safety & SOP Procedures (Sections H & I) */}
            <TabsContent value="safety" className="space-y-4 pt-3 mt-0">
              <SafetyComplianceSection workOrder={workOrder} />
              <ProceduresChecklistSection workOrder={workOrder} />
            </TabsContent>

            {/* Tab 6: Photos & Documents (Section J) */}
            <TabsContent value="attachments" className="space-y-4 pt-3 mt-0">
              <AttachmentsSection workOrder={workOrder} />
            </TabsContent>

            {/* Tab 7: Completion Handover & Review (Section L) */}
            <TabsContent value="completion" className="space-y-4 pt-3 mt-0">
              <CompletionApprovalSection workOrder={workOrder} />
            </TabsContent>
          </Tabs>
        </div>

        {/* Right Column: Activity Feed & Sidebar Snapshot (4 cols) */}
        <div className="lg:col-span-4 space-y-4">
          <ActivityCommentsSection workOrder={workOrder} />
        </div>
      </div>
    </div>
  );
}

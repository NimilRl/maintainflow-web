/**
 * @file page.tsx
 * @description Edit Manufacturing Work Order Page.
 * Route: /prototype/work-orders/[id]/edit
 * Prepopulates all data, validates changes, preserves activity history, and persists updates.
 */
"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, AlertCircle } from "lucide-react";
import { PageShell } from "@/components/shared";
import { Button } from "@/components/ui/button";
import {
  usePrototypeStore,
  WorkOrderForm,
  DemoModeBadge,
  type CreatePrototypeWorkOrderInput,
} from "@/features/work-orders-prototype";

export default function EditPrototypeWorkOrderPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { getWorkOrder, updateWorkOrder, init } = usePrototypeStore();
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    init();
  }, [init]);

  const workOrder = getWorkOrder(params.id);

  if (!workOrder) {
    return (
      <PageShell className="space-y-4">
        <div className="p-8 text-center rounded-lg border border-border bg-card space-y-3">
          <AlertCircle className="w-10 h-10 text-muted-foreground mx-auto" />
          <h2 className="text-base font-semibold text-foreground">
            Work Order Not Found
          </h2>
          <Button
            onClick={() => router.push("/prototype/work-orders")}
            variant="outline"
            size="sm"
            className="text-xs"
          >
            Back to List
          </Button>
        </div>
      </PageShell>
    );
  }

  const initialValues: Partial<CreatePrototypeWorkOrderInput> = {
    title: workOrder.title,
    description: workOrder.description,
    workType: workOrder.workType,
    priority: workOrder.priority,
    urgency: workOrder.urgency,
    category: workOrder.category,
    requestedBy: workOrder.requestedBy,
    department: workOrder.department,

    site: workOrder.site,
    location: workOrder.location,
    productionLine: workOrder.productionLine,
    assetId: workOrder.assetId,
    equipmentStatus: workOrder.equipmentStatus,
    productionImpact: workOrder.productionImpact,
    isProductionStopped: workOrder.isProductionStopped,
    expectedDowntimeHours: workOrder.expectedDowntimeHours,

    failureType: workOrder.failureAnalysis?.failureType,
    problemCode: workOrder.failureAnalysis?.problemCode,
    failureDescription: workOrder.failureAnalysis?.failureDescription,
    symptoms: workOrder.failureAnalysis?.symptoms,
    previousFailureReference: workOrder.failureAnalysis?.previousFailureReference,
    isRecurring: workOrder.failureAnalysis?.isRecurring,

    requestedDate: workOrder.requestedDate,
    scheduledStart: workOrder.scheduledStart,
    scheduledEnd: workOrder.scheduledEnd,
    dueDate: workOrder.dueDate,
    estimatedLaborHours: workOrder.estimatedLaborHours,
    assignedTechnicianIds: workOrder.assignedTechnicianIds,
    requiredSkills: workOrder.requiredSkills,

    lotoRequired: workOrder.safety?.lotoRequired,
    permitRequired: workOrder.safety?.permitRequired,
    ppeRequirements: workOrder.safety?.ppeRequirements,
    hazardAssessment: workOrder.safety?.hazardAssessment,
    safetyInstructions: workOrder.safety?.safetyInstructions,

    repairInstructions: workOrder.repairInstructions,
    maintenanceNotes: workOrder.maintenanceNotes,

    parts: workOrder.parts,
    contractorsVendors: workOrder.contractorsVendors,
    estimatedMaterialCost: workOrder.estimatedMaterialCost,
    estimatedExternalCost: workOrder.estimatedExternalCost,

    attachments: workOrder.attachments,
  };

  const handleSubmit = (data: CreatePrototypeWorkOrderInput) => {
    updateWorkOrder(workOrder.id, data);
    setSuccessMessage(`Changes to ${workOrder.woNumber} saved successfully!`);
    setTimeout(() => {
      router.push(`/prototype/work-orders/${workOrder.id}`);
    }, 1200);
  };

  return (
    <PageShell className="space-y-4">
      <DemoModeBadge />

      <div className="flex items-center justify-between">
        <Link
          href={`/prototype/work-orders/${workOrder.id}`}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Cancel & Return to Work Order
        </Link>
      </div>

      {successMessage && (
        <div className="p-4 rounded-lg bg-success/15 border border-success/30 text-success flex items-center gap-2.5 text-sm font-semibold animate-in fade-in">
          <CheckCircle2 className="w-5 h-5" />
          <span>{successMessage} Returning to work order details...</span>
        </div>
      )}

      <WorkOrderForm
        initialValues={initialValues}
        isEdit={true}
        workOrderNumber={workOrder.woNumber}
        onSubmit={handleSubmit}
        onCancel={() => router.push(`/prototype/work-orders/${workOrder.id}`)}
        submitLabel="Save Changes"
      />
    </PageShell>
  );
}


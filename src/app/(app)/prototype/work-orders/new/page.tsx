/**
 * @file page.tsx
 * @description Create New Manufacturing Work Order Page.
 * Route: /prototype/work-orders/new
 */
"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, CheckCircle2 } from "lucide-react";
import { PageShell } from "@/components/shared";
import {
  usePrototypeStore,
  WorkOrderForm,
  DemoModeBadge,
  type CreatePrototypeWorkOrderInput,
} from "@/features/work-orders-prototype";

export default function NewPrototypeWorkOrderPage() {
  const router = useRouter();
  const { createWorkOrder } = usePrototypeStore();
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const handleSubmit = (data: CreatePrototypeWorkOrderInput) => {
    const created = createWorkOrder(data);
    setSuccessMessage(`Work Order ${created.woNumber} created successfully!`);
    setTimeout(() => {
      router.push(`/prototype/work-orders/${created.id}`);
    }, 1200);
  };

  return (
    <PageShell className="space-y-4">
      <DemoModeBadge />

      <div className="flex items-center justify-between">
        <Link
          href="/prototype/work-orders"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Work Orders Preview
        </Link>
      </div>

      {successMessage && (
        <div className="p-4 rounded-lg bg-success/15 border border-success/30 text-success flex items-center gap-2.5 text-sm font-semibold animate-in fade-in">
          <CheckCircle2 className="w-5 h-5" />
          <span>{successMessage} Redirecting to work order details...</span>
        </div>
      )}

      <WorkOrderForm
        onSubmit={handleSubmit}
        onCancel={() => router.push("/prototype/work-orders")}
        submitLabel="Create Manufacturing Work Order"
      />
    </PageShell>
  );
}


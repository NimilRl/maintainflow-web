/**
 * @file page.tsx
 * @description Work Order Details Screen.
 * Route: /prototype/work-orders/[id]
 */
"use client";

import React, { useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, AlertCircle } from "lucide-react";
import { PageShell } from "@/components/shared";
import { Button } from "@/components/ui/button";
import {
  usePrototypeStore,
  WorkOrderDetailView,
} from "@/features/work-orders-prototype";

export default function PrototypeWorkOrderDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { getWorkOrder, init } = usePrototypeStore();

  useEffect(() => {
    init();
  }, [init]);

  const workOrder = getWorkOrder(params.id);

  if (!workOrder) {
    return (
      <PageShell className="space-y-4">
        <div className="flex items-center gap-2">
          <Link
            href="/prototype/work-orders"
            className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Work Orders
          </Link>
        </div>

        <div className="p-8 text-center rounded-lg border border-border bg-card space-y-3">
          <AlertCircle className="w-10 h-10 text-muted-foreground mx-auto" />
          <h2 className="text-base font-semibold text-foreground">
            Work Order Not Found
          </h2>
          <p className="text-xs text-muted-foreground max-w-sm mx-auto">
            The work order with ID &quot;{params.id}&quot; does not exist in local prototype storage.
          </p>
          <Button
            onClick={() => router.push("/prototype/work-orders")}
            variant="outline"
            size="sm"
            className="text-xs"
          >
            Return to Work Orders Preview
          </Button>
        </div>
      </PageShell>
    );
  }

  return (
    <PageShell className="space-y-4">
      <WorkOrderDetailView workOrder={workOrder} />
    </PageShell>
  );
}

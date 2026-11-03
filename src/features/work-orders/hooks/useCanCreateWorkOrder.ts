/**
 * @file useCanCreateWorkOrder.ts
 * @description Whether to show the "create work order" entry points. False only when the effective
 * permission list is KNOWN and lacks work_orders.create; unknown (loading, error, list not sent yet)
 * keeps today's behavior. Cosmetic only: the server still rejects a create it does not allow.
 */
"use client";

import { useCan } from "@/features/auth/hooks/useCan";

export function useCanCreateWorkOrder(): boolean {
  return useCan("work_orders.create") !== false;
}

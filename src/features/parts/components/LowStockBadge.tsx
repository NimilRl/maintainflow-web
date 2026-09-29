/**
 * @file LowStockBadge.tsx
 * @description Renders a danger warning pill badge when a part's available quantity
 * falls below its minimum threshold.
 * Follows design.md: semantic tokens, calm precision, non-intrusive indicator.
 */
"use client";

import React from "react";
import { AlertTriangle } from "lucide-react";
import { isLowStock, Part } from "../types";
import { cn } from "@/lib/utils";

export interface LowStockBadgeProps {
  part?: Pick<Part, "quantityOnHand" | "minimumQuantity">;
  isLow?: boolean;
  className?: string;
}

export function LowStockBadge({
  part,
  isLow,
  className = "",
}: LowStockBadgeProps) {
  const showBadge = isLow !== undefined ? isLow : part ? isLowStock(part) : false;

  if (!showBadge) {
    return null;
  }

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 text-[10px] font-semibold text-danger bg-danger/10 border border-danger/20 rounded-full px-2 py-0.5 tracking-tight uppercase whitespace-nowrap",
        className
      )}
    >
      <AlertTriangle className="w-2.5 h-2.5 stroke-[2.5]" />
      <span>Low Stock</span>
    </span>
  );
}

export default LowStockBadge;

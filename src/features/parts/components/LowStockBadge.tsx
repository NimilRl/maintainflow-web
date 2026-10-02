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

export type BadgeVariant = "pill" | "compact";

export interface LowStockBadgeProps {
  part?: Pick<Part, "quantityOnHand" | "minimumQuantity">;
  isLow?: boolean;
  variant?: BadgeVariant;
  className?: string;
}

export function LowStockBadge({
  part,
  isLow,
  variant = "pill",
  className = "",
}: LowStockBadgeProps) {
  const showBadge = isLow !== undefined ? isLow : part ? isLowStock(part) : false;

  if (!showBadge) {
    return null;
  }

  if (variant === "compact") {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1 text-xs font-medium text-danger whitespace-nowrap",
          className
        )}
      >
        <AlertTriangle className="w-3 h-3 stroke-[2]" aria-hidden="true" />
        <span>Low Stock</span>
      </span>
    );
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

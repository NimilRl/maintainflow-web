/**
 * @file CategoryColorDot.tsx
 * @description Visual color indicator for maintenance categories.
 * Renders a circular swatch with subtle border ring ensuring contrast across light and dark themes.
 * Adheres to design.md Calm Precision aesthetic.
 */
import React from "react";
import { cn } from "@/lib/utils";

export interface CategoryColorDotProps {
  color?: string | null;
  size?: "sm" | "md" | "lg";
  className?: string;
}

const SIZE_MAP = {
  sm: "w-2 h-2",
  md: "w-2.5 h-2.5",
  lg: "w-3.5 h-3.5",
};

export function CategoryColorDot({
  color,
  size = "md",
  className = "",
}: CategoryColorDotProps) {
  const finalColor = color && color.trim().length > 0 ? color : "#64748B";

  return (
    <span
      className={cn(
        "inline-block rounded-full shrink-0 ring-1 ring-black/10 dark:ring-white/20 shadow-xs",
        SIZE_MAP[size],
        className
      )}
      style={{ backgroundColor: finalColor }}
      aria-hidden="true"
    />
  );
}

export default CategoryColorDot;

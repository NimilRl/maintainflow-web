/**
 * @file EmptyState.tsx
 * @description Standardized empty state card adhering to Calm Precision & Planned Maintenance reference.
 * Features 1px dashed border, 16px radius, subtle tinted background, 48px icon tile, and pill CTA.
 * Supports both initial empty state and filtered "No results" state.
 */
"use client";

import React from "react";
import { type LucideIcon, FilterX, RotateCcw } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface EmptyStateProps {
  icon?: LucideIcon;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  isFiltered?: boolean;
  onClearFilters?: () => void;
  className?: string;
}

export function EmptyState({
  icon: CustomIcon,
  title,
  description,
  actionLabel,
  onAction,
  isFiltered = false,
  onClearFilters,
  className = "",
}: EmptyStateProps) {
  const shouldReduceMotion = useReducedMotion();
  const Icon = CustomIcon || (isFiltered ? FilterX : undefined);
  const effectiveActionLabel = actionLabel ?? (isFiltered ? "Clear filters" : undefined);
  const effectiveOnAction = onAction ?? onClearFilters;

  return (
    <div
      role="region"
      aria-label={title}
      className={cn(
        "w-full min-h-[280px] flex flex-col items-center justify-center p-8 sm:p-10 text-center rounded-2xl border border-dashed border-border/80 bg-card/40",
        className
      )}
    >
      {/* 48px rounded icon tile */}
      {Icon && (
        <div className="relative flex items-center justify-center w-12 h-12 rounded-xl bg-muted/70 text-muted-foreground ring-1 ring-border/60 mb-3.5 shrink-0">
          <Icon className="w-5 h-5 text-foreground/70" aria-hidden="true" />
        </div>
      )}

      {/* Typography */}
      <h3 className="text-base font-semibold text-foreground tracking-tight mb-1">
        {title}
      </h3>
      <p className="text-[13px] text-muted-foreground max-w-[420px] leading-relaxed mb-5">
        {description}
      </p>

      {/* Action button */}
      {effectiveActionLabel && effectiveOnAction && (
        <motion.div
          whileTap={shouldReduceMotion ? {} : { scale: 0.98 }}
          transition={{ duration: 0.15 }}
        >
          <Button
            type="button"
            onClick={effectiveOnAction}
            variant={isFiltered ? "outline" : "default"}
            className={cn(
              "h-9 px-4 text-xs font-semibold rounded-full cursor-pointer shadow-xs gap-1.5 transition-colors",
              isFiltered
                ? "border-border bg-card text-foreground hover:bg-muted/50"
                : "bg-primary hover:bg-primary/90 text-primary-foreground"
            )}
          >
            {isFiltered && <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />}
            <span>{effectiveActionLabel}</span>
          </Button>
        </motion.div>
      )}
    </div>
  );
}

export default EmptyState;

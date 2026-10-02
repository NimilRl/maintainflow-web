/**
 * @file EmptyState.tsx
 * @description Premium EmptyState presentation adhering to Calm Precision aesthetics.
 * Displays a friendly icon with layered container, quiet typography, and a tactile primary CTA.
 * Non-permitted users receive an informational state without a CTA per rules.md §4.
 */
"use client";

import React from "react";
import { LucideIcon } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";

export interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  className?: string;
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  actionLabel,
  onAction,
  className = "",
}: EmptyStateProps) {
  const shouldReduceMotion = useReducedMotion();

  return (
    <div
      role="region"
      aria-label={title}
      className={`flex flex-col items-center justify-center p-10 text-center rounded-xl border border-dashed border-border/80 bg-card/40 ${className}`}
    >
      {/* Icon badge */}
      <div className="relative flex items-center justify-center w-12 h-12 rounded-xl bg-muted/70 text-muted-foreground ring-1 ring-border/60 mb-3.5">
        <Icon className="w-5 h-5 text-foreground/70" aria-hidden="true" />
      </div>

      {/* Typography */}
      <h3 className="text-sm font-semibold text-foreground tracking-tight mb-1">
        {title}
      </h3>
      <p className="text-xs text-muted-foreground max-w-sm leading-relaxed mb-5">
        {description}
      </p>

      {/* Optional primary CTA */}
      {actionLabel && onAction && (
        <motion.button
          type="button"
          onClick={onAction}
          whileTap={shouldReduceMotion ? {} : { scale: 0.98 }}
          transition={{ duration: 0.15 }}
          className="inline-flex items-center justify-center h-8 px-3.5 text-xs font-semibold rounded-md bg-primary hover:bg-primary/90 text-primary-foreground transition-colors shadow-xs cursor-pointer"
        >
          {actionLabel}
        </motion.button>
      )}
    </div>
  );
}

export default EmptyState;

/**
 * @file ErrorState.tsx
 * @description Restrained, accessible error presentation for failures, network timeouts, and 500s.
 * Follows design.md: clear diagnostic explanation with subtle retry action.
 */
"use client";

import React from "react";
import { AlertCircle, RotateCcw } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";

export interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
  className?: string;
}

export function ErrorState({
  title = "Something went wrong",
  message,
  onRetry,
  className = "",
}: ErrorStateProps) {
  const shouldReduceMotion = useReducedMotion();

  return (
    <div
      role="alert"
      className={`flex flex-col items-center justify-center p-8 text-center rounded-xl border border-destructive/20 bg-destructive/5 ${className}`}
    >
      <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-destructive/10 text-destructive mb-3 ring-1 ring-destructive/20">
        <AlertCircle className="w-5 h-5" aria-hidden="true" />
      </div>

      <h3 className="text-sm font-semibold text-foreground mb-1">{title}</h3>
      <p className="text-xs text-muted-foreground max-w-sm leading-relaxed mb-4">
        {message}
      </p>

      {onRetry && (
        <motion.button
          type="button"
          onClick={onRetry}
          whileTap={shouldReduceMotion ? {} : { scale: 0.98 }}
          transition={{ duration: 0.15 }}
          className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-medium rounded-md border border-destructive/30 bg-background text-foreground hover:bg-destructive/10 transition-colors cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5 text-muted-foreground" />
          <span>Try again</span>
        </motion.button>
      )}
    </div>
  );
}

export default ErrorState;

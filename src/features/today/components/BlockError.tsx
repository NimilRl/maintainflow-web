/**
 * @file BlockError.tsx
 * @description Error state for one Today block with a Retry button.
 * Scoped to its block so one failing endpoint never blanks the page.
 */
"use client";

import { AlertCircle, RotateCcw } from "lucide-react";
import { TODAY_COPY } from "../copy";

export interface BlockErrorProps {
  onRetry: () => void;
  isRetrying?: boolean;
  compact?: boolean;
}

export function BlockError({ onRetry, isRetrying = false, compact = false }: BlockErrorProps) {
  return (
    <div
      role="alert"
      data-testid="today-error"
      className={`flex gap-3 ${compact ? "flex-col items-start p-3" : "items-center px-4 py-4"}`}
    >
      <span className="flex items-start gap-2 text-xs text-muted-foreground">
        <AlertCircle className="mt-0.5 size-4 shrink-0 text-destructive" aria-hidden="true" />
        <span>{TODAY_COPY.errorMessage}</span>
      </span>
      <button
        type="button"
        onClick={onRetry}
        disabled={isRetrying}
        className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-md border border-input bg-card px-3 text-xs font-medium text-foreground transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60 md:min-h-8"
      >
        <RotateCcw className="size-3.5 text-muted-foreground" aria-hidden="true" />
        {isRetrying ? TODAY_COPY.retrying : TODAY_COPY.retry}
      </button>
    </div>
  );
}

export default BlockError;

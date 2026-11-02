/**
 * @file PermissionsStickyBar.tsx
 * @description Floating sticky action bar shown when there are unsaved permissions changes.
 * Provides Discard and Review changes buttons with 44px minimum touch targets.
 */

"use client";

import React from "react";
import { AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

export interface PermissionsStickyBarProps {
  unsavedCount: number;
  onDiscard: () => void;
  onReview: () => void;
  disabled?: boolean;
}

export function PermissionsStickyBar({
  unsavedCount,
  onDiscard,
  onReview,
  disabled,
}: PermissionsStickyBarProps) {
  if (unsavedCount <= 0) return null;

  return (
    <aside
      aria-label="Unsaved permissions changes"
      className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-[95%] max-w-2xl bg-card text-card-foreground border border-border shadow-lg rounded-xl p-3 sm:px-5 sm:py-3 flex flex-wrap items-center justify-between gap-3 animate-in fade-in slide-in-from-bottom-3 duration-200"
    >
      <div className="flex items-center gap-2.5">
        <span className="flex size-7 items-center justify-center rounded-full bg-primary/10 text-primary">
          <AlertCircle className="size-4" />
        </span>
        <span className="text-sm font-medium">
          <span className="font-semibold text-foreground">{unsavedCount}</span>{" "}
          unsaved {unsavedCount === 1 ? "change" : "changes"}
        </span>
      </div>

      <div className="flex items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="min-h-[44px] sm:min-h-9 px-3 text-xs sm:text-sm"
          onClick={onDiscard}
          disabled={disabled}
        >
          Discard
        </Button>
        <Button
          type="button"
          size="sm"
          className="min-h-[44px] sm:min-h-9 px-4 text-xs sm:text-sm font-medium"
          onClick={onReview}
          disabled={disabled}
        >
          Review changes
        </Button>
      </div>
    </aside>
  );
}

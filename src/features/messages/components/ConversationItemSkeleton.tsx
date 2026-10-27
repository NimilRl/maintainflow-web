/**
 * @file ConversationItemSkeleton.tsx
 * @description Loading shimmer skeleton for conversation list items.
 */
"use client";

import React from "react";
import { Skeleton } from "@/components/ui/skeleton";

export function ConversationItemSkeleton() {
  return (
    <div className="flex items-center gap-3 p-3 rounded-lg border border-transparent">
      <Skeleton className="w-10 h-10 rounded-full shrink-0" />
      <div className="flex-1 min-w-0 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-3 w-10" />
        </div>
        <Skeleton className="h-3 w-40" />
      </div>
    </div>
  );
}

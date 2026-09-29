/**
 * @file LoadingState.tsx
 * @description Layout-matched skeleton loading state for data tables and list views.
 * Follows design.md: matches the real layout structure without spinners.
 */
import React from "react";
import { Skeleton } from "@/components/ui/skeleton";

export interface LoadingStateProps {
  rows?: number;
  className?: string;
}

export function LoadingState({ rows = 6, className = "" }: LoadingStateProps) {
  return (
    <div
      role="status"
      aria-label="Loading data"
      className={`space-y-4 w-full ${className}`}
    >
      {/* Search & Action Bar skeleton */}
      <div className="flex items-center justify-between gap-3">
        <Skeleton className="h-8 w-64 rounded-md" />
        <div className="flex items-center gap-2">
          <Skeleton className="h-8 w-24 rounded-md" />
          <Skeleton className="h-8 w-20 rounded-md" />
        </div>
      </div>

      {/* Table shell skeleton */}
      <div className="rounded-lg border border-border/80 bg-card overflow-hidden">
        {/* Table header */}
        <div className="flex items-center gap-4 px-4 py-2.5 border-b border-border/80 bg-muted/30">
          <Skeleton className="h-3.5 w-16" />
          <Skeleton className="h-3.5 w-36" />
          <Skeleton className="h-3.5 w-24" />
          <Skeleton className="h-3.5 w-20" />
          <Skeleton className="h-3.5 w-28 ml-auto" />
        </div>

        {/* Table rows matching realistic entity records */}
        <div className="divide-y divide-border/60">
          {Array.from({ length: rows }).map((_, index) => (
            <div
              key={index}
              className="flex items-center gap-4 px-4 py-3"
            >
              <Skeleton className="h-4 w-12 rounded" />
              <Skeleton
                className="h-4 rounded"
                style={{ width: `${35 + ((index * 13) % 25)}%` }}
              />
              <Skeleton className="h-5 w-20 rounded-full" />
              <Skeleton className="h-4 w-16 rounded" />
              <Skeleton className="h-4 w-24 rounded ml-auto" />
            </div>
          ))}
        </div>
      </div>

      <span className="sr-only">Loading content...</span>
    </div>
  );
}

export default LoadingState;

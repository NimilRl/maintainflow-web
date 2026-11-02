/**
 * @file PermissionsSkeleton.tsx
 * @description Loading skeleton for the permissions matrix table and controls.
 */

import React from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { PageShell } from "@/components/shared";

export function PermissionsSkeleton() {
  return (
    <PageShell className="space-y-4">
      {/* Header Skeleton */}
      <div className="flex flex-col sm:flex-row justify-between gap-3">
        <div className="space-y-2">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-4 w-96 max-w-full" />
        </div>
        <Skeleton className="h-9 w-32" />
      </div>

      {/* Toolbar Skeleton */}
      <div className="flex items-center gap-2">
        <Skeleton className="h-9 w-72 max-w-full rounded-md" />
      </div>

      {/* Grid Skeleton */}
      <div className="rounded-md border border-border p-4 space-y-3">
        <div className="flex gap-4 border-b border-border pb-3">
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-6 w-24" />
          <Skeleton className="h-6 w-24" />
          <Skeleton className="h-6 w-24" />
        </div>
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div key={i} className="flex gap-4 py-2">
            <Skeleton className="h-10 w-48" />
            <Skeleton className="h-10 w-24" />
            <Skeleton className="h-10 w-24" />
            <Skeleton className="h-10 w-24" />
          </div>
        ))}
      </div>
    </PageShell>
  );
}

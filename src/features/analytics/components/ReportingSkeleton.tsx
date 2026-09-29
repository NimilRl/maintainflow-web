/**
 * @file ReportingSkeleton.tsx
 * @description Layout-matched skeleton loading state for the Maintenance Pulse dashboard.
 * Prevents layout shift by reserving spatial dimensions for:
 * 1. Maintenance Pulse cards (4 columns)
 * 2. Operational Signals alert panel
 * 3. Operational Breakdowns (Status pipeline & Asset readiness)
 * 4. Spending Analysis (Expenditure over time & Costs by type)
 * Per design.md: matches layout structure without spinners.
 */
import React from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardHeader, CardContent } from "@/components/ui/card";

export function ReportingSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading analytics data"
      className="space-y-6 w-full animate-fade-in"
    >
      {/* Layer A: Maintenance Pulse Cards Skeleton */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Card key={i} className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-7 w-7 rounded-md" />
            </div>
            <Skeleton className="h-7 w-28" />
            <Skeleton className="h-3.5 w-40" />
            <div className="pt-2 border-t border-border/50 flex justify-between">
              <Skeleton className="h-3 w-16" />
              <Skeleton className="h-4 w-20 rounded" />
            </div>
          </Card>
        ))}
      </div>

      {/* Layer B: Operational Signals Banner Skeleton */}
      <Card className="border border-border/80 bg-card rounded-lg p-4 space-y-3">
        <div className="flex items-center justify-between border-b border-border/60 pb-2">
          <Skeleton className="h-4 w-36" />
          <Skeleton className="h-3.5 w-48" />
        </div>
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Skeleton className="h-8 w-8 rounded-lg" />
              <div className="space-y-1">
                <Skeleton className="h-3.5 w-48" />
                <Skeleton className="h-3 w-64" />
              </div>
            </div>
            <Skeleton className="h-7 w-28 rounded-md" />
          </div>
        </div>
      </Card>

      {/* Layer C: Operational Breakdowns (Pipeline & Asset Readiness) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {Array.from({ length: 2 }).map((_, i) => (
          <Card key={`breakdown-${i}`} className="flex flex-col">
            <CardHeader className="pb-3 border-b border-border/60">
              <div className="flex items-center justify-between">
                <div className="space-y-1.5">
                  <Skeleton className="h-4 w-44" />
                  <Skeleton className="h-3 w-56" />
                </div>
                <Skeleton className="h-6 w-20 rounded" />
              </div>
            </CardHeader>
            <CardContent className="pt-4 flex-1 space-y-4">
              <Skeleton className="h-8 w-full rounded-md" />
              <div className="space-y-2">
                {Array.from({ length: 4 }).map((_, j) => (
                  <Skeleton key={j} className="h-8 w-full rounded" />
                ))}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Layer D: Spending Analysis (Trajectory & Breakdown) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2 flex flex-col">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <div className="space-y-1.5">
                <Skeleton className="h-4 w-44" />
                <Skeleton className="h-3 w-60" />
              </div>
              <Skeleton className="h-6 w-24 rounded" />
            </div>
          </CardHeader>
          <CardContent className="pt-4 flex-1">
            <Skeleton className="h-[240px] w-full rounded-lg" />
          </CardContent>
        </Card>

        <Card className="flex flex-col">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <div className="space-y-1.5">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-3 w-44" />
              </div>
              <Skeleton className="h-6 w-20 rounded" />
            </div>
          </CardHeader>
          <CardContent className="pt-4 flex-1">
            <Skeleton className="h-[240px] w-full rounded-lg" />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

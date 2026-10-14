/**
 * @file BlockSkeleton.tsx
 * @description Loading skeleton for one Today list block (rows only, no table chrome).
 * Shown only on first load; background refetches keep the previous data on screen.
 */
import { Skeleton } from "@/components/ui/skeleton";

export interface BlockSkeletonProps {
  rows?: number;
}

export function BlockSkeleton({ rows = 3 }: BlockSkeletonProps) {
  return (
    <div role="status" aria-label="Loading" className="divide-y divide-border/60">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center gap-3 px-4 py-3">
          <Skeleton className="h-3.5 w-16" />
          <Skeleton className="h-3.5 flex-1" />
          <Skeleton className="h-3.5 w-20" />
        </div>
      ))}
    </div>
  );
}

export default BlockSkeleton;

/**
 * @file StatItem.tsx
 * @description One quiet stat in the Today strip: number + label, the whole cell a link to its
 * list. A small dot in the owning section's token is the only colour; zero is dimmed and gets
 * no dot. Loading shows a skeleton; error shows a Retry button instead of the link.
 */
"use client";

import Link from "next/link";
import { RotateCcw } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { TODAY_COPY, tileAriaLabel } from "../copy";
import { formatCount } from "../todayRules";
import type { TodayCount } from "../types";

export interface StatItemProps {
  testId: string;
  href: string;
  label: string;
  tooltip: string;
  section: "work" | "supply";
  count?: TodayCount;
  isLoading: boolean;
  isError: boolean;
  isRetrying: boolean;
  onRetry: () => void;
}

const cell = "flex min-h-16 flex-col justify-center gap-0.5 bg-card px-4 py-3";

export function StatItem({ testId, href, label, tooltip, section, count, isLoading, isError, isRetrying, onRetry }: StatItemProps) {
  if (isError && !count) {
    return (
      <div data-testid={testId} data-state="error" className={cell}>
        <span className="text-xs text-muted-foreground">{label}</span>
        <button type="button" onClick={onRetry} disabled={isRetrying}
          className="inline-flex min-h-11 w-fit items-center gap-1.5 rounded-md text-xs font-medium text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60">
          <RotateCcw className="size-3.5 text-destructive" aria-hidden="true" />
          {isRetrying ? TODAY_COPY.retrying : TODAY_COPY.retry}
        </button>
      </div>
    );
  }
  if (isLoading || !count) {
    return (
      <div data-testid={testId} data-state="loading" role="status" aria-label={`${label}: loading`} className={cell}>
        <Skeleton className="h-6 w-10" />
        <Skeleton className="h-3 w-24" />
      </div>
    );
  }

  const display = formatCount(count);
  const isZero = count.kind === "exact" && count.value === 0;
  const meaning = count.kind === "capped" ? `${tooltip} ${TODAY_COPY.cappedHint}` : tooltip;

  return (
    <Link href={href} data-testid={testId} data-state="ready" data-count={display} title={meaning}
      aria-label={tileAriaLabel(display, label, meaning)}
      className={`${cell} transition-colors hover:bg-accent focus-visible:relative focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring`}>
      <span className="flex items-center gap-2">
        <span data-testid="today-tile-value"
          className={`font-mono text-xl font-semibold tabular-nums ${isZero ? "text-muted-foreground" : "text-foreground"}`}>
          {display}
        </span>
        {!isZero && (
          <span className="size-1.5 rounded-full" style={{ backgroundColor: `var(--section-${section}-solid)` }} aria-hidden="true" />
        )}
      </span>
      <span className="text-xs text-muted-foreground">{label}</span>
    </Link>
  );
}

export default StatItem;

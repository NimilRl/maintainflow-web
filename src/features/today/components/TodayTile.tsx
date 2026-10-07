/**
 * @file TodayTile.tsx
 * @description One Today tile: icon in the owning section's tint, the honest number
 * ("12" or "100+"), and the label. The whole tile links to the list it summarizes,
 * with a tooltip explaining what is counted. Loading and error are per tile.
 * Section color comes from tokens only (var(--section-<key>-*)).
 */
"use client";

import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { TODAY_COPY, tileAriaLabel } from "../copy";
import { formatCount } from "../todayRules";
import type { TodayCount } from "../types";
import { BlockError } from "./BlockError";

export interface TodayTileProps {
  testId: string;
  href: string;
  label: string;
  tooltip: string;
  icon: LucideIcon;
  section: "work" | "supply";
  count?: TodayCount;
  isLoading: boolean;
  isError: boolean;
  isRetrying?: boolean;
  onRetry: () => void;
}

export function TodayTile({
  testId, href, label, tooltip, icon: Icon, section, count, isLoading, isError, isRetrying, onRetry,
}: TodayTileProps) {
  const frame = "flex min-h-24 flex-col justify-between gap-3 rounded-lg border border-border bg-card p-4";
  const iconTile = (
    <span
      className="flex size-8 items-center justify-center rounded-md"
      style={{ backgroundColor: `var(--section-${section}-tint)`, color: `var(--section-${section}-fg)` }}
    >
      <Icon className="size-4" aria-hidden="true" />
    </span>
  );

  if (isError && !count) {
    return (
      <div data-testid={testId} data-state="error" className={frame}>
        <div className="flex items-center gap-2">
          {iconTile}
          <span className="text-sm font-medium text-foreground">{label}</span>
        </div>
        <BlockError compact onRetry={onRetry} isRetrying={isRetrying} />
      </div>
    );
  }

  if (isLoading || !count) {
    return (
      <div data-testid={testId} data-state="loading" role="status" aria-label={`${label}: loading`} className={frame}>
        {iconTile}
        <Skeleton className="h-7 w-12" />
        <Skeleton className="h-3.5 w-28" />
      </div>
    );
  }

  const display = formatCount(count);
  const meaning = count.kind === "capped" ? `${tooltip} ${TODAY_COPY.cappedHint}` : tooltip;

  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Link
            href={href}
            data-testid={testId}
            data-state="ready"
            data-count={display}
            aria-label={tileAriaLabel(display, label, meaning)}
            className={`${frame} transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring`}
          />
        }
      >
        {iconTile}
        <span data-testid="today-tile-value" className="font-mono text-2xl font-semibold tabular-nums text-foreground">
          {display}
        </span>
        <span className="text-sm text-muted-foreground">{label}</span>
      </TooltipTrigger>
      <TooltipContent>{meaning}</TooltipContent>
    </Tooltip>
  );
}

export default TodayTile;

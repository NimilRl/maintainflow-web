/**
 * @file AssetHistoryPanel.tsx
 * @description Displays the status history for an asset as a vertical timeline.
 * Uses real backend data from GET /api/v1/assets/{id}/history.
 *
 * Session 36 Refinements:
 * - Simple vertical timeline layout with subtle line and node dots
 * - Clean event hierarchy: Transition badges -> Timestamp · Actor -> Reason (clearly labeled)
 * - Header format: "Status history    [1 event]" with pill count
 * - 4 states: loading / empty / error+retry / success
 * - Preserves all test selectors and data shapes
 */
"use client";

import React from "react";
import { format } from "date-fns";
import {
  ArrowRight,
  RotateCcw,
  ClockIcon,
  History,
  AlertCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { AssetStatusBadge } from "./AssetStatusBadge";
import { useAssetHistory } from "../hooks/useAssetHistory";
import type { AssetDowntimeLog, AssetStatus } from "../types";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

interface AssetHistoryPanelProps {
  assetId: string;
  className?: string;
}

function formatDuration(minutes: number | null): string {
  if (minutes === null) return "—";
  if (minutes === 0) return "< 1 min";
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

function StatusTransitionRow({
  log,
  isLast,
}: {
  log: AssetDowntimeLog & { changedBy?: string };
  isLast: boolean;
}) {
  const isActive = log.endedAt === null;

  return (
    <div className="relative pl-6 pb-5 last:pb-1">
      {/* Subtle vertical timeline line */}
      {!isLast && (
        <span
          className="absolute left-[7px] top-3 bottom-0 w-px bg-border"
          aria-hidden="true"
        />
      )}

      {/* Timeline node */}
      <span
        className={cn(
          "absolute left-0 top-1.5 w-3.5 h-3.5 rounded-full border-2 bg-background flex items-center justify-center",
          isActive
            ? "border-warning text-warning"
            : "border-muted-foreground/40 text-muted-foreground"
        )}
        aria-hidden="true"
      >
        <span
          className={cn(
            "w-1.5 h-1.5 rounded-full",
            isActive ? "bg-warning" : "bg-muted-foreground/40"
          )}
        />
      </span>

      {/* Event card with rounded-lg border */}
      <div
        className={cn(
          "rounded-lg border p-3 space-y-2 text-xs transition-colors",
          isActive
            ? "border-warning/30 bg-warning/5"
            : "border-border/60 bg-muted/20"
        )}
      >
        {/* Transition badges */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <AssetStatusBadge status={log.statusFrom as AssetStatus} />
          <ArrowRight className="w-3.5 h-3.5 text-muted-foreground shrink-0" aria-hidden="true" />
          <AssetStatusBadge status={log.statusTo as AssetStatus} />
          {isActive && (
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-warning ml-auto">
              <ClockIcon className="w-3 h-3" aria-hidden="true" />
              Active
            </span>
          )}
        </div>

        {/* Timestamp and Actor */}
        <div className="text-muted-foreground flex items-center gap-1.5 flex-wrap font-sans">
          <span className="font-mono tabular-nums text-foreground/80">
            {format(new Date(log.startedAt), "MMM d, yyyy · HH:mm")}
          </span>
          {log.changedBy && (
            <>
              <span aria-hidden="true">·</span>
              <span>by {log.changedBy}</span>
            </>
          )}
          {log.endedAt && log.durationMinutes !== null && log.durationMinutes > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums text-[11px]">
                {formatDuration(log.durationMinutes)}
              </span>
            </>
          )}
        </div>

        {/* Reason labeled clearly */}
        {log.reason && (
          <div className="pt-0.5 text-muted-foreground leading-relaxed">
            <span className="font-medium text-foreground">Reason: </span>
            <span className="text-muted-foreground">{log.reason}</span>
          </div>
        )}
      </div>
    </div>
  );
}

export function AssetHistoryPanel({ assetId, className }: AssetHistoryPanelProps) {
  const { history, isLoading, isError, error, refetch } = useAssetHistory(assetId);

  // Merge changedBy from auditLogs into downtimeLogs where timestamps align
  const auditByTime = new Map(
    history.auditLogs.map((a) => [
      new Date(a.createdAt).getTime(),
      a.user ? `${a.user.firstName} ${a.user.lastName}` : undefined,
    ])
  );

  const logsWithActor = history.downtimeLogs.map((dl) => {
    const startMs = new Date(dl.startedAt).getTime();
    let changedBy: string | undefined;
    for (const [ms, name] of auditByTime) {
      if (Math.abs(ms - startMs) <= 1000) {
        changedBy = name;
        break;
      }
    }
    return { ...dl, changedBy };
  });

  return (
    <div className={cn("space-y-3.5", className)}>
      {/* Header with count badge */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <History className="w-4 h-4 text-muted-foreground" aria-hidden="true" />
          <h3 className="text-sm font-semibold text-foreground">
            Status history
          </h3>
        </div>
        {logsWithActor.length > 0 && (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-mono tabular-nums font-medium bg-muted text-muted-foreground border border-border/50">
            {logsWithActor.length} {logsWithActor.length === 1 ? "event" : "events"}
          </span>
        )}
      </div>

      {/* Loading state */}
      {isLoading && (
        <div className="space-y-3" aria-label="Loading history…">
          {[...Array(2)].map((_, i) => (
            <Skeleton key={i} className="h-20 w-full rounded-lg" />
          ))}
        </div>
      )}

      {/* Error state */}
      {isError && !isLoading && (
        <div className="flex flex-col items-center gap-3 py-6 text-center">
          <AlertCircle className="w-7 h-7 text-danger/60" aria-hidden="true" />
          <div>
            <p className="text-sm font-medium text-foreground">
              Failed to load status history
            </p>
            <p className="text-xs text-muted-foreground mt-0.5">
              {error instanceof Error ? error.message : "An unknown error occurred."}
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            className="gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            Retry
          </Button>
        </div>
      )}

      {/* Empty state */}
      {!isLoading && !isError && logsWithActor.length === 0 && (
        <div className="flex flex-col items-center gap-2 py-6 text-center rounded-lg border border-dashed border-border/70 p-4">
          <History className="w-6 h-6 text-muted-foreground/40" aria-hidden="true" />
          <p className="text-xs font-medium text-muted-foreground">No status changes yet</p>
          <p className="text-[11px] text-muted-foreground/70">
            Status transitions will appear here after the first change.
          </p>
        </div>
      )}

      {/* Success state — vertical timeline */}
      {!isLoading && !isError && logsWithActor.length > 0 && (
        <div className="pt-1">
          {logsWithActor.map((log, index) => (
            <StatusTransitionRow
              key={log.id}
              log={log}
              isLast={index === logsWithActor.length - 1}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default AssetHistoryPanel;

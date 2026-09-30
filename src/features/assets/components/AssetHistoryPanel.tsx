/**
 * @file AssetHistoryPanel.tsx
 * @description Displays the status/activity history for an asset using the real backend endpoint
 * GET /api/v1/assets/{id}/history.
 *
 * Renders only fields returned by the live API — no invented fields.
 * Verified response fields (2026-09-30):
 *   downtimeLogs: { statusFrom, statusTo, reason, startedAt, endedAt, durationMinutes }
 *   auditLogs: { action, oldValues, newValues, createdAt, user: { firstName, lastName } }
 *
 * Displays:
 *   - Status timeline: each downtime log entry as a transition row
 *   - Newest-first order (sorted in useAssetHistory hook)
 *   - 4 states: loading / empty / error+retry / success
 */
"use client";

import React from "react";
import { format, formatDistanceStrict } from "date-fns";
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

function StatusTransitionRow({ log }: { log: AssetDowntimeLog & { changedBy?: string } }) {
  const isActive = log.endedAt === null;

  return (
    <div
      className={cn(
        "flex flex-col sm:flex-row sm:items-start gap-3 py-3.5 px-4 rounded-lg border",
        isActive
          ? "border-warning/30 bg-warning/5"
          : "border-border bg-card"
      )}
    >
      {/* Transition arrows */}
      <div className="flex items-center gap-1.5 shrink-0 pt-0.5">
        <AssetStatusBadge status={log.statusFrom as AssetStatus} />
        <ArrowRight className="w-3.5 h-3.5 text-muted-foreground shrink-0" aria-hidden="true" />
        <AssetStatusBadge status={log.statusTo as AssetStatus} />
      </div>

      {/* Details */}
      <div className="flex-1 min-w-0 space-y-0.5">
        {/* Reason */}
        <p className="text-sm text-foreground">{log.reason}</p>

        {/* Meta row */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-muted-foreground font-mono tabular-nums">
          {/* Start time */}
          <span title={log.startedAt}>
            {format(new Date(log.startedAt), "MMM d, yyyy HH:mm")}
          </span>

          {/* Duration or "active" indicator */}
          {isActive ? (
            <span className="inline-flex items-center gap-1 text-warning font-sans">
              <ClockIcon className="w-3 h-3" aria-hidden="true" />
              Active
            </span>
          ) : (
            log.endedAt && (
              <span title={`Duration: ${formatDuration(log.durationMinutes)}`}>
                {formatDistanceStrict(new Date(log.startedAt), new Date(log.endedAt), {
                  addSuffix: false,
                })}
              </span>
            )
          )}

          {/* Changed by */}
          {log.changedBy && (
            <span className="font-sans text-muted-foreground/80">
              by {log.changedBy}
            </span>
          )}
        </div>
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
    <div className={cn("space-y-3", className)}>
      {/* Header */}
      <div className="flex items-center gap-2">
        <History className="w-4 h-4 text-muted-foreground" aria-hidden="true" />
        <h3 className="text-sm font-semibold text-foreground">
          Status history
        </h3>
        {logsWithActor.length > 0 && (
          <span className="ml-auto text-xs font-mono tabular-nums text-muted-foreground">
            {logsWithActor.length}{" "}
            {logsWithActor.length === 1 ? "event" : "events"}
          </span>
        )}
      </div>

      {/* Loading state */}
      {isLoading && (
        <div className="space-y-2" aria-label="Loading history…">
          {[...Array(3)].map((_, i) => (
            <Skeleton key={i} className="h-[72px] w-full rounded-lg" />
          ))}
        </div>
      )}

      {/* Error state */}
      {isError && !isLoading && (
        <div className="flex flex-col items-center gap-3 py-8 text-center">
          <AlertCircle className="w-8 h-8 text-danger/60" aria-hidden="true" />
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
        <div className="flex flex-col items-center gap-2 py-8 text-center rounded-lg border border-dashed border-border">
          <History className="w-7 h-7 text-muted-foreground/50" aria-hidden="true" />
          <p className="text-sm text-muted-foreground">No status changes yet</p>
          <p className="text-xs text-muted-foreground/70">
            Status transitions will appear here after the first change.
          </p>
        </div>
      )}

      {/* Success state — timeline */}
      {!isLoading && !isError && logsWithActor.length > 0 && (
        <div className="space-y-2">
          {logsWithActor.map((log) => (
            <StatusTransitionRow key={log.id} log={log} />
          ))}
        </div>
      )}
    </div>
  );
}

export default AssetHistoryPanel;

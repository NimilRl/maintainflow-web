"use client";

import React, { Suspense, useState, useCallback } from "react";
import { ScrollText, Search, RefreshCw, ChevronDown } from "lucide-react";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table";
import { EmptyState } from "@/components/states/EmptyState";
import { ErrorState } from "@/components/states/ErrorState";
import { useAuditLogs } from "@/features/audit/hooks/useAuditLogs";
import { useAuthStore } from "@/stores/authStore";
import { canManageSettings } from "@/lib/permissions";
import { cn } from "@/lib/utils";

/* ─── Helpers ─────────────────────────────────────────────── */

const ACTION_COLORS: Record<string, string> = {
  create: "bg-success/10 text-success border-success/30",
  create_pm: "bg-success/10 text-success border-success/30",
  update: "bg-info/10 text-info border-info/30",
  delete: "bg-danger/10 text-danger border-danger/30",
  login: "bg-primary/10 text-primary border-primary/30",
  logout: "bg-muted text-muted-foreground border-border",
  approve: "bg-warning/10 text-warning border-warning/30",
};

function ActionBadge({ action }: { action: string }) {
  const verb = action.toLowerCase();
  const key = Object.keys(ACTION_COLORS).find((k) => verb.includes(k)) ?? "";
  return (
    <span
      className={cn(
        "inline-flex items-center rounded px-1.5 py-0.5 text-[10px] font-semibold border uppercase tracking-wide",
        ACTION_COLORS[key] ?? "bg-muted text-muted-foreground border-border"
      )}
    >
      {action}
    </span>
  );
}

/* ─── Main content ─────────────────────────────────────────── */

function AuditLogContent() {
  const { user, isLoading: authLoading } = useAuthStore();
  const canView = canManageSettings({ role: user?.role ?? ("viewer" as never) });

  const [entityType, setEntityType] = useState("");
  const [action, setAction] = useState("");
  const [cursor, setCursor] = useState<string | undefined>(undefined);
  const [allLogs, setAllLogs] = useState<ReturnType<typeof useAuditLogs>["logs"]>([]);
  const [loadedOnce, setLoadedOnce] = useState(false);

  const params = {
    entityType: entityType.trim() || undefined,
    action: action.trim() || undefined,
    cursor,
    limit: 50,
  };

  const { logs, nextCursor, hasNextPage, isLoading, isFetching, isError, error, refetch } =
    useAuditLogs(params);

  // Accumulate pages
  React.useEffect(() => {
    if (!isLoading && !isFetching) {
      if (!loadedOnce || cursor === undefined) {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setAllLogs(logs);
        setLoadedOnce(true);
      } else {
        setAllLogs((prev) => [...prev, ...logs]);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [logs, isLoading, isFetching]);

  const handleFilter = useCallback(() => {
    setCursor(undefined);
    setLoadedOnce(false);
  }, []);

  const handleLoadMore = useCallback(() => {
    if (nextCursor) {
      setCursor(nextCursor);
    } else if (allLogs.length > 0) {
      setCursor(allLogs[allLogs.length - 1].id);
    }
  }, [nextCursor, allLogs]);

  const handleRefresh = useCallback(() => {
    setCursor(undefined);
    setLoadedOnce(false);
    refetch();
  }, [refetch]);

  if (authLoading) {
    return (
      <div className="space-y-4 max-w-5xl mx-auto">
        <div className="space-y-2">
          {[1, 2, 3, 4, 5].map((n) => (
            <Skeleton key={n} className="h-12 w-full rounded-lg" />
          ))}
        </div>
      </div>
    );
  }

  if (!canView) {
    return (
      <EmptyState
        icon={ScrollText}
        title="Access restricted"
        description="Only owners and admins can view the audit log."
      />
    );
  }

  return (
    <div className="space-y-4 max-w-5xl mx-auto">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight">Audit log</h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Full record of every change made in this organisation.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          className="gap-1.5 h-8 text-xs shrink-0"
          onClick={handleRefresh}
          disabled={isLoading || isFetching}
        >
          <RefreshCw className={cn("h-3.5 w-3.5", (isLoading || isFetching) && "animate-spin")} />
          Refresh
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
          <Input
            value={entityType}
            onChange={(e) => setEntityType(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleFilter()}
            placeholder="Filter by entity type (e.g. work_order)…"
            className="h-8 pl-8 text-xs"
          />
        </div>
        <div className="relative flex-1 sm:max-w-[220px]">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
          <Input
            value={action}
            onChange={(e) => setAction(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleFilter()}
            placeholder="Filter by action…"
            className="h-8 pl-8 text-xs"
          />
        </div>
        <Button
          variant="outline"
          size="sm"
          className="h-8 text-xs shrink-0"
          onClick={handleFilter}
        >
          Apply
        </Button>
      </div>

      {/* Content */}
      {isError ? (
        <ErrorState
          title="Failed to load audit log"
          message={(error as unknown as Error)?.message ?? "An error occurred"}
          onRetry={() => refetch()}
        />
      ) : isLoading && allLogs.length === 0 ? (
        <div className="space-y-2">
          {[1, 2, 3, 4, 5].map((n) => (
            <Skeleton key={n} className="h-14 w-full rounded-lg" />
          ))}
        </div>
      ) : allLogs.length === 0 ? (
        <EmptyState
          icon={ScrollText}
          title="No audit log entries"
          description={
            entityType || action
              ? "No entries match the current filters."
              : "Changes to the system will appear here."
          }
        />
      ) : (
        <>
          <div className="rounded-lg border border-border bg-card overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="w-[120px]">Action</TableHead>
                  <TableHead className="w-[160px]">Entity</TableHead>
                  <TableHead>Target ID</TableHead>
                  <TableHead className="w-[200px]">User</TableHead>
                  <TableHead className="w-[160px] text-right">Timestamp</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {allLogs.map((entry) => (
                  <TableRow key={entry.id} className="hover:bg-muted/40 transition-colors">
                    <TableCell className="py-2.5">
                      <ActionBadge action={entry.action} />
                    </TableCell>
                    <TableCell className="py-2.5 font-mono text-xs text-muted-foreground">
                      {entry.entityType}
                    </TableCell>
                    <TableCell className="py-2.5 font-mono text-xs text-foreground truncate max-w-[260px]" title={entry.entityId}>
                      {entry.entityId}
                    </TableCell>
                    <TableCell className="py-2.5 text-xs text-muted-foreground truncate max-w-[200px]">
                      {entry.userEmail ?? entry.userId ?? "—"}
                    </TableCell>
                    <TableCell className="py-2.5 text-right text-[11px] font-mono text-muted-foreground">
                      {format(new Date(entry.createdAt), "MMM d, yyyy HH:mm")}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {hasNextPage && (
            <div className="flex justify-center pt-2">
              <Button
                variant="outline"
                size="sm"
                className="gap-1.5 text-xs h-8"
                onClick={handleLoadMore}
                disabled={isFetching}
              >
                <ChevronDown className="h-3.5 w-3.5" />
                {isFetching ? "Loading…" : "Load more"}
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default function AuditLogPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-2 max-w-5xl mx-auto">
          <Skeleton className="h-8 w-48" />
          {[1, 2, 3].map((n) => (
            <Skeleton key={n} className="h-14 w-full rounded-lg" />
          ))}
        </div>
      }
    >
      <AuditLogContent />
    </Suspense>
  );
}

"use client";

import React, { Suspense, useState, useCallback, useMemo } from "react";
import { ScrollText, Search, RefreshCw, ChevronDown } from "lucide-react";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { PageShell, PageHeader, Toolbar, EmptyState, DataTable, ColumnDef } from "@/components/shared";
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

  const columns = useMemo<ColumnDef<(typeof allLogs)[number]>[]>(
    () => [
      {
        id: "action",
        header: "Action",
        cell: (entry) => <ActionBadge action={entry.action} />,
      },
      {
        id: "entityType",
        header: "Entity type",
        cell: (entry) => (
          <span className="text-xs font-mono font-medium text-foreground">
            {entry.entityType}
          </span>
        ),
      },
      {
        id: "entityId",
        header: "Entity ID",
        cell: (entry) => (
          <span className="font-mono text-xs text-muted-foreground truncate max-w-[260px] block">
            {entry.entityId}
          </span>
        ),
      },
      {
        id: "user",
        header: "User",
        cell: (entry) => (
          <span className="text-xs text-muted-foreground truncate max-w-[200px] block">
            {entry.userEmail || "System"}
          </span>
        ),
      },
      {
        id: "createdAt",
        header: "Timestamp",
        cell: (entry) => (
          <span className="font-mono text-xs text-muted-foreground tabular-nums">
            {format(new Date(entry.createdAt), "MMM d, yyyy HH:mm")}
          </span>
        ),
      },
    ],
    []
  );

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
      <PageShell>
        <PageHeader
          title="Audit log"
          subtitle="Full record of every change made in this organisation."
        />
        <EmptyState
          icon={ScrollText}
          title="Access restricted"
          description="Only owners and admins can view the audit log."
        />
      </PageShell>
    );
  }

  return (
    <PageShell>
      <PageHeader
        title="Audit log"
        subtitle="Full record of every change made in this organisation."
        actions={
          <Button
            variant="outline"
            size="sm"
            className="gap-1.5 h-9 rounded-full px-3.5 text-xs shrink-0 cursor-pointer"
            onClick={handleRefresh}
            disabled={isLoading || isFetching}
          >
            <RefreshCw className={cn("h-3.5 w-3.5", (isLoading || isFetching) && "animate-spin")} />
            Refresh
          </Button>
        }
      />

      <Toolbar
        searchValue={entityType}
        onSearchChange={(val) => {
          setEntityType(val);
          handleFilter();
        }}
        searchPlaceholder="Filter by entity type (e.g. work_order)..."
        filters={[
          {
            id: "action",
            label: "Action",
            value: action,
            onChange: (val) => {
              setAction(val);
              handleFilter();
            },
            options: [
              { label: "All actions", value: "" },
              { label: "Create", value: "create" },
              { label: "Update", value: "update" },
              { label: "Delete", value: "delete" },
              { label: "Login", value: "login" },
              { label: "Logout", value: "logout" },
              { label: "Approve", value: "approve" },
            ],
          },
        ]}
        hasActiveFilters={Boolean(entityType || action)}
        onResetAll={() => {
          setEntityType("");
          setAction("");
          handleFilter();
        }}
      />

      {/* Content */}
      {isError ? (
        <ErrorState
          title="Failed to load audit log"
          message={(error as unknown as Error)?.message ?? "An error occurred"}
          onRetry={() => refetch()}
        />
      ) : !isLoading && allLogs.length === 0 ? (
        <EmptyState
          icon={ScrollText}
          title={entityType || action ? "No results" : "No audit log entries"}
          description={
            entityType || action
              ? "No entries match the current filters."
              : "Changes to the system will appear here."
          }
          isFiltered={Boolean(entityType || action)}
          onClearFilters={() => {
            setEntityType("");
            setAction("");
            handleFilter();
          }}
        />
      ) : (
        <>
          <DataTable
            data={allLogs}
            columns={columns}
            isLoading={isLoading && allLogs.length === 0}
            keyExtractor={(entry) => entry.id}
          />

          {hasNextPage && (
            <div className="flex justify-center pt-2">
              <Button
                variant="outline"
                size="sm"
                className="gap-1.5 text-xs h-9 rounded-full px-4 cursor-pointer"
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
    </PageShell>
  );
}

export default function AuditLogPage() {
  return (
    <Suspense
      fallback={
        <PageShell className="space-y-2">
          <Skeleton className="h-8 w-48" />
          {[1, 2, 3].map((n) => (
            <Skeleton key={n} className="h-14 w-full rounded-lg" />
          ))}
        </PageShell>
      }
    >
      <AuditLogContent />
    </Suspense>
  );
}

/**
 * @file page.tsx
 * @description Work Orders main screen powered by real live backend data.
 * Features URL-persisted search & filter state, server-side pagination,
 * 4 UI states (loading skeleton, empty, error, success), and Calm Precision styling.
 */
"use client";

import React, { Suspense, useState, useEffect, useCallback, useMemo } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { Plus, ClipboardList } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ViewSwitcher } from "@/components/shared/ViewSwitcher";
import {
  PageShell,
  PageHeader,
  Toolbar,
  EmptyState,
  type ToolbarFilterConfig,
} from "@/components/shared";
import { Pagination } from "@/components/shared/Pagination";
import { WorkOrdersTable } from "@/features/work-orders/components/WorkOrdersTable";
import { useWorkOrdersList } from "@/features/work-orders/hooks/useWorkOrdersList";
import {
  WorkOrderWorkloadView,
  parseAnchorDate,
  formatDateKey,
  WorkloadPeriod,
} from "@/features/work-orders";
import { ErrorState } from "@/components/states/ErrorState";
import { Skeleton } from "@/components/ui/skeleton";
import { useUiStore, ViewMode } from "@/stores/uiStore";
import { useSiteStore } from "@/stores/siteStore";
import { WorkOrdersCalendar } from "@/features/work-orders/components/WorkOrdersCalendar";
import { useWorkOrdersCalendar } from "@/features/work-orders/hooks/useWorkOrdersCalendar";
import { parseMonth } from "@/features/work-orders/calendarRules";
import { getZoneDateStr } from "@/features/maintenance-plans/tzHelpers";
import { WorkOrderCreateDialog } from "@/features/work-orders/components/WorkOrderCreateDialog";
import { useCanCreateWorkOrder } from "@/features/work-orders/hooks/useCanCreateWorkOrder";
import { ACCESS_COPY } from "@/features/auth/accessCopy";
import { WorkOrderEditDialog } from "@/features/work-orders/components/WorkOrderEditDialog";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import type { WorkOrderSummary } from "@/features/work-orders/types";

function WorkOrdersContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { activeViewMode, setViewMode } = useUiStore();
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  // Hide create entry points only when the permission list is known and lacks work_orders.create
  const canCreate = useCanCreateWorkOrder();
  const [editingWorkOrder, setEditingWorkOrder] = useState<WorkOrderSummary | null>(null);
  const [deletingWorkOrder, setDeletingWorkOrder] = useState<WorkOrderSummary | null>(null);

  // ─── Read state from URL search params ─────────────────────
  const urlView = (searchParams.get("view") as ViewMode) || "table";
  const urlDate = searchParams.get("date") || "";
  const urlWorkloadPeriod = (searchParams.get("workloadPeriod") as WorkloadPeriod) || "week";

  const currentDate = useMemo(() => parseAnchorDate(urlDate), [urlDate]);

  // Synchronize store view mode with URL param
  useEffect(() => {
    if (urlView && urlView !== activeViewMode) {
      setViewMode(urlView);
    }
  }, [urlView, activeViewMode, setViewMode]);

  const page = Math.max(1, Number(searchParams.get("page")) || 1);
  const pageSize = Math.max(5, Number(searchParams.get("pageSize")) || 25);
  const urlSearch = searchParams.get("search") || "";
  const status = searchParams.get("status") || "all";
  const priority = searchParams.get("priority") || "all";

  // Calendar view: month in the URL (?month=yyyy-MM), "today" in the active site's time zone
  const siteZone = useSiteStore((s) => s.getActiveSiteTimezone());
  const today = getZoneDateStr(new Date(), siteZone);
  const month = parseMonth(searchParams.get("month"), today);

  // Local search query state with React 19 render-time adjustment for URL sync
  const [prevUrlSearch, setPrevUrlSearch] = useState(urlSearch);
  const [searchInput, setSearchInput] = useState(urlSearch);

  if (prevUrlSearch !== urlSearch) {
    setPrevUrlSearch(urlSearch);
    setSearchInput(urlSearch);
  }

  // Helper to push state changes to URL search params
  const updateQueryParams = useCallback(
    (updates: Record<string, string | number | null | undefined>) => {
      const current = new URLSearchParams(searchParams.toString());

      Object.entries(updates).forEach(([key, val]) => {
        if (
          val === null ||
          val === undefined ||
          val === "" ||
          val === "all" ||
          (key === "page" && val === 1) ||
          (key === "pageSize" && val === 25)
        ) {
          current.delete(key);
        } else {
          current.set(key, String(val));
        }
      });

      const queryString = current.toString();
      const targetUrl = queryString ? `${pathname}?${queryString}` : pathname;
      router.push(targetUrl, { scroll: false });
    },
    [pathname, router, searchParams]
  );

  // Debounce search input changes by 300ms before triggering server-side fetch
  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchInput !== urlSearch) {
        updateQueryParams({ search: searchInput.trim(), page: 1 });
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [searchInput, urlSearch, updateQueryParams]);

  // ─── Query Real Live Backend ───────────────────────────────
  const {
    workOrders,
    meta,
    isLoading,
    isError,
    error,
    refetch,
    deleteWorkOrder,
    isDeleting,
  } = useWorkOrdersList({
    page,
    pageSize,
    search: urlSearch,
    status,
    priority,
  });

  const calendar = useWorkOrdersCalendar(
    { search: urlSearch, status, priority },
    activeViewMode === "calendar" || activeViewMode === "workload"
  );

  const hasActiveFilters = Boolean(
    urlSearch || status !== "all" || priority !== "all"
  );

  const handleResetFilters = () => {
    setSearchInput("");
    router.push(pathname, { scroll: false });
  };

  // Filter definitions for Toolbar
  const filters: ToolbarFilterConfig[] = [
    {
      id: "status",
      label: "Status",
      value: status,
      options: [
        { label: "All", value: "all" },
        { label: "Open", value: "open" },
        { label: "In progress", value: "in_progress" },
        { label: "On hold", value: "on_hold" },
        { label: "Complete", value: "complete" },
        { label: "Cancelled", value: "cancelled" },
      ],
      onChange: (val: string) => updateQueryParams({ status: val, page: 1 }),
    },
    {
      id: "priority",
      label: "Priority",
      value: priority,
      options: [
        { label: "All", value: "all" },
        { label: "High", value: "high" },
        { label: "Medium", value: "medium" },
        { label: "Low", value: "low" },
        { label: "None", value: "none" },
      ],
      onChange: (val: string) => updateQueryParams({ priority: val, page: 1 }),
    },
  ];

  return (
    <PageShell>
      {/* Action Header */}
      <PageHeader
        title="Work orders"
        subtitle="Manage, schedule, and track maintenance assignments"
        actions={
          <ViewSwitcher
            value={activeViewMode}
            onChange={(mode) => {
              setViewMode(mode);
              updateQueryParams({ view: mode === "table" ? null : mode, page: 1 });
            }}
          />
        }
        primaryAction={
          canCreate
            ? { label: "New work order", onClick: () => setCreateDialogOpen(true) }
            : undefined
        }
      />

      {/* Toolbar */}
      <Toolbar
        searchValue={searchInput}
        onSearchChange={setSearchInput}
        searchPlaceholder="Search by title, number, or description..."
        filters={filters}
        hasActiveFilters={hasActiveFilters}
        onResetAll={handleResetFilters}
      />

      {/* Content Area according to view and 4 states */}
      {activeViewMode === "calendar" ? (
        <WorkOrdersCalendar
          month={month}
          today={today}
          siteZone={siteZone}
          workOrders={calendar.workOrders}
          total={calendar.total}
          truncated={calendar.truncated}
          isLoading={calendar.isLoading}
          isError={calendar.isError}
          error={calendar.error}
          onRetry={() => calendar.refetch()}
          onMonthChange={(m) => updateQueryParams({ month: m })}
          onOpen={(wo) => router.push(`/work-orders/${wo.id}`)}
        />
      ) : activeViewMode === "workload" ? (
        // Workload matrix (from the ui-audit branch), fed by the same paged, server-filtered loader as the
        // calendar so it covers more than one page and says so when the loader hit its cap.
        <div className="space-y-3">
          {calendar.truncated && (
            <p className="text-xs text-warning" role="status">
              Showing the first {calendar.workOrders.length} of {calendar.total} work orders. Narrow the filters to
              see the rest.
            </p>
          )}
          <WorkOrderWorkloadView
            workOrders={calendar.workOrders}
            isLoading={calendar.isLoading}
            isError={calendar.isError}
            error={calendar.error}
            onRetry={() => calendar.refetch()}
            onSelectWorkOrder={(wo) => router.push(`/work-orders/${wo.id}`)}
            onEditWorkOrder={(wo) => setEditingWorkOrder(wo)}
            currentDate={currentDate}
            onDateChange={(newDate) => updateQueryParams({ date: formatDateKey(newDate) })}
            period={urlWorkloadPeriod}
            onPeriodChange={(newPeriod) =>
              updateQueryParams({ workloadPeriod: newPeriod === "week" ? null : newPeriod })
            }
            hasActiveFilters={hasActiveFilters}
            onResetFilters={handleResetFilters}
            onCreateWorkOrder={canCreate ? () => setCreateDialogOpen(true) : undefined}
          />
        </div>
      ) : isError ? (
        // Error State with Retry
        <ErrorState
          title="Failed to load work orders"
          message={
            error instanceof Error
              ? error.message
              : "Unable to retrieve records from the maintenance server. Please check your connection and retry."
          }
          onRetry={() => refetch()}
        />
      ) : !isLoading && workOrders.length === 0 ? (
        // Empty State (differentiates filtered vs zero records)
        hasActiveFilters ? (
          <EmptyState
            isFiltered
            title="No results"
            description="No work orders match your current filter and search criteria."
            actionLabel="Clear filters"
            onAction={handleResetFilters}
          />
        ) : (
          <EmptyState
            icon={ClipboardList}
            title="No work orders yet"
            description={
              canCreate
                ? "There are currently no maintenance work orders recorded in this facility. Create your first work order to get started."
                : ACCESS_COPY.workOrders.emptyNoCreate
            }
            actionLabel={canCreate ? "New work order" : undefined}
            onAction={canCreate ? () => setCreateDialogOpen(true) : undefined}
          />
        )
      ) : (
        // Success & Loading State (table renders skeleton rows while loading)
        <WorkOrdersTable
          workOrders={workOrders}
          isLoading={isLoading}
          onRowClick={(wo) => router.push(`/work-orders/${wo.id}`)}
          onEdit={(wo) => setEditingWorkOrder(wo)}
          onDelete={(wo) => setDeletingWorkOrder(wo)}
          pagination={
            <Pagination
              page={meta.page}
              pageSize={meta.pageSize}
              total={meta.total}
              onPageChange={(p) => updateQueryParams({ page: p })}
              onPageSizeChange={(ps) => updateQueryParams({ pageSize: ps, page: 1 })}
            />
          }
        />
      )}

      {/* Create Work Order dialog */}
      <WorkOrderCreateDialog
        open={createDialogOpen}
        onOpenChange={setCreateDialogOpen}
      />

      {/* Edit Work Order dialog */}
      <WorkOrderEditDialog
        open={Boolean(editingWorkOrder)}
        onOpenChange={(open) => {
          if (!open) setEditingWorkOrder(null);
        }}
        workOrder={editingWorkOrder}
      />

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        isOpen={Boolean(deletingWorkOrder)}
        onOpenChange={(open) => {
          if (!open) setDeletingWorkOrder(null);
        }}
        title="Delete Work Order"
        description={
          <span>
            Are you sure you want to delete{" "}
            <strong className="font-semibold text-foreground">
              {deletingWorkOrder?.woNumber ? `${deletingWorkOrder.woNumber} - ` : ""}
              {deletingWorkOrder?.title}
            </strong>
            ? This action will archive this work order.
          </span>
        }
        confirmText="Delete work order"
        onConfirm={async () => {
          if (deletingWorkOrder) {
            await deleteWorkOrder(deletingWorkOrder.id);
            setDeletingWorkOrder(null);
          }
        }}
        isLoading={isDeleting}
      />
    </PageShell>
  );
}

function WorkOrdersFallback() {
  return (
    <PageShell>
      <div className="flex items-center justify-between">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-8 w-32" />
      </div>
      <Skeleton className="h-9 w-full" />
      <Skeleton className="h-64 w-full" />
    </PageShell>
  );
}

export default function WorkOrdersPage() {
  return (
    <Suspense fallback={<WorkOrdersFallback />}>
      <WorkOrdersContent />
    </Suspense>
  );
}

/**
 * @file page.tsx
 * @description Work Orders main screen powered by real live backend data.
 * Features URL-persisted search & filter state, server-side pagination,
 * 4 UI states (loading skeleton, empty, error, success), and Calm Precision styling.
 */
"use client";

import React, { Suspense, useState, useEffect, useCallback } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { Plus, ClipboardList, FilterX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ViewSwitcher } from "@/components/shared/ViewSwitcher";
import { FilterBar, FilterConfig } from "@/components/shared/FilterBar";
import { Pagination } from "@/components/shared/Pagination";
import { WorkOrdersTable } from "@/features/work-orders/components/WorkOrdersTable";
import { useWorkOrdersList } from "@/features/work-orders/hooks/useWorkOrdersList";
import { EmptyState } from "@/components/states/EmptyState";
import { ErrorState } from "@/components/states/ErrorState";
import { Skeleton } from "@/components/ui/skeleton";
import { useUiStore } from "@/stores/uiStore";
import { useSiteStore } from "@/stores/siteStore";
import { WorkOrdersCalendar } from "@/features/work-orders/components/WorkOrdersCalendar";
import { useWorkOrdersCalendar } from "@/features/work-orders/hooks/useWorkOrdersCalendar";
import { parseMonth } from "@/features/work-orders/calendarRules";
import { getZoneDateStr } from "@/features/maintenance-plans/tzHelpers";
import { WorkOrderCreateDialog } from "@/features/work-orders/components/WorkOrderCreateDialog";

function WorkOrdersContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { activeViewMode, setViewMode } = useUiStore();
  const [createDialogOpen, setCreateDialogOpen] = useState(false);

  // ─── Read state from URL search params ─────────────────────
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
  } = useWorkOrdersList({
    page,
    pageSize,
    search: urlSearch,
    status,
    priority,
  });

  const calendar = useWorkOrdersCalendar(
    { search: urlSearch, status, priority },
    activeViewMode === "calendar"
  );

  const hasActiveFilters = Boolean(
    urlSearch || status !== "all" || priority !== "all"
  );

  const handleResetFilters = () => {
    setSearchInput("");
    router.push(pathname, { scroll: false });
  };

  // Filter definitions for FilterBar
  const filters: FilterConfig[] = [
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
      onChange: (val) => updateQueryParams({ status: val, page: 1 }),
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
      onChange: (val) => updateQueryParams({ priority: val, page: 1 }),
    },
  ];

  return (
    <div className="space-y-4 max-w-7xl mx-auto">
      {/* Action Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-foreground">
            Work orders
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Manage, schedule, and track maintenance assignments
          </p>
        </div>

        <div className="flex items-center gap-2">
          <ViewSwitcher />

          <Button
            variant="default"
            size="sm"
            className="gap-1.5 cursor-pointer font-semibold shadow-xs"
            onClick={() => setCreateDialogOpen(true)}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New work order</span>
          </Button>
        </div>
      </div>

      {/* Filter Bar */}
      <FilterBar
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
      ) : activeViewMode !== "table" ? (
        <div className="p-12 text-center rounded-xl border border-dashed border-border bg-card/40">
          <h3 className="text-sm font-semibold text-foreground capitalize mb-1">
            {activeViewMode} view
          </h3>
          <p className="text-xs text-muted-foreground max-w-sm mx-auto mb-4 leading-relaxed">
            The {activeViewMode} view will be available in Task 3.2. Please switch
            back to Table view to explore real server-side records.
          </p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setViewMode("table")}
            className="cursor-pointer text-xs"
          >
            Switch to table view
          </Button>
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
            icon={FilterX}
            title="No matching work orders"
            description="No work orders match your current filter and search criteria. Try loosening your filters or resetting them."
            actionLabel="Reset filters"
            onAction={handleResetFilters}
          />
        ) : (
          <EmptyState
            icon={ClipboardList}
            title="No work orders yet"
            description="There are currently no maintenance work orders recorded in this facility. Create your first work order to get started."
            actionLabel="New work order"
            onAction={() => setCreateDialogOpen(true)}
          />
        )
      ) : (
        // Success & Loading State (table renders skeleton rows while loading)
        <WorkOrdersTable
          workOrders={workOrders}
          isLoading={isLoading}
          onRowClick={(wo) => router.push(`/work-orders/${wo.id}`)}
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
    </div>
  );
}

function WorkOrdersFallback() {
  return (
    <div className="space-y-4 max-w-7xl mx-auto">
      <div className="flex items-center justify-between">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-8 w-32" />
      </div>
      <Skeleton className="h-9 w-full" />
      <Skeleton className="h-64 w-full" />
    </div>
  );
}

export default function WorkOrdersPage() {
  return (
    <Suspense fallback={<WorkOrdersFallback />}>
      <WorkOrdersContent />
    </Suspense>
  );
}

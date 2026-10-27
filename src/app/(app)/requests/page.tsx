/**
 * @file page.tsx
 * @description Work Requests main screen powered by real live backend API.
 * Features URL-persisted search & filter state, 4 UI states,
 * "New Request" intake modal, and one-click Approve/Decline actions.
 * Per rules.md §2: strictly typed, zero 'any'.
 */
"use client";

import React, { Suspense, useState, useMemo } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { Plus, Inbox, FilterX, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FilterBar, FilterConfig } from "@/components/shared/FilterBar";
import { EmptyState } from "@/components/states/EmptyState";
import { ErrorState } from "@/components/states/ErrorState";
import { Skeleton } from "@/components/ui/skeleton";
import { Pagination } from "@/components/shared/Pagination";
import { useUrlPagination, useStepBackFromEmptyPage } from "@/hooks/useUrlPagination";
import { useAuthStore } from "@/stores/authStore";
import {
  RequestsTable,
  RequestCreateDialog,
  RequestDeclineDialog,
  useRequests,
  type WorkRequest,
} from "@/features/requests";

function RequestsContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { user } = useAuthStore();

  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [declineTarget, setDeclineTarget] = useState<WorkRequest | null>(null);
  const [processingId, setProcessingId] = useState<string | null>(null);

  // ─── Read state from URL search params ─────────────────────
  const urlSearch = searchParams.get("search") || "";
  const status = searchParams.get("status") || "all";

  const [searchInput, setSearchInput] = useState(urlSearch);
  const { page, pageSize, setPage, setPageSize } = useUrlPagination();

  // Helper to push state changes to URL search params
  const updateQueryParams = (updates: Record<string, string | null | undefined>) => {
    const current = new URLSearchParams(searchParams.toString());

    Object.entries(updates).forEach(([key, val]) => {
      if (val === null || val === undefined || val === "" || val === "all") {
        current.delete(key);
      } else {
        current.set(key, String(val));
      }
    });

    const queryString = current.toString();
    const targetUrl = queryString ? `${pathname}?${queryString}` : pathname;
    router.push(targetUrl, { scroll: false });
  };

  // ─── Query Real Live Backend ───────────────────────────────
  const {
    requests,
    total,
    isLoading,
    isError,
    error,
    refetch,
    createRequest,
    isCreating,
    approveRequest,
    declineRequest,
  } = useRequests({ page, pageSize });
  useStepBackFromEmptyPage(page, requests.length, isLoading, setPage);

  // Filter requests locally by search and status
  const filteredRequests = useMemo(() => {
    return requests.filter((req) => {
      // Status filter
      if (status !== "all" && req.status !== status) {
        return false;
      }

      // Search filter (title, description, requester)
      if (urlSearch.trim()) {
        const q = urlSearch.toLowerCase();
        const titleMatch = req.title.toLowerCase().includes(q);
        const descMatch = req.description?.toLowerCase().includes(q) ?? false;
        const requesterMatch =
          req.requestedBy?.firstName.toLowerCase().includes(q) ||
          req.requestedBy?.lastName.toLowerCase().includes(q) ||
          req.requestedBy?.email?.toLowerCase().includes(q) ||
          false;

        return titleMatch || descMatch || requesterMatch;
      }

      return true;
    });
  }, [requests, status, urlSearch]);

  const hasActiveFilters = Boolean(urlSearch || status !== "all");

  const handleResetFilters = () => {
    setSearchInput("");
    router.push(pathname, { scroll: false });
  };

  // Actions
  const handleApprove = async (request: WorkRequest) => {
    try {
      setProcessingId(request.id);
      await approveRequest(request.id);
    } finally {
      setProcessingId(null);
    }
  };

  const handleDeclineConfirm = async (notes?: string) => {
    if (!declineTarget) return;
    try {
      setProcessingId(declineTarget.id);
      await declineRequest(declineTarget.id, notes);
    } finally {
      setProcessingId(null);
      setDeclineTarget(null);
    }
  };

  // Filter definitions for FilterBar
  const filters: FilterConfig[] = [
    {
      id: "status",
      label: "Status",
      value: status,
      options: [
        { label: "All", value: "all" },
        { label: "Pending", value: "pending" },
        { label: "Approved", value: "approved" },
        { label: "Declined", value: "declined" },
        { label: "Cancelled", value: "cancelled" },
      ],
      onChange: (val) => updateQueryParams({ status: val, page: null }),
    },
  ];

  // Detect 403 Forbidden / missing permission
  const isPermissionDenied =
    isError &&
    typeof error === "object" &&
    error !== null &&
    ("status" in error
      ? (error as { status?: number }).status === 403
      : String(error).includes("403") ||
        String(error).includes("permission") ||
        String(error).includes("FORBIDDEN"));

  const canManage =
    user?.role === "admin" ||
    user?.role === "manager" ||
    user?.role === "owner" ||
    !user?.role;

  return (
    <div className="space-y-4 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-foreground">
            Work requests
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Intake and review maintenance requests before converting to work orders
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="default"
            size="sm"
            className="gap-1.5 cursor-pointer font-semibold shadow-xs"
            onClick={() => setCreateDialogOpen(true)}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New request</span>
          </Button>
        </div>
      </div>

      {/* Filter Bar */}
      <FilterBar
        searchValue={searchInput}
        onSearchChange={(val) => {
          setSearchInput(val);
          updateQueryParams({ search: val.trim() || null, page: null });
        }}
        searchPlaceholder="Search requests by title, description, or requester..."
        filters={filters}
        hasActiveFilters={hasActiveFilters}
        onResetAll={handleResetFilters}
      />

      {/* Content Area according to 4 states */}
      {isPermissionDenied ? (
        <div className="rounded-xl border border-warning/30 bg-warning/5 p-8 text-center max-w-2xl mx-auto space-y-3">
          <div className="mx-auto w-10 h-10 rounded-full bg-warning/10 text-warning flex items-center justify-center">
            <ShieldAlert className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-foreground">
              Permission required for work requests
            </h3>
            <p className="text-xs text-muted-foreground mt-1 max-w-md mx-auto leading-relaxed">
              Your account currently lacks the <code className="font-mono text-xs px-1 py-0.5 rounded bg-muted">work_requests.read</code> permission on the backend.
              Once permissions are granted by your system administrator, live requests will display here automatically.
            </p>
          </div>
          <div className="pt-2 flex justify-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => refetch()}
              className="text-xs cursor-pointer"
            >
              Retry connection
            </Button>
            <Button
              variant="default"
              size="sm"
              onClick={() => setCreateDialogOpen(true)}
              className="text-xs cursor-pointer font-semibold shadow-xs"
            >
              Submit new request
            </Button>
          </div>
        </div>
      ) : isError ? (
        <ErrorState
          title="Failed to load work requests"
          message={
            (error as unknown) instanceof Error
              ? (error as Error).message
              : "Unable to retrieve work requests from the CMMS server. Please retry."
          }
          onRetry={() => refetch()}
        />
      ) : !isLoading && filteredRequests.length === 0 ? (
        hasActiveFilters || page > 1 ? (
          <EmptyState
            icon={FilterX}
            title="No matching work requests"
            description="No requests match your current filters. Try changing or clearing your search criteria."
            actionLabel="Reset filters"
            onAction={handleResetFilters}
          />
        ) : (
          <EmptyState
            icon={Inbox}
            title="No work requests yet"
            description="There are currently no maintenance work requests. Submit your first request to get started."
            actionLabel="New request"
            onAction={() => setCreateDialogOpen(true)}
          />
        )
      ) : (
        <>
          <RequestsTable
            requests={filteredRequests}
            isLoading={isLoading}
            onApprove={handleApprove}
            onDecline={(req) => setDeclineTarget(req)}
            isProcessingId={processingId}
            canManage={canManage}
          />
          {/* The API has no status/search params for requests, so filters only narrow this page. */}
          {hasActiveFilters && (
            <p className="text-xs text-muted-foreground">
              Filters apply to the {requests.length} requests on this page.
            </p>
          )}
          {total > 0 && (
            <Pagination
              total={total}
              page={page}
              pageSize={pageSize}
              onPageChange={setPage}
              onPageSizeChange={setPageSize}
            />
          )}
        </>
      )}

      {/* Create Dialog */}
      <RequestCreateDialog
        open={createDialogOpen}
        onOpenChange={setCreateDialogOpen}
        onSubmit={createRequest}
        isSubmitting={isCreating}
      />

      {/* Decline Confirmation Dialog */}
      <RequestDeclineDialog
        open={Boolean(declineTarget)}
        onOpenChange={(open) => !open && setDeclineTarget(null)}
        requestTitle={declineTarget?.title}
        onConfirm={handleDeclineConfirm}
        isSubmitting={Boolean(processingId)}
      />
    </div>
  );
}

function RequestsFallback() {
  return (
    <div className="space-y-4 max-w-7xl mx-auto">
      <div className="flex items-center justify-between">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-8 w-28" />
      </div>
      <Skeleton className="h-9 w-full" />
      <Skeleton className="h-64 w-full" />
    </div>
  );
}

export default function RequestsPage() {
  return (
    <Suspense fallback={<RequestsFallback />}>
      <RequestsContent />
    </Suspense>
  );
}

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
import { Plus, Inbox, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  PageShell,
  PageHeader,
  Toolbar,
  EmptyState,
  type ToolbarFilterConfig,
} from "@/components/shared";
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

  // Filter definitions for Toolbar
  const filters: ToolbarFilterConfig[] = [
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
    <PageShell>
      {/* Header */}
      <PageHeader
        title="Work requests"
        subtitle="Intake and review maintenance requests before converting to work orders"
        primaryAction={{
          label: "New request",
          onClick: () => setCreateDialogOpen(true),
        }}
      />

      {/* Toolbar */}
      <Toolbar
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
        <EmptyState
          icon={ShieldAlert}
          title="Permission required for work requests"
          description="Your account currently lacks the work_requests.read permission on the backend. Once permissions are granted by your system administrator, live requests will display here automatically."
          actionLabel="Submit new request"
          onAction={() => setCreateDialogOpen(true)}
        />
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
            isFiltered
            title="No results"
            description="No requests match your current search and filter criteria."
            actionLabel="Clear filters"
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
    </PageShell>
  );
}

function RequestsFallback() {
  return (
    <PageShell>
      <div className="flex items-center justify-between">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-8 w-28" />
      </div>
      <Skeleton className="h-9 w-full" />
      <Skeleton className="h-64 w-full" />
    </PageShell>
  );
}

export default function RequestsPage() {
  return (
    <Suspense fallback={<RequestsFallback />}>
      <RequestsContent />
    </Suspense>
  );
}

/**
 * @file page.tsx
 * @description Teams & Users page displaying teammates list, role badges, facility assignments,
 * and user invitation modal with real API integration.
 * Adheres to rules.md: 4 states, design tokens, sentence case, zero 'any'.
 *
 * FIX-CAP-2-B: Added server-side pagination via URL search params (page, pageSize).
 * Search is server-side (useUsers already accepts a `search` param forwarded to the API).
 */
"use client";

import React, { useState, useCallback, useEffect } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { UserPlus, Users as UsersIcon, FilterX, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FilterBar } from "@/components/shared/FilterBar";
import { Pagination } from "@/components/shared/Pagination";
import { UsersTable } from "@/features/users/components/UsersTable";
import { InviteUserDialog } from "@/features/users/components/InviteUserDialog";
import { useUsers } from "@/features/users/hooks/useUsers";
import { EmptyState } from "@/components/states/EmptyState";
import { ErrorState } from "@/components/states/ErrorState";
import { useSiteStore } from "@/stores/siteStore";
import type { InviteUserFormValues } from "@/features/users/types";

export default function UsersPage() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // ─── URL search params ────────────────────────────────────
  const page = Math.max(1, Number(searchParams.get("page")) || 1);
  const pageSize = Math.max(5, Number(searchParams.get("pageSize")) || 25);
  const urlSearch = searchParams.get("search") || "";

  // Local search state synced with URL
  const [prevUrlSearch, setPrevUrlSearch] = useState(urlSearch);
  const [searchInput, setSearchInput] = useState(urlSearch);
  if (prevUrlSearch !== urlSearch) {
    setPrevUrlSearch(urlSearch);
    setSearchInput(urlSearch);
  }

  const [inviteDialogOpen, setInviteDialogOpen] = useState(false);
  const activeSiteId = useSiteStore((state) => state.activeSiteId);

  const updateQueryParams = useCallback(
    (updates: Record<string, string | number | null | undefined>) => {
      const current = new URLSearchParams(searchParams.toString());
      Object.entries(updates).forEach(([key, val]) => {
        if (
          val === null ||
          val === undefined ||
          val === "" ||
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
    [router, pathname, searchParams]
  );

  // Debounce search → URL (300ms)
  useEffect(() => {
    const id = setTimeout(() => {
      if (searchInput !== urlSearch) {
        updateQueryParams({ search: searchInput.trim() || null, page: 1 });
      }
    }, 300);
    return () => clearTimeout(id);
  }, [searchInput, urlSearch, updateQueryParams]);


  const {
    users,
    total,
    roles,
    sites,
    isLoading,
    isError,
    error,
    refetch,
    inviteUser,
    isInviting,
  } = useUsers({ search: urlSearch || undefined, page, pageSize });

  const handleInviteSubmit = async (values: InviteUserFormValues) => {
    await inviteUser(values);
    setInviteDialogOpen(false);
  };


  const hasSearch = searchInput.trim().length > 0;

  return (
    <div className="space-y-4 max-w-7xl mx-auto">
      {/* Header with Title & Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-foreground">
            People
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Manage teammate access, roles, and facility assignments
          </p>
        </div>

        <Button
          variant="default"
          size="sm"
          onClick={() => setInviteDialogOpen(true)}
          className="gap-1.5 cursor-pointer font-semibold shadow-xs"
        >
          <UserPlus className="w-3.5 h-3.5" />
          <span>Invite teammate</span>
        </Button>
      </div>

      {/* Phase 7 Scope Notice Banner */}
      <div className="flex items-start gap-2.5 p-3 rounded-lg border border-border/80 bg-muted/30 text-xs text-muted-foreground">
        <Info className="w-4 h-4 shrink-0 text-info mt-0.5" />
        <div className="space-y-0.5">
          <p className="font-medium text-foreground">
            Phase 7 settings scope note
          </p>
          <p>
            Custom Role & Permission matrices, Teams groupings, labor rates, and user suspension
            actions are scheduled for implementation in Phase 7 (Settings & Org Config).
          </p>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
        <div className="flex-1">
          <FilterBar
            searchValue={searchInput}
            onSearchChange={setSearchInput}
            searchPlaceholder="Search teammates by name, email, role, or facility..."
            hasActiveFilters={hasSearch}
            onResetAll={() => {
              setSearchInput("");
              updateQueryParams({ search: null, page: 1 });
            }}
          />
        </div>
      </div>

      {/* 4-State UI Handling */}
      {isError ? (
        <ErrorState
          title="Failed to load teammates"
          message={
            error instanceof Error
              ? error.message
              : "Unable to retrieve users from the CMMS server. Please verify your connection."
          }
          onRetry={() => refetch()}
        />
      ) : isLoading ? (
        <UsersTable users={[]} isLoading={true} />
      ) : users.length === 0 && !urlSearch ? (
        <EmptyState
          icon={UsersIcon}
          title="No teammates found"
          description="Your organization has no registered users or pending invitations."
          actionLabel="Invite teammate"
          onAction={() => setInviteDialogOpen(true)}
        />
      ) : users.length === 0 ? (
        <EmptyState
          icon={FilterX}
          title="No matching teammates"
          description={`No users found matching "${urlSearch}". Try adjusting your search query.`}
          actionLabel="Clear search"
          onAction={() => {
            setSearchInput("");
            updateQueryParams({ search: null, page: 1 });
          }}
        />
      ) : (
        <>
          <UsersTable users={users} isLoading={false} />
          {total > 0 && (
            <Pagination
              total={total}
              page={page}
              pageSize={pageSize}
              onPageChange={(p) => updateQueryParams({ page: p })}
              onPageSizeChange={(ps) => updateQueryParams({ pageSize: ps, page: 1 })}
            />
          )}
        </>
      )}

      {/* Invite Teammate Modal Dialog */}
      <InviteUserDialog
        open={inviteDialogOpen}
        onOpenChange={setInviteDialogOpen}
        roles={roles}
        sites={sites}
        defaultSiteId={activeSiteId}
        onSubmit={handleInviteSubmit}
        isSubmitting={isInviting}
      />
    </div>
  );
}

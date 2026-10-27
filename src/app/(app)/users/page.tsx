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
import { UserPlus, Users as UsersIcon, FilterX } from "lucide-react";
import { Pagination } from "@/components/shared/Pagination";
import { PageShell, PageHeader, Toolbar, EmptyState } from "@/components/shared";
import { UsersTable } from "@/features/users/components/UsersTable";
import { InviteUserDialog } from "@/features/users/components/InviteUserDialog";
import { useUsers } from "@/features/users/hooks/useUsers";
import { ErrorState } from "@/components/states/ErrorState";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { useSiteStore } from "@/stores/siteStore";
import type { InviteUserFormValues, User } from "@/features/users/types";

export default function UsersPage() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [deletingUser, setDeletingUser] = useState<User | null>(null);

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
    deleteUser,
    isDeleting,
  } = useUsers({ search: urlSearch || undefined, page, pageSize });

  const handleInviteSubmit = async (values: InviteUserFormValues) => {
    await inviteUser(values);
    setInviteDialogOpen(false);
  };


  const hasSearch = searchInput.trim().length > 0;

  return (
    <PageShell>
      {/* Header with Title & Action */}
      <PageHeader
        title="People"
        subtitle="Manage teammate access, roles, and facility assignments"
        primaryAction={{
          label: "Invite teammate",
          icon: UserPlus,
          onClick: () => setInviteDialogOpen(true),
        }}
      />

      {/* Filter Toolbar: server-side search, mirrored to the URL */}
      <Toolbar
        searchValue={searchInput}
        onSearchChange={setSearchInput}
        searchPlaceholder="Search teammates by name, email, role, or facility..."
        hasActiveFilters={hasSearch}
        onResetAll={() => {
          setSearchInput("");
          updateQueryParams({ search: null, page: 1 });
        }}
      />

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
          title="No teammates found yet"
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
          <UsersTable
            users={users}
            isLoading={false}
            onDelete={(user) => setDeletingUser(user)}
          />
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

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        isOpen={Boolean(deletingUser)}
        onOpenChange={(open) => {
          if (!open) setDeletingUser(null);
        }}
        title="Remove Teammate"
        description={
          <span>
            Are you sure you want to remove{" "}
            <strong className="font-semibold text-foreground">
              {deletingUser?.firstName
                ? `${deletingUser.firstName} ${deletingUser.lastName || ""}`.trim()
                : deletingUser?.email}
            </strong>
            ? This action will revoke their access to the workspace.
          </span>
        }
        confirmText="Remove teammate"
        onConfirm={async () => {
          if (deletingUser) {
            await deleteUser(deletingUser.id);
            setDeletingUser(null);
          }
        }}
        isLoading={isDeleting}
      />
    </PageShell>
  );
}

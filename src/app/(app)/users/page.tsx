/**
 * @file page.tsx
 * @description Teams & Users page displaying teammates list, role badges, facility assignments,
 * and user invitation modal with real API integration.
 * Adheres to rules.md: 4 states, design tokens, sentence case, zero 'any'.
 */
"use client";

import React, { useState, useMemo } from "react";
import { UserPlus, Users as UsersIcon, FilterX, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FilterBar } from "@/components/shared/FilterBar";
import { UsersTable } from "@/features/users/components/UsersTable";
import { InviteUserDialog } from "@/features/users/components/InviteUserDialog";
import { useUsers } from "@/features/users/hooks/useUsers";
import { EmptyState } from "@/components/states/EmptyState";
import { ErrorState } from "@/components/states/ErrorState";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { useSiteStore } from "@/stores/siteStore";
import type { InviteUserFormValues, User } from "@/features/users/types";

export default function UsersPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [inviteDialogOpen, setInviteDialogOpen] = useState(false);
  const [deletingUser, setDeletingUser] = useState<User | null>(null);

  const activeSiteId = useSiteStore((state) => state.activeSiteId);

  const {
    users,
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
  } = useUsers();

  // Filter users by search query (name, email, role, facility)
  const filteredUsers = useMemo(() => {
    if (!searchQuery.trim()) return users;
    const q = searchQuery.toLowerCase().trim();
    return users.filter((user) => {
      const fullName = `${user.firstName || ""} ${user.lastName || ""}`.toLowerCase();
      const email = (user.email || "").toLowerCase();
      const role = (user.siteAccess?.[0]?.role?.name || user.siteAccess?.[0]?.roleId || "").toLowerCase();
      const site = (user.siteAccess?.[0]?.site?.name || "").toLowerCase();
      return (
        fullName.includes(q) ||
        email.includes(q) ||
        role.includes(q) ||
        site.includes(q)
      );
    });
  }, [users, searchQuery]);

  const handleInviteSubmit = async (values: InviteUserFormValues) => {
    await inviteUser(values);
    setInviteDialogOpen(false);
  };

  const hasSearch = searchQuery.trim().length > 0;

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
            searchValue={searchQuery}
            onSearchChange={setSearchQuery}
            searchPlaceholder="Search teammates by name, email, role, or facility..."
            hasActiveFilters={hasSearch}
            onResetAll={() => setSearchQuery("")}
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
      ) : users.length === 0 ? (
        <EmptyState
          icon={UsersIcon}
          title="No teammates found"
          description="Your organization has no registered users or pending invitations."
          actionLabel="Invite teammate"
          onAction={() => setInviteDialogOpen(true)}
        />
      ) : filteredUsers.length === 0 ? (
        <EmptyState
          icon={FilterX}
          title="No matching teammates"
          description={`No users found matching "${searchQuery}". Try adjusting your search query.`}
          actionLabel="Clear search"
          onAction={() => setSearchQuery("")}
        />
      ) : (
        <UsersTable
          users={filteredUsers}
          isLoading={false}
          onDelete={(user) => setDeletingUser(user)}
        />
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
    </div>
  );
}

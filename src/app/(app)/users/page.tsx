/**
 * @file page.tsx
 * @description Teams & Users page displaying teammates list, role badges, facility assignments,
 * and user invitation modal with real API integration.
 * Adheres to rules.md: 4 states, design tokens, sentence case, zero 'any'.
 */
"use client";

import React, { useState, useMemo } from "react";
import { UserPlus, Users as UsersIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  PageShell,
  PageHeader,
  Toolbar,
  EmptyState,
} from "@/components/shared";
import { UsersTable } from "@/features/users/components/UsersTable";
import { InviteUserDialog } from "@/features/users/components/InviteUserDialog";
import { useUsers } from "@/features/users/hooks/useUsers";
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

      {/* Filter Toolbar */}
      <Toolbar
        searchValue={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder="Search teammates by name, email, role, or facility..."
        hasActiveFilters={hasSearch}
        onResetAll={() => setSearchQuery("")}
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
      ) : users.length === 0 ? (
        <EmptyState
          icon={UsersIcon}
          title="No teammates found yet"
          description="Your organization has no registered users or pending invitations."
          actionLabel="Invite teammate"
          onAction={() => setInviteDialogOpen(true)}
        />
      ) : filteredUsers.length === 0 ? (
        <EmptyState
          isFiltered
          title="No results"
          description={`No users found matching "${searchQuery}". Try adjusting your search query.`}
          actionLabel="Clear filters"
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
    </PageShell>
  );
}

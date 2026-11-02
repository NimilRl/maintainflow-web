/**
 * @file page.tsx
 * @description Main Permissions Matrix route (/permissions).
 * Visible only to owner/admin to manage role-based permission grants.
 * Features 4 UI states, mobile switch view, desktop sticky matrix, and review modal.
 */

"use client";

import React, { Suspense } from "react";
import { ShieldCheck } from "lucide-react";
import { PageShell, PageHeader, Toolbar, EmptyState } from "@/components/shared";
import { ErrorState } from "@/components/states/ErrorState";
import { useAuthStore } from "@/stores/authStore";
import { canManagePermissions } from "@/lib/permissions";
import {
  usePermissionsMatrix,
  PermissionsMatrixTable,
  PermissionsMobileView,
  PermissionsStickyBar,
  PermissionsReviewDialog,
  PermissionsSkeleton,
} from "@/features/permissions";

function PermissionsContent() {
  const { user, isLoading: authLoading } = useAuthStore();
  const canManage = canManagePermissions({
    role: user?.role ?? ("viewer" as never),
  });

  const {
    roles,
    modules,
    catalogue,
    searchQuery,
    setSearchQuery,
    hasPermission,
    getRoleKeys,
    togglePermission,
    toggleModuleForRole,
    roleDiffs,
    totalUnsavedChanges,
    reviewDialogOpen,
    setReviewDialogOpen,
    discardChanges,
    saveChanges,
    isLoading,
    isSaving,
    isError,
    error,
    refetch,
  } = usePermissionsMatrix();

  // Auth loading state
  if (authLoading) {
    return <PermissionsSkeleton />;
  }

  // Access restricted state
  if (!canManage) {
    return (
      <PageShell>
        <PageHeader
          title="Permissions matrix"
          subtitle="Configure permission grants for each role across the organisation."
        />
        <EmptyState
          icon={ShieldCheck}
          title="Access restricted"
          description="Only organisation owners and administrators can view and manage permissions."
        />
      </PageShell>
    );
  }

  // Data loading state
  if (isLoading) {
    return <PermissionsSkeleton />;
  }

  // Error state
  if (isError) {
    return (
      <PageShell>
        <PageHeader
          title="Permissions matrix"
          subtitle="Configure permission grants for each role across the organisation."
        />
        <ErrorState
          title="Failed to load permissions"
          message={
            error instanceof Error
              ? error.message
              : "Could not retrieve roles and permissions from the server."
          }
          onRetry={refetch}
        />
      </PageShell>
    );
  }

  // Empty state
  if (roles.length === 0) {
    return (
      <PageShell>
        <PageHeader
          title="Permissions matrix"
          subtitle="Configure permission grants for each role across the organisation."
        />
        <EmptyState
          icon={ShieldCheck}
          title="No roles found"
          description="No roles are currently configured in this organisation."
        />
      </PageShell>
    );
  }

  return (
    <PageShell className="pb-20">
      <PageHeader
        title="Permissions matrix"
        subtitle="System roles are read-only templates. Custom roles can be tailored with specific permission grants."
      />

      {/* Toolbar with Search filter */}
      <Toolbar
        searchValue={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder="Filter permissions by key or description…"
      />

      {/* Desktop Grid View */}
      <div className="hidden md:block">
        <PermissionsMatrixTable
          roles={roles}
          modules={modules}
          catalogue={catalogue}
          hasPermission={hasPermission}
          getRoleKeys={getRoleKeys}
          togglePermission={togglePermission}
          toggleModuleForRole={toggleModuleForRole}
        />
      </div>

      {/* Mobile Switch View */}
      <div className="md:hidden">
        <PermissionsMobileView
          roles={roles}
          modules={modules}
          catalogue={catalogue}
          hasPermission={hasPermission}
          getRoleKeys={getRoleKeys}
          togglePermission={togglePermission}
          toggleModuleForRole={toggleModuleForRole}
        />
      </div>

      {/* Unsaved Changes Floating Bar */}
      <PermissionsStickyBar
        unsavedCount={totalUnsavedChanges}
        onDiscard={discardChanges}
        onReview={() => setReviewDialogOpen(true)}
        disabled={isSaving}
      />

      {/* Confirmation & Review Dialog */}
      <PermissionsReviewDialog
        open={reviewDialogOpen}
        onOpenChange={setReviewDialogOpen}
        roleDiffs={roleDiffs}
        catalogue={catalogue}
        onConfirm={saveChanges}
        isSaving={isSaving}
      />
    </PageShell>
  );
}

export default function PermissionsPage() {
  return (
    <Suspense fallback={<PermissionsSkeleton />}>
      <PermissionsContent />
    </Suspense>
  );
}

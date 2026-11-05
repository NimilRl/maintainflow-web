/**
 * @file page.tsx
 * @description Main Permissions route (/permissions) with 2 tabs:
 * 1. "Roles × Permissions" (?tab=roles): Matrix view of permission grants per role.
 * 2. "People access" (?tab=people): Teammate facility assignments and role configuration.
 *
 * Visible only to owner/admin. Adheres to rules.md: 4 UI states, dark mode, 44px targets, zero 'any'.
 */

"use client";

import { useTranslations } from "next-intl";
import { PermissionsHistoryTab } from "@/features/permissions/components/PermissionsHistoryTab";
import React, { Suspense, useCallback, useEffect, useState } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { History, Info, ShieldCheck, Shield, Users } from "lucide-react";
import { PageShell, PageHeader, Toolbar, EmptyState } from "@/components/shared";
import { ErrorState } from "@/components/states/ErrorState";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { useAuthStore } from "@/stores/authStore";
import { canManagePermissions, canManageSettings } from "@/lib/permissions";
import type { RoleResponseDto } from "@/lib/api/generated/model";
import {
  usePermissionsMatrix,
  PermissionsMatrixTable,
  PermissionsMobileView,
  PermissionsStickyBar,
  PermissionsReviewDialog,
  PermissionsSkeleton,
  PeopleAccessTab,
  extractCreatedRoleId,
} from "@/features/permissions";
import { DuplicateRoleDialog } from "@/features/permissions/components/DuplicateRoleDialog";

function RolesPermissionsContent() {
  const t = useTranslations("permissionAccess");
  const user = useAuthStore((state) => state.user);
  const canDuplicate = canManageSettings({ role: user?.role ?? ("viewer" as never) });
  const [duplicateSource, setDuplicateSource] = useState<RoleResponseDto | null>(null);
  const [highlightRoleId, setHighlightRoleId] = useState<string | null>(null);
  useEffect(() => {
    if (!highlightRoleId) return;
    const timer = setTimeout(() => setHighlightRoleId(null), 4000);
    return () => clearTimeout(timer);
  }, [highlightRoleId]);
  const {
    roles,
    createRole,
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

  // Data loading state
  if (isLoading) {
    return <PermissionsSkeleton />;
  }

  // Error state
  if (isError) {
    return (
      <ErrorState
        title="Failed to load permissions"
        message={
          error instanceof Error
            ? error.message
            : "Could not retrieve roles and permissions from the server."
        }
        onRetry={refetch}
      />
    );
  }

  // Empty state
  if (roles.length === 0) {
    return (
      <EmptyState
        icon={ShieldCheck}
        title="No roles found"
        description="No roles are currently configured in this organisation."
      />
    );
  }

  return (
    <div className="space-y-4">
      <p className="flex items-start gap-2 rounded-lg border border-border bg-muted/40 p-3 text-sm text-muted-foreground">
        <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        <span>{t("lockedNote")}</span>
      </p>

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
          onDuplicate={canDuplicate ? setDuplicateSource : undefined}
          highlightRoleId={highlightRoleId}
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
          onDuplicate={canDuplicate ? setDuplicateSource : undefined}
          highlightRoleId={highlightRoleId}
        />
      </div>

      {/* Unsaved Changes Floating Bar (strictly scoped to roles tab) */}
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

      <DuplicateRoleDialog
        role={duplicateSource}
        onClose={() => setDuplicateSource(null)}
        onCreate={async (payload) => {
          const created = await createRole(payload);
          setHighlightRoleId(extractCreatedRoleId(created) ?? null);
        }}
      />
    </div>
  );
}

function PermissionsContent() {
  const t = useTranslations("permissionAccess");
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const { user, isLoading: authLoading } = useAuthStore();
  const canManage = canManagePermissions({
    role: user?.role ?? ("viewer" as never),
  });

  const tabParam = searchParams.get("tab");
  const activeTab = tabParam === "history" ? "history" : tabParam === "people" ? "people" : "roles";

  const handleTabChange = useCallback(
    (newTab: string) => {
      const current = new URLSearchParams(searchParams.toString());
      if (newTab === "roles") {
        current.delete("tab");
      } else {
        current.set("tab", newTab);
      }
      const qs = current.toString();
      const targetUrl = qs ? `${pathname}?${qs}` : pathname;
      router.push(targetUrl, { scroll: false });
    },
    [router, pathname, searchParams]
  );

  // Auth loading state
  if (authLoading) {
    return <PermissionsSkeleton />;
  }

  // Access restricted state (Owner/Admin only)
  if (!canManage) {
    return (
      <PageShell>
        <PageHeader
          title="Permissions"
          subtitle="Configure permission grants and teammate facility access across the organisation."
        />
        <EmptyState
          icon={ShieldCheck}
          title="Access restricted"
          description="Only organisation owners and administrators can view and manage permissions."
        />
      </PageShell>
    );
  }

  return (
    <PageShell className="pb-24">
      <PageHeader
        title="Permissions"
        subtitle="Manage role permission grants and assign teammates to facilities with specific site roles."
      />

      {/* Tabs Switcher: Roles × Permissions vs People Access */}
      <Tabs
        value={activeTab}
        onValueChange={handleTabChange}
        className="w-full space-y-6"
      >
        <div className="w-full overflow-x-auto pb-1">
          <TabsList className="min-h-11 h-auto p-1 bg-muted/60 border border-border/80 rounded-xl inline-flex w-auto min-w-full sm:min-w-0">
            <TabsTrigger
              value="roles"
              className="min-h-11 gap-2 px-3.5 py-1.5 text-xs font-medium rounded-lg cursor-pointer data-active:bg-card data-active:text-foreground data-active:shadow-xs"
            >
              <Shield className="w-3.5 h-3.5" />
              Roles × Permissions
            </TabsTrigger>

            <TabsTrigger
              value="people"
              className="min-h-11 gap-2 px-3.5 py-1.5 text-xs font-medium rounded-lg cursor-pointer data-active:bg-card data-active:text-foreground data-active:shadow-xs"
            >
              <Users className="w-3.5 h-3.5" />
              People access
            </TabsTrigger>
            <TabsTrigger
              value="history"
              className="min-h-11 gap-2 px-3.5 py-1.5 text-xs font-medium rounded-lg cursor-pointer data-active:bg-card data-active:text-foreground data-active:shadow-xs"
            >
              <History className="w-3.5 h-3.5" aria-hidden="true" />
              {t("history")}
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="roles" className="mt-0 outline-none">
          <RolesPermissionsContent />
        </TabsContent>

        <TabsContent value="people" className="mt-0 outline-none">
          <PeopleAccessTab />
        </TabsContent>
        <TabsContent value="history" className="mt-0 outline-none"><PermissionsHistoryTab /></TabsContent>
      </Tabs>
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

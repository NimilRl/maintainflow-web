/**
 * @file PeopleAccessTab.tsx
 * @description Teammate facility access management view for /permissions?tab=people.
 * Displays searchable, server-paginated list of teammates with their facility role badges.
 * Clicking a teammate opens the granular facility access drawer/dialog.
 * Adheres to rules.md: 4 UI states, honest pagination counts, 44px touch targets, zero 'any'.
 */

"use client";

import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { canManagePermissions } from "@/lib/permissions";
import { isPermissionOverridesEnabled } from "../flag";
import { canEditOwnRow } from "../permissionsPeopleRules";
import { UserOverridesDialog } from "./UserOverridesDialog";
import React, { useState, useEffect, useMemo, useCallback } from "react";
import { Users, Settings2, UserX } from "lucide-react";
import { Toolbar, EmptyState } from "@/components/shared";
import { Pagination } from "@/components/shared/Pagination";
import { ErrorState } from "@/components/states/ErrorState";
import { Button } from "@/components/ui/button";
import { UserAvatar } from "@/features/users/components/UserAvatar";
import { UserSiteBadges } from "./UserSiteBadges";
import { UserAccessDialog } from "./UserAccessDialog";
import { useUsers } from "@/features/users/hooks/useUsers";
import { useRoles } from "@/features/roles/hooks/useRoles";
import { useSiteStore } from "@/stores/siteStore";
import { useSitesControllerFindAll } from "@/lib/api/generated/sites/sites";
import { useAuthStore } from "@/stores/authStore";
import { unwrapArray } from "@/lib/api/unwrap";
import type { User } from "@/features/users/types";
import type { SiteLookupItem } from "../permissionsPeopleRules";

function TeammateStatusBadge({ status }: { status: string }) {
  const normalized = (status || "").toLowerCase().trim();

  if (normalized === "active") {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400 select-none">
        <span
          className="size-1.5 rounded-full bg-emerald-500 shrink-0"
          aria-hidden="true"
        />
        <span>Active</span>
      </span>
    );
  }

  if (normalized === "invited") {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-600 dark:text-amber-400 select-none">
        <span
          className="size-1.5 rounded-full bg-amber-500 shrink-0"
          aria-hidden="true"
        />
        <span>Invited</span>
      </span>
    );
  }

  if (normalized === "suspended") {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-destructive select-none">
        <span
          className="size-1.5 rounded-full bg-destructive shrink-0"
          aria-hidden="true"
        />
        <span>Suspended</span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground select-none">
      <span
        className="size-1.5 rounded-full bg-muted-foreground shrink-0"
        aria-hidden="true"
      />
      <span>{status || "Unknown"}</span>
    </span>
  );
}

function PeopleTableSkeleton() {
  return (
    <div className="space-y-4">
      <div className="h-10 w-full max-w-sm bg-muted/60 rounded-lg animate-pulse" />
      <div className="border border-border rounded-xl bg-card overflow-hidden">
        <div className="divide-y divide-border/60">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="flex items-center justify-between p-4 gap-4 animate-pulse">
              <div className="flex items-center gap-3 min-w-[200px]">
                <div className="size-8 rounded-full bg-muted shrink-0" />
                <div className="space-y-1.5">
                  <div className="h-3.5 w-32 bg-muted rounded" />
                  <div className="h-2.5 w-44 bg-muted/70 rounded" />
                </div>
              </div>
              <div className="h-4 w-16 bg-muted rounded hidden sm:block" />
              <div className="h-5 w-48 bg-muted rounded hidden md:block" />
              <div className="h-9 w-28 bg-muted rounded shrink-0" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export interface PeopleAccessTabProps {
  className?: string;
}

export function PeopleAccessTab({ className = "" }: PeopleAccessTabProps) {
  const t = useTranslations("permissionAccess");
  const actor = useAuthStore((s) => s.user);
  const overridesEnabled = isPermissionOverridesEnabled() && canManagePermissions({ role: actor?.role ?? "operator" });
  const [overrideUser, setOverrideUser] = useState<User | null>(null);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const onOverrideCount = useCallback((id: string, count: number) => setCounts((previous) => previous[id] === count ? previous : { ...previous, [id]: count }), []);
  const currentUserId = useAuthStore((s) => s.userId);
  const { activeSiteId, sites: storeSites } = useSiteStore();

  // Fresh sites fetch
  const sitesQuery = useSitesControllerFindAll();
  const allSites: SiteLookupItem[] = useMemo(() => {
    const fetched = unwrapArray<SiteLookupItem>(sitesQuery.data);
    if (fetched && fetched.length > 0) return fetched;
    return storeSites.map((s) => ({ id: s.id, name: s.name }));
  }, [sitesQuery.data, storeSites]);

  // Roles catalogue
  const { roles: allRoles } = useRoles();

  // Search & Pagination state
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);

  // Debounce search by 300ms
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1); // Reset to page 1 on new search
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // Users query
  const {
    users,
    total,
    isLoading: usersLoading,
    isError,
    error,
    refetch,
  } = useUsers({
    search: debouncedSearch || undefined,
    page,
    pageSize,
  });

  // Target user selection for Access Dialog
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);

  const handleOpenUserAccess = useCallback((user: User) => {
    setSelectedUser(user);
    setDialogOpen(true);
  }, []);

  const handlePageChange = useCallback((newPage: number) => {
    setPage(newPage);
  }, []);

  const handlePageSizeChange = useCallback((newSize: number) => {
    setPageSize(newSize);
    setPage(1);
  }, []);

  // 1. Loading state
  if (usersLoading && users.length === 0) {
    return <PeopleTableSkeleton />;
  }

  // 2. Error state
  if (isError) {
    return (
      <ErrorState
        title="Failed to load teammates"
        message={
          error instanceof Error
            ? error.message
            : "Could not retrieve users list from the server."
        }
        onRetry={refetch}
      />
    );
  }

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Search Toolbar */}
      <Toolbar
        searchValue={searchInput}
        onSearchChange={setSearchInput}
        searchPlaceholder="Search teammates by name or email…"
      />

      {/* 3. Empty state: No users or no search results */}
      {users.length === 0 ? (
        <EmptyState
          icon={debouncedSearch ? UserX : Users}
          title={debouncedSearch ? "No matching teammates found" : "No teammates found"}
          description={
            debouncedSearch
              ? `No users matched "${debouncedSearch}". Try a different keyword.`
              : "No teammates are currently registered in this organisation."
          }
          isFiltered={Boolean(debouncedSearch)}
          onClearFilters={debouncedSearch ? () => setSearchInput("") : undefined}
        />
      ) : (
        /* 4. Success state: Users table */
        <div className="border border-border rounded-xl bg-card overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="block w-full text-left text-xs border-collapse sm:table">
              <thead className="hidden sm:table-header-group">
                <tr className="border-b border-border/80 bg-muted/40 text-muted-foreground font-medium">
                  <th scope="col" className="py-3 px-4 min-w-0 md:min-w-[200px]">
                    Teammate
                  </th>
                  <th scope="col" className="hidden md:table-cell py-3 px-4 min-w-[100px]">
                    Status
                  </th>
                  <th scope="col" className="hidden md:table-cell py-3 px-4 min-w-[260px]">
                    Facility access
                  </th>
                  <th scope="col" className="py-3 px-2 sm:px-4 text-right sm:min-w-[140px]">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="block divide-y divide-border/60 sm:table-row-group">
                {users.map((user) => {
                  const isCurrent = user.id === currentUserId;
                  const fullName =
                    `${user.firstName || ""} ${user.lastName || ""}`.trim() || user.email;

                  return (
                    <tr
                      key={user.id}
                      className="grid grid-cols-1 hover:bg-muted/30 transition-colors cursor-pointer group sm:table-row"
                      onClick={() => handleOpenUserAccess(user)}
                    >
                      {/* Teammate Name & Email */}
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2.5 min-w-[180px]">
                          <UserAvatar
                            firstName={user.firstName}
                            lastName={user.lastName}
                            email={user.email}
                            avatarUrl={user.avatarUrl}
                            size="md"
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="font-semibold text-foreground truncate group-hover:text-primary transition-colors">
                                {fullName}
                              </span>
                              {overridesEnabled && counts[user.id] !== undefined && <Badge variant="outline">{t("customCount", { count: counts[user.id] })}</Badge>}
                              {isCurrent && (
                                <span className="px-1.5 py-0.2 rounded text-[10px] font-medium bg-muted text-muted-foreground border border-border/80 shrink-0">
                                  You
                                </span>
                              )}
                            </div>
                            <span className="text-muted-foreground text-[11px] truncate block">
                              {user.email}
                            </span>
                            {/* Phone layout: status + facility badges live under the name */}
                            <div className="md:hidden mt-1.5 flex flex-wrap items-center gap-1.5">
                              <TeammateStatusBadge status={user.status} />
                              <UserSiteBadges siteAccess={user.siteAccess} />
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Status */}
                      <td className="hidden md:table-cell py-3 px-4">
                        <TeammateStatusBadge status={user.status} />
                      </td>

                      {/* Facility access badges */}
                      <td className="hidden md:table-cell py-3 px-4">
                        <UserSiteBadges siteAccess={user.siteAccess} />
                      </td>

                      {/* Action button */}
                      <td className="py-3 px-2 sm:px-4 text-right">
                        {overridesEnabled && <div className="mb-2 flex flex-col items-end gap-1">
                          <Button variant="outline" className="min-h-11" disabled={!activeSiteId || !canEditOwnRow(currentUserId, user.id, activeSiteId ?? "", activeSiteId, user.status, "overrides").allowed} onClick={(event) => { event.stopPropagation(); setOverrideUser(user); }}>{t("customAccess")}</Button>
                          {isCurrent && <span className="max-w-48 text-xs text-muted-foreground">{t("ownDisabled")}</span>}
                          {!isCurrent && user.status === "suspended" && <span className="max-w-48 text-xs text-muted-foreground">{t("suspendedDisabled")}</span>}
                          {!activeSiteId && <span className="max-w-48 text-xs text-muted-foreground">{t("chooseFacility")}</span>}
                        </div>}
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleOpenUserAccess(user);
                          }}
                          aria-label={`Manage access for ${fullName}`}
                          className="min-h-[44px] min-w-[44px] text-xs gap-1.5 font-medium cursor-pointer"
                        >
                          <Settings2 className="size-3.5" aria-hidden="true" />
                          <span className="hidden sm:inline">Manage access</span>
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Server-side Pagination with honest counts */}
          <Pagination
            page={page}
            pageSize={pageSize}
            total={total}
            onPageChange={handlePageChange}
            onPageSizeChange={handlePageSizeChange}
          />
        </div>
      )}

      {overridesEnabled && overrideUser && <UserOverridesDialog open onOpenChange={(open) => { if (!open) setOverrideUser(null); }} user={overrideUser} siteId={activeSiteId ?? ""} onCount={onOverrideCount} />}

      {/* Modal for managing site access */}
      <UserAccessDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        user={selectedUser}
        currentUserId={currentUserId}
        activeSiteId={activeSiteId}
        sites={allSites}
        roles={allRoles}
        onSuccess={() => refetch()}
      />
    </div>
  );
}

export default PeopleAccessTab;

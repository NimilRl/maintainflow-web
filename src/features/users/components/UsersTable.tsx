/**
 * @file UsersTable.tsx
 * @description Composed Users table reusing the generic DataTable component per design.md.
 * Displays Avatar + Name, Email, RoleBadge, Status pill, Facility/Site, and Last Active date.
 * Strictly typed, zero 'any'.
 */
"use client";

import React, { useMemo } from "react";
import { format } from "date-fns";
import { DataTable, ColumnDef } from "@/components/shared/DataTable";
import { UserAvatar } from "./UserAvatar";
import { RoleBadge } from "./RoleBadge";
import { useAuthStore } from "@/stores/authStore";
import type { User } from "../types";

export interface UsersTableProps {
  users: User[];
  isLoading?: boolean;
  onRowClick?: (user: User) => void;
  emptyState?: React.ReactNode;
  className?: string;
}

function formatDate(dateStr?: string | null) {
  if (!dateStr) {
    return <span className="text-muted-foreground text-xs font-mono">Never</span>;
  }
  try {
    return (
      <span className="font-mono tabular-nums text-xs text-muted-foreground">
        {format(new Date(dateStr), "MMM d, yyyy")}
      </span>
    );
  } catch {
    return <span className="text-muted-foreground text-xs font-mono">Never</span>;
  }
}

function StatusPill({ status }: { status: string }) {
  const normalized = (status || "").toLowerCase().trim();

  if (normalized === "active") {
    return (
      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium border bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800 select-none">
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
        <span>Active</span>
      </span>
    );
  }

  if (normalized === "invited") {
    return (
      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium border bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800 select-none">
        <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0" />
        <span>Invited</span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium border bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800 select-none">
      <span className="w-1.5 h-1.5 rounded-full bg-rose-500 shrink-0" />
      <span>{status || "Unknown"}</span>
    </span>
  );
}

export function UsersTable({
  users,
  isLoading = false,
  onRowClick,
  emptyState,
  className = "",
}: UsersTableProps) {
  const currentUserId = useAuthStore((state) => state.userId);

  const columns = useMemo<ColumnDef<User>[]>(
    () => [
      {
        id: "name",
        header: "Teammate",
        sortable: true,
        cell: (row) => {
          const isCurrentUser = row.id === currentUserId;
          const fullName = `${row.firstName || ""} ${row.lastName || ""}`.trim() || row.email;

          return (
            <div className="flex items-center gap-2.5 min-w-[200px]">
              <UserAvatar
                firstName={row.firstName}
                lastName={row.lastName}
                email={row.email}
                avatarUrl={row.avatarUrl}
                size="md"
              />
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="font-medium text-foreground text-xs truncate">
                  {fullName}
                </span>
                {isCurrentUser && (
                  <span className="px-1.5 py-0.2 rounded text-[10px] font-medium bg-muted text-muted-foreground border border-border/80 shrink-0">
                    You
                  </span>
                )}
              </div>
            </div>
          );
        },
      },
      {
        id: "email",
        header: "Email",
        cell: (row) => (
          <a
            href={`mailto:${row.email}`}
            onClick={(e) => e.stopPropagation()}
            className="text-xs text-muted-foreground hover:text-foreground hover:underline transition-colors"
          >
            {row.email}
          </a>
        ),
      },
      {
        id: "role",
        header: "Role",
        cell: (row) => {
          const roleName = row.siteAccess?.[0]?.role?.name;
          const roleId = row.siteAccess?.[0]?.roleId;
          return <RoleBadge roleName={roleName} roleId={roleId} />;
        },
      },
      {
        id: "status",
        header: "Status",
        cell: (row) => <StatusPill status={row.status} />,
      },
      {
        id: "facility",
        header: "Facility / Site",
        cell: (row) => {
          const siteName = row.siteAccess?.[0]?.site?.name || "All Facilities";
          return <span className="text-xs text-muted-foreground">{siteName}</span>;
        },
      },
      {
        id: "lastLogin",
        header: "Last Active",
        cell: (row) => formatDate(row.lastLoginAt),
      },
    ],
    [currentUserId]
  );

  return (
    <DataTable
      columns={columns}
      data={users}
      isLoading={isLoading}
      onRowClick={onRowClick}
      emptyState={emptyState}
      className={className}
      skeletonRows={4}
    />
  );
}

export default UsersTable;

/**
 * @file UsersTable.tsx
 * @description Composed Users table reusing the generic DataTable component per design.md.
 * Displays Avatar + Name, Email, RoleBadge, Status pill, Facility/Site, and Last Active date.
 * Strictly typed, zero 'any'.
 */
"use client";

import React, { useMemo } from "react";
import { useRouter } from "next/navigation";
import { format } from "date-fns";
import { Trash2, MessageSquare } from "lucide-react";
import { DataTable, ColumnDef } from "@/components/shared/DataTable";
import { Button } from "@/components/ui/button";
import { UserAvatar } from "./UserAvatar";
import { RoleBadge } from "./RoleBadge";
import { useAuthStore } from "@/stores/authStore";
import { useCan } from "@/features/auth/hooks/useCan";
import type { User } from "../types";

export interface UsersTableProps {
  users: User[];
  isLoading?: boolean;
  onRowClick?: (user: User) => void;
  onMessage?: (user: User) => void;
  onDelete?: (user: User) => void;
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
      <span className="inline-flex items-center gap-1 text-xs font-medium text-success select-none">
        <span
          className="shrink-0 rounded-full"
          style={{ width: 7, height: 7, backgroundColor: "var(--success)" }}
          aria-hidden="true"
        />
        <span>Active</span>
      </span>
    );
  }

  if (normalized === "invited") {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-warning select-none">
        <span
          className="shrink-0 rounded-full"
          style={{ width: 7, height: 7, backgroundColor: "var(--warning)" }}
          aria-hidden="true"
        />
        <span>Invited</span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1 text-xs font-medium text-danger select-none">
      <span
        className="shrink-0 rounded-full"
        style={{ width: 7, height: 7, backgroundColor: "var(--danger)" }}
        aria-hidden="true"
      />
      <span>{status || "Unknown"}</span>
    </span>
  );
}

export function UsersTable({
  users,
  isLoading = false,
  onRowClick,
  onMessage,
  onDelete,
  emptyState,
  className = "",
}: UsersTableProps) {
  const currentUserId = useAuthStore((state) => state.userId);
  const currentUser = useAuthStore((state) => state.user);
  const router = useRouter();

  // A KNOWN permission list without messages.read or messages.send removes the entry point; unknown keeps it.
  const canReadMessages = useCan("messages.read");
  const canSendMessages = useCan("messages.send");
  const messagesDenied = canReadMessages === false || canSendMessages === false;

  const canMessage = useMemo(() => {
    if (!currentUser || messagesDenied) return false;
    return currentUser.accountType !== "Viewer";
  }, [currentUser, messagesDenied]);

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
        header: "Facility / site",
        cell: (row) => {
          const siteName = row.siteAccess?.[0]?.site?.name || "All facilities";
          return <span className="text-xs text-muted-foreground">{siteName}</span>;
        },
      },
      {
        id: "lastLogin",
        header: "Last active",
        cell: (row) => formatDate(row.lastLoginAt),
      },
      {
        id: "actions",
        header: "",
        width: "90px",
        cell: (row) => {
          const isCurrentUser = row.id === currentUserId;
          const isActive = (row.status || "").toLowerCase() === "active";
          if (isCurrentUser) return null;
          return (
            <div className="flex items-center justify-end gap-1">
              {isActive && canMessage && (
                <Button
                  variant="ghost"
                  size="xs"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (onMessage) {
                      onMessage(row);
                    } else {
                      router.push(`/messages?recipientUserId=${row.id}`);
                    }
                  }}
                  className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer"
                  aria-label={`Message ${row.firstName || row.email}`}
                  data-testid={`message-user-${row.id}`}
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span className="sr-only">Message</span>
                </Button>
              )}
              {onDelete && (
                <Button
                  variant="ghost"
                  size="xs"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDelete(row);
                  }}
                  className="h-7 px-2 text-xs text-destructive/80 hover:text-destructive hover:bg-destructive/10 cursor-pointer"
                  aria-label={`Remove user ${row.firstName || row.email}`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span className="sr-only">Delete</span>
                </Button>
              )}
            </div>
          );
        },
      },
    ],
    [currentUserId, canMessage, onDelete, onMessage, router]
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

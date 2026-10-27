/**
 * @file WorkOrdersTable.tsx
 * @description Composed Work Orders table powered by reusable DataTable<WorkOrderSummary>.
 * Implements column configurations matching MAINTAINX_FLOW §8.1 with live backend types,
 * accessible status/priority badges, and overdue date highlighting.
 */
"use client";

import React, { useMemo } from "react";
import { format, isPast, isToday } from "date-fns";
import { Trash2, Pencil } from "lucide-react";
import { DataTable, ColumnDef } from "@/components/shared/DataTable";
import { Button } from "@/components/ui/button";
import { WorkOrderStatusBadge } from "./WorkOrderStatusBadge";
import { PriorityBadge } from "./PriorityBadge";
import type { WorkOrderSummary, WorkOrderStatus } from "../types";
import { cn } from "@/lib/utils";

export interface WorkOrdersTableProps {
  workOrders: WorkOrderSummary[];
  isLoading?: boolean;
  onRowClick?: (workOrder: WorkOrderSummary) => void;
  onEdit?: (workOrder: WorkOrderSummary) => void;
  onDelete?: (workOrder: WorkOrderSummary) => void;
  sortColumn?: string;
  sortDirection?: "asc" | "desc";
  onSort?: (columnId: string) => void;
  pagination?: React.ReactNode;
  emptyState?: React.ReactNode;
  className?: string;
}

function formatDueDate(dueDateStr: string | null, status: WorkOrderStatus) {
  if (!dueDateStr) return <span className="text-muted-foreground">—</span>;
  try {
    const date = new Date(dueDateStr);
    const isOverdue =
      isPast(date) &&
      !isToday(date) &&
      status !== "complete" &&
      status !== "cancelled";

    return (
      <span
        className={cn(
          "font-mono tabular-nums text-xs",
          isOverdue && "text-danger font-medium"
        )}
      >
        {format(date, "MMM d, yyyy")}
      </span>
    );
  } catch {
    return <span className="text-muted-foreground">—</span>;
  }
}

function formatDate(dateStr: string | null) {
  if (!dateStr) return <span className="text-muted-foreground">—</span>;
  try {
    return (
      <span className="font-mono tabular-nums text-xs text-muted-foreground">
        {format(new Date(dateStr), "MMM d, yyyy")}
      </span>
    );
  } catch {
    return <span className="text-muted-foreground">—</span>;
  }
}

function formatAssignees(assignees?: WorkOrderSummary["assignees"]) {
  if (!assignees || !Array.isArray(assignees) || assignees.length === 0) {
    return <span className="text-muted-foreground">Unassigned</span>;
  }
  const names = assignees
    .map((a) => {
      if (a.user) {
        return `${a.user.firstName} ${a.user.lastName}`.trim();
      }
      return null;
    })
    .filter(Boolean);

  if (names.length === 0) {
    return <span className="text-muted-foreground">Unassigned</span>;
  }

  return (
    <span className="truncate max-w-[150px] inline-block font-normal">
      {names.join(", ")}
    </span>
  );
}

function formatAssets(assets?: WorkOrderSummary["assets"]) {
  if (!assets || !Array.isArray(assets) || assets.length === 0) {
    return <span className="text-muted-foreground">—</span>;
  }
  const names = assets.map((a) => a.asset?.name).filter(Boolean);
  if (names.length === 0) {
    return <span className="text-muted-foreground">—</span>;
  }
  return (
    <span className="truncate max-w-[130px] inline-block font-normal">
      {names.join(", ")}
    </span>
  );
}

export function WorkOrdersTable({
  workOrders,
  isLoading = false,
  onRowClick,
  onEdit,
  onDelete,
  sortColumn,
  sortDirection,
  onSort,
  pagination,
  emptyState,
  className = "",
}: WorkOrdersTableProps) {
  const columns = useMemo<ColumnDef<WorkOrderSummary>[]>(
    () => [
      {
        id: "woNumber",
        header: "WO #",
        width: "90px",
        sortable: true,
        cell: (row) => (
          <span className="font-mono text-xs font-semibold tabular-nums text-foreground">
            {row.woNumber || "—"}
          </span>
        ),
      },
      {
        id: "title",
        header: "Title",
        sortable: true,
        cell: (row) => (
          <div className="flex flex-col min-w-[180px] max-w-sm">
            <span className="font-medium text-foreground truncate">
              {row.title}
            </span>
            {row.category?.name && (
              <span className="text-[10px] text-muted-foreground truncate">
                {row.category.name}
              </span>
            )}
          </div>
        ),
      },
      {
        id: "status",
        header: "Status",
        width: "120px",
        sortable: true,
        cell: (row) => <WorkOrderStatusBadge status={row.status} variant="compact" />,
      },
      {
        id: "priority",
        header: "Priority",
        width: "100px",
        sortable: true,
        cell: (row) => <PriorityBadge priority={row.priority} variant="compact" />,
      },
      {
        id: "workType",
        header: "Type",
        width: "110px",
        sortable: true,
        cell: (row) => (
          <span className="capitalize text-muted-foreground">
            {row.workType.replace("_", " ")}
          </span>
        ),
      },
      {
        id: "assignees",
        header: "Assigned to",
        cell: (row) => formatAssignees(row.assignees),
      },
      {
        id: "assets",
        header: "Asset",
        cell: (row) => formatAssets(row.assets),
      },
      {
        id: "location",
        header: "Location",
        cell: (row) => (
          <span className="truncate max-w-[120px] inline-block text-muted-foreground">
            {row.location?.name || "—"}
          </span>
        ),
      },
      {
        id: "dueDate",
        header: "Due date",
        width: "110px",
        sortable: true,
        cell: (row) => formatDueDate(row.dueDate, row.status),
      },
      {
        id: "createdAt",
        header: "Created",
        width: "100px",
        sortable: true,
        cell: (row) => formatDate(row.createdAt),
      },
      {
        id: "actions",
        header: "",
        width: "80px",
        cell: (row) =>
          onEdit || onDelete ? (
            <div className="flex items-center justify-end gap-1">
              {onEdit && (
                <Button
                  variant="ghost"
                  size="xs"
                  onClick={(e) => {
                    e.stopPropagation();
                    onEdit(row);
                  }}
                  className="h-7 w-7 p-0 text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer"
                  aria-label={`Edit ${row.title}`}
                  title="Edit work order"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  <span className="sr-only">Edit</span>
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
                  className="h-7 w-7 p-0 text-destructive/80 hover:text-destructive hover:bg-destructive/10 cursor-pointer"
                  aria-label={`Delete ${row.title}`}
                  title="Delete work order"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span className="sr-only">Delete</span>
                </Button>
              )}
            </div>
          ) : null,
      },
    ],
    [onEdit, onDelete]
  );

  return (
    <DataTable
      columns={columns}
      data={workOrders}
      isLoading={isLoading}
      onRowClick={onRowClick}
      sortColumn={sortColumn}
      sortDirection={sortDirection}
      onSort={onSort}
      pagination={pagination}
      emptyState={emptyState}
      className={className}
      skeletonRows={6}
    />
  );
}

export default WorkOrdersTable;

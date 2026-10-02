/**
 * @file RequestsTable.tsx
 * @description Composed table for Work Requests using reusable DataTable<WorkRequest>.
 * Displays Title, Status, Priority, Location, Asset, Requested By, Created date,
 * and permission-gated row actions (Approve / Decline) for pending requests.
 * Per rules.md §2: strictly typed, zero 'any'.
 */
"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { format } from "date-fns";
import { Check, X, ArrowUpRight, Loader2 } from "lucide-react";
import { DataTable, ColumnDef } from "@/components/shared/DataTable";
import { Button } from "@/components/ui/button";
import { RequestStatusBadge } from "./RequestStatusBadge";
import { PriorityBadge } from "@/features/work-orders/components/PriorityBadge";
import type { WorkRequest } from "../types";

export interface RequestsTableProps {
  requests: WorkRequest[];
  isLoading?: boolean;
  onApprove?: (request: WorkRequest) => void;
  onDecline?: (request: WorkRequest) => void;
  isProcessingId?: string | null;
  canManage?: boolean;
  pagination?: React.ReactNode;
  emptyState?: React.ReactNode;
  className?: string;
}

function formatDate(dateStr?: string | null) {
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

function formatRequester(request: WorkRequest) {
  if (request.requestedBy) {
    const fullName = `${request.requestedBy.firstName} ${request.requestedBy.lastName}`.trim();
    return (
      <div className="flex flex-col min-w-0">
        <span className="truncate text-xs font-medium text-foreground">
          {fullName || request.requestedBy.email || "Requester"}
        </span>
        {request.requestedBy.email && fullName && (
          <span className="text-[10px] text-muted-foreground truncate">
            {request.requestedBy.email}
          </span>
        )}
      </div>
    );
  }
  return <span className="text-muted-foreground text-xs">—</span>;
}

export function RequestsTable({
  requests,
  isLoading = false,
  onApprove,
  onDecline,
  isProcessingId = null,
  canManage = true,
  pagination,
  emptyState,
  className = "",
}: RequestsTableProps) {
  const columns = useMemo<ColumnDef<WorkRequest>[]>(
    () => [
      {
        id: "title",
        header: "Request Title",
        sortable: true,
        cell: (row) => (
          <div className="flex flex-col min-w-[200px] max-w-md py-0.5">
            <span className="font-medium text-foreground text-xs truncate">
              {row.title}
            </span>
            {row.description && (
              <span className="text-[11px] text-muted-foreground line-clamp-1">
                {row.description}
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
        cell: (row) => <RequestStatusBadge status={row.status} variant="compact" />,
      },
      {
        id: "priority",
        header: "Priority",
        width: "100px",
        sortable: true,
        cell: (row) => <PriorityBadge priority={row.priority || "none"} variant="compact" />,
      },
      {
        id: "location",
        header: "Location",
        cell: (row) => (
          <span className="truncate max-w-[130px] inline-block text-xs text-muted-foreground">
            {row.location?.name || "—"}
          </span>
        ),
      },
      {
        id: "asset",
        header: "Asset",
        cell: (row) => (
          <span className="truncate max-w-[130px] inline-block text-xs text-muted-foreground">
            {row.asset?.name || "—"}
          </span>
        ),
      },
      {
        id: "requestedBy",
        header: "Requested By",
        cell: (row) => formatRequester(row),
      },
      {
        id: "createdAt",
        header: "Submitted",
        width: "110px",
        sortable: true,
        cell: (row) => formatDate(row.createdAt),
      },
      {
        id: "actions",
        header: "Actions",
        width: "160px",
        align: "right",
        cell: (row) => {
          const isProcessing = isProcessingId === row.id;

          if (row.status === "pending" && canManage) {
            return (
              <div className="flex items-center justify-end gap-1.5">
                <Button
                  type="button"
                  variant="default"
                  size="xs"
                  disabled={isProcessing}
                  onClick={(e) => {
                    e.stopPropagation();
                    onApprove?.(row);
                  }}
                  className="gap-1 h-6 px-2 text-[11px]"
                  title="Approve request and convert to Work Order"
                >
                  {isProcessing ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : (
                    <Check className="w-3 h-3" />
                  )}
                  <span>Approve</span>
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  size="xs"
                  disabled={isProcessing}
                  onClick={(e) => {
                    e.stopPropagation();
                    onDecline?.(row);
                  }}
                  className="h-6 px-1.5 text-[11px] text-destructive hover:bg-destructive/10 hover:text-destructive border-border/80"
                  title="Decline request"
                >
                  <X className="w-3 h-3" />
                </Button>
              </div>
            );
          }

          if (row.status === "approved") {
            const woId = row.workOrderId || row.workOrder?.id;
            const woNum = row.workOrder?.woNumber || "View WO";

            return woId ? (
              <Link
                href={`/work-orders/${woId}`}
                onClick={(e) => e.stopPropagation()}
                className="inline-flex items-center gap-1 font-mono text-[11px] text-primary hover:underline"
              >
                <span>{woNum}</span>
                <ArrowUpRight className="w-3 h-3" />
              </Link>
            ) : (
              <span className="text-[11px] text-success font-medium">
                Approved
              </span>
            );
          }

          if (row.status === "declined") {
            return (
              <span className="text-[11px] text-muted-foreground italic">
                Declined
              </span>
            );
          }

          return <span className="text-muted-foreground text-xs">—</span>;
        },
      },
    ],
    [canManage, isProcessingId, onApprove, onDecline]
  );

  return (
    <DataTable
      columns={columns}
      data={requests}
      isLoading={isLoading}
      pagination={pagination}
      emptyState={emptyState}
      className={className}
      skeletonRows={6}
    />
  );
}

export default RequestsTable;

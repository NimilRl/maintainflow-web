/**
 * @file AssetsTable.tsx
 * @description Composed table for equipment assets reusing DataTable<Asset> from Session 5.
 * Displays Asset Name + Tag, Status badge (read-only), Criticality, Category, Location,
 * Created Date, and Edit row action.
 */
"use client";

import React, { useMemo } from "react";
import { format } from "date-fns";
import { Boxes, Edit2, CornerDownRight, Trash2 } from "lucide-react";
import { DataTable, ColumnDef } from "@/components/shared/DataTable";
import { Button } from "@/components/ui/button";
import { AssetStatusBadge } from "./AssetStatusBadge";
import { CriticalityBadge } from "./CriticalityBadge";
import type { Asset } from "../types";

export interface AssetsTableProps {
  assets: Asset[];
  isLoading?: boolean;
  onEdit: (asset: Asset) => void;
  onDelete?: (asset: Asset) => void;
  onRowClick?: (asset: Asset) => void;
  emptyState?: React.ReactNode;
  pagination?: React.ReactNode;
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

export function AssetsTable({
  assets,
  isLoading = false,
  onEdit,
  onDelete,
  onRowClick,
  emptyState,
  pagination,
  className = "",
}: AssetsTableProps) {
  const columns = useMemo<ColumnDef<Asset>[]>(
    () => [
      {
        id: "name",
        header: "Asset",
        sortable: true,
        cell: (row) => {
          const isSubAsset = Boolean(row.parentAssetId);
          return (
            <div className="flex items-center gap-2.5 min-w-[200px]">
              {isSubAsset ? (
                <CornerDownRight className="w-3.5 h-3.5 text-muted-foreground/60 shrink-0 ml-1.5" />
              ) : (
                <Boxes className="w-3.5 h-3.5 text-primary shrink-0" />
              )}
              <div className="flex flex-col">
                <span className="font-medium text-foreground">{row.name}</span>
                <span className="font-mono tabular-nums text-[10px] text-muted-foreground uppercase tracking-wider">
                  {row.assetTag}
                </span>
              </div>
            </div>
          );
        },
      },
      {
        id: "status",
        header: "Status",
        width: "120px",
        sortable: true,
        cell: (row) => <AssetStatusBadge status={row.status} variant="compact" />,
      },
      {
        id: "criticality",
        header: "Criticality",
        width: "110px",
        sortable: true,
        cell: (row) => <CriticalityBadge criticality={row.criticality} variant="compact" />,
      },
      {
        id: "category",
        header: "Category",
        cell: (row) => (
          <span className="text-muted-foreground text-xs truncate max-w-[130px] inline-block">
            {row.category || "—"}
          </span>
        ),
      },
      {
        id: "location",
        header: "Location",
        cell: (row) => (
          <span className="text-muted-foreground text-xs truncate max-w-[130px] inline-block">
            {row.location?.name || "—"}
          </span>
        ),
      },
      {
        id: "createdAt",
        header: "Created",
        width: "110px",
        sortable: true,
        cell: (row) => formatDate(row.createdAt),
      },
      {
        id: "actions",
        header: "",
        width: "90px",
        align: "right",
        cell: (row) => (
          <div className="flex items-center justify-end gap-1">
            <Button
              variant="ghost"
              size="xs"
              onClick={(e) => {
                e.stopPropagation();
                onEdit(row);
              }}
              className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground cursor-pointer"
              aria-label={`Edit ${row.name}`}
            >
              <Edit2 className="w-3.5 h-3.5" />
              <span className="sr-only sm:not-sr-only sm:ml-1">Edit</span>
            </Button>
            {onDelete && (
              <Button
                variant="ghost"
                size="xs"
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete(row);
                }}
                className="h-7 px-2 text-xs text-destructive/80 hover:text-destructive hover:bg-destructive/10 cursor-pointer"
                aria-label={`Delete ${row.name}`}
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span className="sr-only sm:not-sr-only sm:ml-1">Delete</span>
              </Button>
            )}
          </div>
        ),
      },
    ],
    [onEdit, onDelete]
  );

  return (
    <DataTable
      columns={columns}
      data={assets}
      isLoading={isLoading}
      onRowClick={onRowClick || onEdit}
      emptyState={emptyState}
      pagination={pagination}
      className={className}
      skeletonRows={6}
    />
  );
}

export default AssetsTable;

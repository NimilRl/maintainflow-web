/**
 * @file PartsTable.tsx
 * @description Composed parts inventory table reusing the generic DataTable component.
 * Displays part name, SKU (mono), stock quantity, min threshold, unit cost ($ mono),
 * storage location, category dot, low stock warning badge, and restock/edit actions.
 */
"use client";

import React, { useMemo } from "react";
import { format } from "date-fns";
import { Package, Edit2, PackagePlus } from "lucide-react";
import { DataTable, ColumnDef } from "@/components/shared/DataTable";
import { Button } from "@/components/ui/button";
import { CategoryColorDot } from "@/features/categories/components/CategoryColorDot";
import { LowStockBadge } from "./LowStockBadge";
import type { Part } from "../types";

export interface PartsTableProps {
  parts: Part[];
  isLoading?: boolean;
  onEdit: (part: Part) => void;
  onRestock?: (part: Part) => void;
  onRowClick?: (part: Part) => void;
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

export function PartsTable({
  parts,
  isLoading = false,
  onEdit,
  onRestock,
  onRowClick,
  emptyState,
  className = "",
}: PartsTableProps) {
  const columns = useMemo<ColumnDef<Part>[]>(
    () => [
      {
        id: "name",
        header: "Part name & number",
        sortable: true,
        cell: (row) => (
          <div className="flex items-center gap-2.5 min-w-[200px]">
            <div className="flex items-center justify-center w-7 h-7 rounded-md bg-muted text-muted-foreground shrink-0 border border-border/80">
              <Package className="w-3.5 h-3.5" />
            </div>
            <div className="flex flex-col">
              <span className="font-medium text-foreground text-xs leading-tight">
                {row.name}
              </span>
              {row.sku ? (
                <span className="font-mono text-[11px] text-muted-foreground tracking-tight uppercase">
                  {row.sku}
                </span>
              ) : (
                <span className="text-[11px] text-muted-foreground">—</span>
              )}
            </div>
          </div>
        ),
      },
      {
        id: "quantityOnHand",
        header: "In stock",
        sortable: true,
        cell: (row) => (
          <div className="flex items-center gap-2">
            <span className="font-mono tabular-nums text-xs font-semibold text-foreground">
              {Number(row.quantityOnHand).toLocaleString()}
              <span className="text-[11px] text-muted-foreground ml-1 font-normal">
                {row.unitOfMeasure || "pcs"}
              </span>
            </span>
            <LowStockBadge part={row} variant="compact" />
          </div>
        ),
      },
      {
        id: "minimumQuantity",
        header: "Min qty",
        sortable: true,
        cell: (row) => (
          <span className="font-mono tabular-nums text-xs text-muted-foreground">
            {Number(row.minimumQuantity).toLocaleString()} {row.unitOfMeasure || "pcs"}
          </span>
        ),
      },
      {
        id: "costPerUnit",
        header: "Unit cost",
        sortable: true,
        cell: (row) => (
          <span className="font-mono tabular-nums text-xs text-foreground font-medium">
            ${Number(row.costPerUnit || 0).toFixed(2)}
          </span>
        ),
      },
      {
        id: "category",
        header: "Category",
        cell: (row) =>
          row.category ? (
            <div className="flex items-center gap-1.5">
              <CategoryColorDot color={row.category.color} size="sm" />
              <span className="text-xs text-foreground">{row.category.name}</span>
            </div>
          ) : (
            <span className="text-muted-foreground text-xs">—</span>
          ),
      },
      {
        id: "location",
        header: "Storage location",
        cell: (row) =>
          Array.isArray(row.locations) && row.locations.length > 0 ? (
            <span className="text-xs text-muted-foreground max-w-[140px] truncate block">
              {row.locations.map((l) => l.name).join(", ")}
            </span>
          ) : (
            <span className="text-muted-foreground text-xs">—</span>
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
        width: "130px",
        align: "right",
        cell: (row) => (
          <div className="flex items-center justify-end gap-1">
            {onRestock && (
              <Button
                variant="outline"
                size="xs"
                onClick={(e) => {
                  e.stopPropagation();
                  onRestock(row);
                }}
                className="h-7 px-2 text-xs font-medium text-primary hover:text-primary-foreground hover:bg-primary border-primary/30 cursor-pointer"
                aria-label={`Restock ${row.name}`}
              >
                <PackagePlus className="w-3.5 h-3.5 mr-1" />
                <span>Restock</span>
              </Button>
            )}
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
          </div>
        ),
      },
    ],
    [onEdit, onRestock]
  );

  return (
    <DataTable
      columns={columns}
      data={parts}
      isLoading={isLoading}
      onRowClick={onRowClick || onEdit}
      emptyState={emptyState}
      className={className}
      skeletonRows={5}
    />
  );
}

export default PartsTable;

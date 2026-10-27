/**
 * @file CategoriesTable.tsx
 * @description Composed categories table reusing the generic DataTable component from Session 5.
 * Displays category name with color dot, description, creation date, and edit action.
 */
"use client";

import React, { useMemo } from "react";
import { format } from "date-fns";
import { Edit2, Trash2 } from "lucide-react";
import { DataTable, ColumnDef } from "@/components/shared/DataTable";
import { Button } from "@/components/ui/button";
import { CategoryColorDot } from "./CategoryColorDot";
import type { Category } from "../types";

export interface CategoriesTableProps {
  categories: Category[];
  isLoading?: boolean;
  onEdit: (category: Category) => void;
  onDelete?: (category: Category) => void;
  onRowClick?: (category: Category) => void;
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

export function CategoriesTable({
  categories,
  isLoading = false,
  onEdit,
  onDelete,
  onRowClick,
  emptyState,
  className = "",
}: CategoriesTableProps) {
  const columns = useMemo<ColumnDef<Category>[]>(
    () => [
      {
        id: "name",
        header: "Name",
        sortable: true,
        cell: (row) => (
          <div className="flex items-center gap-2.5 min-w-[180px]">
            <CategoryColorDot color={row.color} size="md" />
            <span className="font-medium text-foreground">{row.name}</span>
          </div>
        ),
      },
      {
        id: "description",
        header: "Description",
        cell: (row) => (
          <span className="text-muted-foreground max-w-md truncate inline-block">
            {row.description && row.description.trim().length > 0
              ? row.description
              : "—"}
          </span>
        ),
      },
      {
        id: "createdAt",
        header: "Created",
        width: "120px",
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
      data={categories}
      isLoading={isLoading}
      onRowClick={onRowClick || onEdit}
      emptyState={emptyState}
      className={className}
      skeletonRows={5}
    />
  );
}

export default CategoriesTable;

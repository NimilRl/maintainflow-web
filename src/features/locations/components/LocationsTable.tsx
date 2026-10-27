/**
 * @file LocationsTable.tsx
 * @description Composed table for physical facilities reusing DataTable<Location> from Session 5.
 * Displays Location Name, Parent Location, Address, Created Date, and Edit action.
 */
"use client";

import React, { useMemo } from "react";
import { format } from "date-fns";
import { MapPin, Edit2, CornerDownRight, Trash2 } from "lucide-react";
import { DataTable, ColumnDef } from "@/components/shared/DataTable";
import { Button } from "@/components/ui/button";
import type { Location } from "../types";

export interface LocationsTableProps {
  locations: Location[];
  isLoading?: boolean;
  onEdit: (location: Location) => void;
  onDelete?: (location: Location) => void;
  onRowClick?: (location: Location) => void;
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

export function LocationsTable({
  locations,
  isLoading = false,
  onEdit,
  onDelete,
  onRowClick,
  emptyState,
  className = "",
}: LocationsTableProps) {
  const columns = useMemo<ColumnDef<Location>[]>(
    () => [
      {
        id: "name",
        header: "Location",
        sortable: true,
        cell: (row) => {
          const isSubLocation = Boolean(row.parentLocationId || row.parent);
          return (
            <div className="flex items-center gap-2 min-w-[180px]">
              {isSubLocation ? (
                <CornerDownRight className="w-3.5 h-3.5 text-muted-foreground/60 shrink-0 ml-1.5" />
              ) : (
                <MapPin className="w-3.5 h-3.5 text-primary shrink-0" />
              )}
              <div className="flex flex-col">
                <span className="font-medium text-foreground">{row.name}</span>
                {row.description && (
                  <span className="text-[11px] text-muted-foreground truncate max-w-xs">
                    {row.description}
                  </span>
                )}
              </div>
            </div>
          );
        },
      },
      {
        id: "parent",
        header: "Parent location",
        sortable: true,
        cell: (row) => (
          <span className="text-muted-foreground text-xs">
            {row.parent?.name || "—"}
          </span>
        ),
      },
      {
        id: "address",
        header: "Address / floor",
        cell: (row) => (
          <span className="text-muted-foreground max-w-sm truncate inline-block">
            {row.address && row.address.trim().length > 0 ? row.address : "—"}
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
      data={locations}
      isLoading={isLoading}
      onRowClick={onRowClick || onEdit}
      emptyState={emptyState}
      className={className}
      skeletonRows={5}
    />
  );
}

export default LocationsTable;

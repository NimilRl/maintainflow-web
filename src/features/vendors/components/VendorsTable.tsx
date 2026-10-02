/**
 * @file VendorsTable.tsx
 * @description Composed vendors table reusing the generic DataTable component.
 * Displays vendor name, contact person, email, phone (mono tabular-nums), created date, and edit action.
 */
"use client";

import React, { useMemo } from "react";
import { format } from "date-fns";
import { Building2, Edit2 } from "lucide-react";
import { DataTable, ColumnDef } from "@/components/shared/DataTable";
import { Button } from "@/components/ui/button";
import type { Vendor } from "../types";

export interface VendorsTableProps {
  vendors: Vendor[];
  isLoading?: boolean;
  onEdit: (vendor: Vendor) => void;
  onRowClick?: (vendor: Vendor) => void;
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

function formatPhone(phone?: string | null) {
  if (!phone) return <span className="text-muted-foreground">—</span>;
  const digits = phone.replace(/\D/g, "");
  if (digits.length === 10) {
    return (
      <span className="font-mono tabular-nums text-xs text-muted-foreground">
        {`(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`}
      </span>
    );
  }
  return (
    <span className="font-mono tabular-nums text-xs text-muted-foreground">
      {phone}
    </span>
  );
}

export function VendorsTable({
  vendors,
  isLoading = false,
  onEdit,
  onRowClick,
  emptyState,
  className = "",
}: VendorsTableProps) {
  const columns = useMemo<ColumnDef<Vendor>[]>(
    () => [
      {
        id: "name",
        header: "Vendor name",
        sortable: true,
        cell: (row) => (
          <div className="flex items-center gap-2.5 min-w-[200px]">
            <div className="flex items-center justify-center w-7 h-7 rounded-md bg-muted text-muted-foreground shrink-0 border border-border/80">
              <Building2 className="w-3.5 h-3.5" />
            </div>
            <span className="font-medium text-foreground">{row.name}</span>
          </div>
        ),
      },
      {
        id: "contact",
        header: "Contact person",
        cell: (row) => (
          <span className="text-xs text-muted-foreground">
            {row.contact && row.contact.trim().length > 0 ? row.contact : "—"}
          </span>
        ),
      },
      {
        id: "email",
        header: "Email",
        cell: (row) => {
          if (!row.email || row.email.trim().length === 0) {
            return <span className="text-muted-foreground">—</span>;
          }
          return (
            <a
              href={`mailto:${row.email}`}
              onClick={(e) => e.stopPropagation()}
              className="text-xs text-muted-foreground hover:text-foreground hover:underline transition-colors"
            >
              {row.email}
            </a>
          );
        },
      },
      {
        id: "phone",
        header: "Phone",
        cell: (row) => formatPhone(row.phone),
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
        width: "70px",
        align: "right",
        cell: (row) => (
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
        ),
      },
    ],
    [onEdit]
  );

  return (
    <DataTable
      columns={columns}
      data={vendors}
      isLoading={isLoading}
      onRowClick={onRowClick || onEdit}
      emptyState={emptyState}
      className={className}
      skeletonRows={5}
    />
  );
}

export default VendorsTable;

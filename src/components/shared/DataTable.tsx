/**
 * @file DataTable.tsx
 * @description Generic, typed DataTable component composing on top of shadcn/ui Table primitives.
 * Supports configurable columns, server-side sorting indicators, skeleton loading, and empty states.
 * Built for "Calm Precision" per design.md: compact density (text-xs tabular-nums), hairline borders.
 */
"use client";

import React from "react";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export interface ColumnDef<T> {
  id: string;
  header: React.ReactNode;
  accessorKey?: keyof T;
  cell?: (row: T, index: number) => React.ReactNode;
  sortable?: boolean;
  align?: "left" | "center" | "right";
  width?: string;
  className?: string;
  headerClassName?: string;
}

export interface DataTableProps<T> {
  columns: ColumnDef<T>[];
  data: T[];
  isLoading?: boolean;
  onRowClick?: (row: T) => void;
  sortColumn?: string;
  sortDirection?: "asc" | "desc";
  onSort?: (columnId: string) => void;
  emptyState?: React.ReactNode;
  skeletonRows?: number;
  className?: string;
  pagination?: React.ReactNode;
}

export function DataTable<T extends { id?: string | number }>({
  columns,
  data,
  isLoading = false,
  onRowClick,
  sortColumn,
  sortDirection,
  onSort,
  emptyState,
  skeletonRows = 5,
  className = "",
  pagination,
}: DataTableProps<T>) {
  const scrollContainerRef = React.useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = React.useState(false);
  const [canScrollRight, setCanScrollRight] = React.useState(false);

  const checkScroll = React.useCallback(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const { scrollLeft, scrollWidth, clientWidth } = el;
    setCanScrollLeft(scrollLeft > 2);
    setCanScrollRight(scrollLeft + clientWidth < scrollWidth - 2);
  }, []);

  React.useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) return;

    checkScroll();

    el.addEventListener("scroll", checkScroll, { passive: true });
    const ro = new ResizeObserver(() => checkScroll());
    ro.observe(el);

    return () => {
      el.removeEventListener("scroll", checkScroll);
      ro.disconnect();
    };
  }, [checkScroll, data, isLoading]);

  const handleSort = (column: ColumnDef<T>) => {
    if (!column.sortable || !onSort) return;
    onSort(column.id);
  };

  return (
    <div
      className={cn(
        "relative w-full rounded-lg border border-border bg-card shadow-xs overflow-hidden",
        className
      )}
    >
      {/* Mobile Horizontal Scroll Cue */}
      {canScrollRight && (
        <div className="md:hidden flex items-center justify-between px-3 py-1.5 bg-muted/40 border-b border-border/60 text-[11px] text-muted-foreground select-none">
          <span className="flex items-center gap-1.5 font-medium">
            <span className="inline-block w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
            Scroll horizontally for more columns
          </span>
          <span className="text-muted-foreground/80">&rarr;</span>
        </div>
      )}

      {/* Relative container for shadow gradient indicators */}
      <div className="relative w-full">
        {/* Left Scroll Shadow Indicator */}
        <div
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute left-0 top-0 bottom-0 w-8 z-20 bg-gradient-to-r from-card via-card/60 to-transparent transition-opacity duration-200",
            canScrollLeft ? "opacity-100" : "opacity-0"
          )}
        />

        {/* Right Scroll Shadow Indicator */}
        <div
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute right-0 top-0 bottom-0 w-8 z-20 bg-gradient-to-l from-card via-card/60 to-transparent transition-opacity duration-200",
            canScrollRight ? "opacity-100" : "opacity-0"
          )}
        />

        {/* Scrollable Table Viewport */}
        <div
          ref={scrollContainerRef}
          className="w-full overflow-x-auto scroll-thin overscroll-x-contain touch-pan-x"
        >
          <Table containerClassName="overflow-visible min-w-full">
        <TableHeader className="bg-muted sticky top-0 z-10">
          <TableRow className="bg-muted hover:bg-muted border-b border-border">
            {columns.map((column) => {
              const isSorted = sortColumn === column.id;
              const alignClass =
                column.align === "right"
                  ? "text-right"
                  : column.align === "center"
                  ? "text-center"
                  : "text-left";

              return (
                <TableHead
                  key={column.id}
                  style={column.width ? { width: column.width } : undefined}
                  className={cn(
                    "text-xs font-semibold text-muted-foreground whitespace-nowrap px-3 py-2.5",
                    alignClass,
                    column.sortable && onSort && "cursor-pointer select-none hover:text-foreground",
                    column.headerClassName
                  )}
                  onClick={() => handleSort(column)}
                >
                  <div
                    className={cn(
                      "inline-flex items-center gap-1.5",
                      column.align === "right" && "justify-end",
                      column.align === "center" && "justify-center"
                    )}
                  >
                    <span>{column.header}</span>
                    {column.sortable && onSort && (
                      <span className="text-muted-foreground/60 transition-colors">
                        {isSorted ? (
                          sortDirection === "asc" ? (
                            <ArrowUp className="w-3 h-3 text-primary" />
                          ) : (
                            <ArrowDown className="w-3 h-3 text-primary" />
                          )
                        ) : (
                          <ArrowUpDown className="w-3 h-3 opacity-40 hover:opacity-100" />
                        )}
                      </span>
                    )}
                  </div>
                </TableHead>
              );
            })}
          </TableRow>
        </TableHeader>

        <TableBody>
          {isLoading ? (
            // Skeleton Loading Rows
            Array.from({ length: skeletonRows }).map((_, rowIndex) => (
              <TableRow key={`skeleton-row-${rowIndex}`} className="border-b border-border/50">
                {columns.map((col, colIndex) => (
                  <TableCell key={`skeleton-col-${colIndex}`} className="px-3 py-3">
                    <Skeleton className="h-4 w-full max-w-[120px] rounded" />
                  </TableCell>
                ))}
              </TableRow>
            ))
          ) : data.length === 0 ? (
            // Empty State Row
            <TableRow className="hover:bg-transparent">
              <TableCell colSpan={columns.length} className="h-48 text-center p-6">
                {emptyState || (
                  <div className="text-xs text-muted-foreground">No records to display.</div>
                )}
              </TableCell>
            </TableRow>
          ) : (
            // Actual Data Rows
            data.map((row, rowIndex) => {
              const rowKey = row.id !== undefined ? String(row.id) : `row-${rowIndex}`;

              return (
                <TableRow
                  key={rowKey}
                  onClick={() => onRowClick?.(row)}
                  className={cn(
                    "border-b border-border/60 transition-colors",
                    onRowClick && "cursor-pointer hover:bg-muted/40"
                  )}
                >
                  {columns.map((column) => {
                    const alignClass =
                      column.align === "right"
                        ? "text-right"
                        : column.align === "center"
                        ? "text-center"
                        : "text-left";

                    const value = column.accessorKey ? row[column.accessorKey] : undefined;

                    return (
                      <TableCell
                        key={`${rowKey}-${column.id}`}
                        className={cn(
                          "px-3 py-2.5 text-xs text-foreground align-middle whitespace-nowrap",
                          alignClass,
                          column.className
                        )}
                      >
                        {column.cell
                          ? column.cell(row, rowIndex)
                          : value !== undefined && value !== null
                          ? String(value)
                          : "—"}
                      </TableCell>
                    );
                  })}
                </TableRow>
              );
            })
          )}
        </TableBody>
      </Table>
        </div>
      </div>

      {/* Optional Attached Pagination */}
      {pagination}
    </div>
  );
}

export default DataTable;

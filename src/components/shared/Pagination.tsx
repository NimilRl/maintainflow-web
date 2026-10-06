/**
 * @file Pagination.tsx
 * @description Reusable pagination controls for server-side paged tables per docs/architecture/architecture.md §Shared.
 * Provides accessible page navigation and rows-per-page selector with tabular numerals.
 */
"use client";

import React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

export interface PaginationProps {
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
  onPageSizeChange?: (pageSize: number) => void;
  pageSizeOptions?: number[];
  className?: string;
}

export function Pagination({
  page,
  pageSize,
  total,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [10, 25, 50, 100],
  className = "",
}: PaginationProps) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const startItem = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const endItem = Math.min(page * pageSize, total);

  const canGoPrevious = page > 1;
  const canGoNext = page < totalPages;

  return (
    <div
      className={cn(
        "flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3 border-t border-border bg-card/50 text-xs text-muted-foreground",
        className
      )}
    >
      {/* Result counter */}
      <div className="tabular-nums font-mono text-[11px]">
        {total === 0 ? (
          <span>No results</span>
        ) : (
          <span>
            Showing <strong className="font-medium text-foreground">{startItem}</strong>–
            <strong className="font-medium text-foreground">{endItem}</strong> of{" "}
            <strong className="font-medium text-foreground">{total}</strong> results
          </span>
        )}
      </div>

      {/* Pagination Controls */}
      <div className="flex items-center gap-4">
        {/* Page Size Selector */}
        {onPageSizeChange && (
          <div className="flex items-center gap-1.5">
            <span className="text-muted-foreground">Rows per page:</span>
            <Select
              items={pageSizeOptions.map((opt) => ({
                label: String(opt),
                value: String(opt),
              }))}
              value={String(pageSize)}
              onValueChange={(val) => {
                if (val !== null) onPageSizeChange(Number(val));
              }}
            >
              <SelectTrigger
                size="sm"
                aria-label="Select rows per page"
                className="h-7 w-16 px-2 text-xs font-mono font-medium text-foreground bg-background border-border cursor-pointer justify-between"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent align="start" side="bottom" sideOffset={4} className="min-w-[64px]">
                <SelectGroup>
                  {pageSizeOptions.map((opt) => (
                    <SelectItem
                      key={opt}
                      value={String(opt)}
                      className="text-xs font-mono cursor-pointer"
                    >
                      {opt}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </div>
        )}

        {/* Page status & arrow buttons */}
        <div className="flex items-center gap-1.5">
          <span className="tabular-nums font-mono text-[11px] mr-1">
            Page <strong className="font-medium text-foreground">{page}</strong> of{" "}
            <strong className="font-medium text-foreground">{totalPages}</strong>
          </span>

          <Button
            variant="outline"
            size="icon-sm"
            onClick={() => onPageChange(page - 1)}
            disabled={!canGoPrevious}
            aria-label="Go to previous page"
            className="cursor-pointer disabled:cursor-not-allowed"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </Button>

          <Button
            variant="outline"
            size="icon-sm"
            onClick={() => onPageChange(page + 1)}
            disabled={!canGoNext}
            aria-label="Go to next page"
            className="cursor-pointer disabled:cursor-not-allowed"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </Button>
        </div>
      </div>
    </div>
  );
}

export default Pagination;

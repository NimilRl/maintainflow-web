/**
 * @file Toolbar.tsx
 * @description Standardized toolbar row 16px below the header.
 * Composes SearchInput, FilterPill dropdowns, clear/reset button, and optional actions.
 * Responsive: wraps cleanly under 768px.
 */
"use client";

import React from "react";
import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SearchInput } from "./SearchInput";
import { FilterPill, type FilterPillOption, type FilterConfig } from "./FilterPill";
import { cn } from "@/lib/utils";

export type ToolbarFilterConfig = FilterConfig;

export interface ToolbarProps {
  searchValue?: string;
  onSearchChange?: (value: string) => void;
  searchPlaceholder?: string;
  filters?: ToolbarFilterConfig[];
  hasActiveFilters?: boolean;
  onResetAll?: () => void;
  actions?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
}

export function Toolbar({
  searchValue,
  onSearchChange,
  searchPlaceholder = "Search...",
  filters = [],
  hasActiveFilters = false,
  onResetAll,
  actions,
  children,
  className,
}: ToolbarProps) {
  const showSearch = typeof searchValue === "string" && typeof onSearchChange === "function";

  return (
    <div
      role="toolbar"
      aria-label="Filter and search toolbar"
      className={cn(
        "flex flex-col md:flex-row items-stretch md:items-center justify-between gap-2.5",
        className
      )}
    >
      {/* Left side: Search input + Filter pills */}
      <div className="flex flex-1 flex-wrap items-center gap-2">
        {showSearch && (
          <SearchInput
            value={searchValue}
            onChange={onSearchChange}
            placeholder={searchPlaceholder}
          />
        )}

        {filters.map((filter) => (
          <FilterPill
            key={filter.id}
            id={filter.id}
            label={filter.label}
            value={filter.value}
            options={filter.options}
            onChange={filter.onChange}
          />
        ))}

        {hasActiveFilters && onResetAll && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onResetAll}
            className="h-9 px-3 rounded-full gap-1.5 text-xs text-muted-foreground hover:text-foreground hover:bg-muted/40 cursor-pointer transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reset</span>
          </Button>
        )}

        {children}
      </div>

      {/* Right side: Optional view switcher / secondary buttons */}
      {actions && (
        <div className="flex items-center gap-2 shrink-0 self-end md:self-center">
          {actions}
        </div>
      )}
    </div>
  );
}

export default Toolbar;

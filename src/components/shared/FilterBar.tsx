/**
 * @file FilterBar.tsx
 * @description Standardized filter bar composing Toolbar, SearchInput, and FilterPill.
 * Maintains full backward compatibility with existing feature components.
 */
"use client";

import React from "react";
import { Toolbar, type ToolbarFilterConfig } from "./Toolbar";
import type { FilterOption, FilterConfig } from "./FilterPill";

export interface FilterBarProps {
  searchValue: string;
  onSearchChange: (value: string) => void;
  searchPlaceholder?: string;
  filters?: FilterConfig[];
  onResetAll?: () => void;
  hasActiveFilters?: boolean;
  actions?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
}

export function FilterBar({
  searchValue,
  onSearchChange,
  searchPlaceholder = "Search...",
  filters = [],
  onResetAll,
  hasActiveFilters = false,
  actions,
  children,
  className,
}: FilterBarProps) {
  const toolbarFilters: ToolbarFilterConfig[] = filters.map((f) => ({
    id: f.id,
    label: f.label,
    value: f.value,
    options: f.options,
    onChange: f.onChange,
  }));

  return (
    <Toolbar
      searchValue={searchValue}
      onSearchChange={onSearchChange}
      searchPlaceholder={searchPlaceholder}
      filters={toolbarFilters}
      hasActiveFilters={hasActiveFilters}
      onResetAll={onResetAll}
      actions={actions}
      className={className}
    >
      {children}
    </Toolbar>
  );
}

export default FilterBar;

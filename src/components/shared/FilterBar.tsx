/**
 * @file FilterBar.tsx
 * @description Reusable filter bar featuring debounced/controlled search input and filter chips/selects.
 * Adheres to MAINTAINX_FLOW §6 & design.md Calm Precision aesthetic.
 */
"use client";

import React from "react";
import { Search, X, RotateCcw } from "lucide-react";
import { Input } from "@/components/ui/input";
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

export interface FilterOption {
  label: string;
  value: string;
}

export interface FilterConfig {
  id: string;
  label: string;
  value: string;
  options: FilterOption[];
  onChange: (value: string) => void;
}

export interface FilterBarProps {
  searchValue: string;
  onSearchChange: (value: string) => void;
  searchPlaceholder?: string;
  filters?: FilterConfig[];
  onResetAll?: () => void;
  hasActiveFilters?: boolean;
  actions?: React.ReactNode;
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
  className = "",
}: FilterBarProps) {
  return (
    <div
      className={cn(
        "flex flex-col md:flex-row items-stretch md:items-center justify-between gap-2.5",
        className
      )}
    >
      {/* Left side: Search bar & Filters */}
      <div className="flex flex-1 flex-wrap items-center gap-2">
        {/* Search input with icons */}
        <div className="relative min-w-[200px] max-w-sm flex-1">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground pointer-events-none" />
          <Input
            value={searchValue}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={searchPlaceholder}
            className="h-8 pl-8 pr-7 text-xs bg-card border-border placeholder:text-muted-foreground"
          />
          {searchValue && (
            <button
              type="button"
              onClick={() => onSearchChange("")}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Filter Selects / Chips */}
        {filters.map((filter) => {
          const isSelected = Boolean(filter.value && filter.value !== "all");
          const selectItems = filter.options.map((opt) => ({
            label: opt.value === "all" ? `${filter.label}: all` : `${filter.label}: ${opt.label}`,
            value: opt.value,
          }));

          return (
            <Select
              key={filter.id}
              items={selectItems}
              value={filter.value}
              onValueChange={(val) => {
                if (val !== null) filter.onChange(val);
              }}
            >
              <SelectTrigger
                aria-label={filter.label}
                className={cn(
                  "h-8 rounded-lg border px-2.5 text-xs font-medium transition-colors cursor-pointer gap-1.5",
                  isSelected
                    ? "border-primary/50 bg-primary/10 text-primary hover:bg-primary/15"
                    : "border-border bg-card text-muted-foreground hover:text-foreground hover:bg-muted/40"
                )}
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent align="start" side="bottom" sideOffset={4} className="min-w-[140px]">
                <SelectGroup>
                  {filter.options.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value} className="text-xs cursor-pointer">
                      {opt.value === "all" ? `${filter.label}: all` : opt.label}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          );
        })}

        {/* Reset All Filters button */}
        {hasActiveFilters && onResetAll && (
          <Button
            variant="ghost"
            size="xs"
            onClick={onResetAll}
            className="h-8 gap-1 text-xs text-muted-foreground hover:text-foreground cursor-pointer px-2"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Reset</span>
          </Button>
        )}
      </div>

      {/* Right side extra actions if any */}
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  );
}

export default FilterBar;

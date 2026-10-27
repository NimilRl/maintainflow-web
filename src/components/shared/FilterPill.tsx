/**
 * @file FilterPill.tsx
 * @description Standardized filter dropdown pill adhering to 36px height, rounded-full geometry,
 * and consistent chevron indicator across all pages.
 */
"use client";

import React from "react";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

export interface FilterPillOption {
  label: string;
  value: string;
}

export type FilterOption = FilterPillOption;

export interface FilterConfig {
  id: string;
  label: string;
  value: string;
  options: FilterOption[];
  onChange: (value: string) => void;
}

export interface FilterPillProps {
  id?: string;
  label: string;
  value: string;
  options: FilterPillOption[];
  onChange: (value: string) => void;
  ariaLabel?: string;
  className?: string;
}

export function FilterPill({
  id,
  label,
  value,
  options,
  onChange,
  ariaLabel,
  className,
}: FilterPillProps) {
  const isSelected = Boolean(value && value !== "all");

  const selectItems = React.useMemo(() => {
    return options.map((opt) => ({
      label: opt.value === "all" ? `${label}: all` : `${label}: ${opt.label}`,
      value: opt.value,
    }));
  }, [label, options]);

  return (
    <Select
      items={selectItems}
      value={value}
      onValueChange={(val) => {
        if (val !== null) onChange(val);
      }}
    >
      <SelectTrigger
        id={id}
        aria-label={ariaLabel || label}
        className={cn(
          "h-9 rounded-full border px-3 text-xs font-medium transition-colors cursor-pointer gap-1.5 shadow-none",
          isSelected
            ? "border-primary/50 bg-primary/10 text-primary font-semibold hover:bg-primary/15"
            : "border-border bg-card text-muted-foreground hover:text-foreground hover:bg-muted/40",
          className
        )}
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent align="start" side="bottom" sideOffset={4} className="min-w-[140px] rounded-xl">
        <SelectGroup>
          {options.map((opt) => (
            <SelectItem key={opt.value} value={opt.value} className="text-xs cursor-pointer">
              {opt.value === "all" ? `${label}: all` : opt.label}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}

export default FilterPill;

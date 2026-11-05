/**
 * @file EntityCombobox.tsx
 * @description Reusable searchable combobox for entity pickers (Category, Location, Parent Asset, Assignee).
 * Built with shadcn Popover + Command primitives per design.md ★Form controls & differentiation priority #4.
 * Enables fast live typing to filter, full keyboard navigation, and an accessible "None / Unassigned" clear option.
 */
"use client";

import React, { useState } from "react";
import { Check, ChevronsUpDown, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { cn } from "@/lib/utils";

export interface EntityOption {
  id: string;
  name: string;
  subtitle?: string;
  icon?: React.ComponentType<{ className?: string }>;
  badge?: string;
}

export interface EntityComboboxProps {
  id?: string;
  name?: string;
  label?: string;
  required?: boolean;
  error?: string;
  description?: string;
  placeholder?: string;
  searchPlaceholder?: string;
  emptyText?: string;
  value?: string | null;
  onChange?: (value: string | null) => void;
  options: EntityOption[];
  clearable?: boolean;
  clearLabel?: string;
  disabled?: boolean;
  className?: string;
  triggerClassName?: string;
  onAddNew?: () => void;
  addNewLabel?: string;
}

export function EntityCombobox({
  id,
  name,
  label,
  required = false,
  error,
  description,
  placeholder = "Select an item...",
  searchPlaceholder = "Search items...",
  emptyText = "No items found.",
  value,
  onChange,
  options,
  clearable = true,
  clearLabel = "None (unassigned)",
  disabled = false,
  className = "",
  triggerClassName = "",
  onAddNew,
  addNewLabel,
}: EntityComboboxProps) {
  const [open, setOpen] = useState(false);
  const generatedId = React.useId();
  const inputId = id || name || generatedId;
  const errorId = `${inputId}-error`;
  const descId = `${inputId}-desc`;

  // Find currently selected option
  const selectedOption = options.find((opt) => opt.id === value);

  return (
    <div className={cn("space-y-1.5 text-left", className)}>
      {label && (
        <label
          htmlFor={inputId}
          className="text-xs font-medium text-foreground select-none flex items-center gap-1"
        >
          <span>{label}</span>
          {required && <span className="text-destructive">*</span>}
        </label>
      )}

      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger
          id={inputId}
          role="combobox"
          aria-expanded={open}
          aria-invalid={!!error}
          aria-describedby={error ? errorId : description ? descId : undefined}
          disabled={disabled}
          className={cn(
            "flex w-full h-8 items-center justify-between rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs text-foreground transition-colors outline-none select-none hover:bg-muted/40 focus-visible:border-ring focus-visible:ring-1 focus-visible:ring-ring cursor-pointer disabled:cursor-not-allowed disabled:opacity-50",
            error && "border-destructive ring-1 ring-destructive/30",
            !selectedOption && "text-muted-foreground",
            triggerClassName
          )}
        >
          <span className="truncate flex items-center gap-2">
            {selectedOption ? (
              <>
                {selectedOption.icon && (
                  <selectedOption.icon className="w-3.5 h-3.5 shrink-0 text-muted-foreground" />
                )}
                <span className="text-foreground font-medium">{selectedOption.name}</span>
                {selectedOption.subtitle && (
                  <span className="text-[10px] text-muted-foreground truncate">
                    ({selectedOption.subtitle})
                  </span>
                )}
              </>
            ) : (
              placeholder
            )}
          </span>
          <ChevronsUpDown className="w-3.5 h-3.5 shrink-0 opacity-50 ml-1" />
        </PopoverTrigger>

        <PopoverContent
          align="start"
          side="bottom"
          sideOffset={4}
          className="w-(--anchor-width) min-w-[240px] p-0 shadow-dropdown border border-border bg-popover"
        >
          <Command>
            <CommandInput
              placeholder={searchPlaceholder}
              className="h-8 text-xs"
            />
            <CommandList className="max-h-60 overflow-y-auto p-1">
              <CommandEmpty className="py-5 px-3 text-center text-xs text-muted-foreground flex flex-col items-center gap-2">
                <span>{emptyText}</span>
                {onAddNew && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-7 text-xs gap-1.5 cursor-pointer mt-1"
                    onClick={(e) => {
                      e.stopPropagation();
                      setOpen(false);
                      onAddNew();
                    }}
                  >
                    <Plus className="w-3.5 h-3.5" />
                    {addNewLabel || "Add new"}
                  </Button>
                )}
              </CommandEmpty>
              <CommandGroup>
                {clearable && (
                  <CommandItem
                    value="--none-unassigned-clear--"
                    onSelect={() => {
                      onChange?.(null);
                      setOpen(false);
                    }}
                    className="text-xs cursor-pointer italic text-muted-foreground flex items-center gap-2"
                  >
                    <Check
                      className={cn(
                        "h-3.5 w-3.5 shrink-0",
                        !value || value === "" ? "opacity-100" : "opacity-0"
                      )}
                    />
                    <span>{clearLabel}</span>
                  </CommandItem>
                )}

                {options.map((opt) => {
                  const isSelected = value === opt.id;
                  const Icon = opt.icon;
                  // Include id, name, and subtitle in cmdk search value
                  const searchValue = `${opt.name} ${opt.subtitle || ""} ${opt.id}`;

                  return (
                    <CommandItem
                      key={opt.id}
                      value={searchValue}
                      data-checked={isSelected}
                      onSelect={() => {
                        onChange?.(opt.id);
                        setOpen(false);
                      }}
                      className="text-xs cursor-pointer flex items-center justify-between"
                    >
                      <div className="flex items-center gap-2 truncate">
                        <Check
                          className={cn(
                            "h-3.5 w-3.5 shrink-0",
                            isSelected ? "opacity-100 text-primary" : "opacity-0"
                          )}
                        />
                        {Icon && <Icon className="w-3.5 h-3.5 shrink-0 text-muted-foreground" />}
                        <span className={cn("truncate", isSelected && "font-medium text-foreground")}>
                          {opt.name}
                        </span>
                        {opt.subtitle && (
                          <span className="text-[10px] text-muted-foreground shrink-0 truncate">
                            ({opt.subtitle})
                          </span>
                        )}
                      </div>

                      {opt.badge && (
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-muted text-muted-foreground shrink-0 ml-2">
                          {opt.badge}
                        </span>
                      )}
                    </CommandItem>
                  );
                })}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>

      {error && (
        <p id={errorId} className="text-[11px] text-destructive font-medium">
          {error}
        </p>
      )}

      {description && !error && (
        <p id={descId} className="text-[11px] text-muted-foreground">
          {description}
        </p>
      )}
    </div>
  );
}

export default EntityCombobox;

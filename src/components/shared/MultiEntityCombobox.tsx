/**
 * @file MultiEntityCombobox.tsx
 * @description Multi-select variant of EntityCombobox for picking arrays of entities
 * (e.g. assetIds, assigneeUserIds). Built with shadcn Popover + Command primitives.
 * Renders selected items as dismissible chips below the trigger.
 * Per rules.md §2: strictly typed, zero 'any'. Per design.md: design tokens only.
 */
"use client";

import React, { useState } from "react";
import { Check, ChevronsUpDown, X, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { cn } from "@/lib/utils";
import type { EntityOption } from "./EntityCombobox";

export interface MultiEntityComboboxProps {
  id?: string;
  label?: string;
  required?: boolean;
  error?: string;
  description?: string;
  placeholder?: string;
  searchPlaceholder?: string;
  emptyText?: string;
  /** Array of currently selected IDs */
  values: string[];
  onChange: (values: string[]) => void;
  options: EntityOption[];
  disabled?: boolean;
  className?: string;
  maxSelected?: number;
  onAddNew?: () => void;
  addNewLabel?: string;
}

export function MultiEntityCombobox({
  id,
  label,
  required = false,
  error,
  description,
  placeholder = "Select items...",
  searchPlaceholder = "Search...",
  emptyText = "No items found.",
  values,
  onChange,
  options,
  disabled = false,
  className = "",
  maxSelected,
  onAddNew,
  addNewLabel,
}: MultiEntityComboboxProps) {
  const [open, setOpen] = useState(false);
  const generatedId = React.useId();
  const inputId = id || generatedId;
  const errorId = `${inputId}-error`;

  const selectedOptions = options.filter((opt) => values.includes(opt.id));
  const isMaxReached = maxSelected !== undefined && values.length >= maxSelected;

  function toggle(optionId: string) {
    if (values.includes(optionId)) {
      onChange(values.filter((v) => v !== optionId));
    } else if (!isMaxReached) {
      onChange([...values, optionId]);
    }
  }

  function remove(optionId: string) {
    onChange(values.filter((v) => v !== optionId));
  }

  return (
    <div className={cn("space-y-1.5 text-left", className)}>
      {label && (
        <label
          htmlFor={inputId}
          className="block text-sm font-medium text-foreground"
        >
          {label}
          {required && (
            <span className="ml-0.5 text-danger" aria-hidden="true">
              *
            </span>
          )}
        </label>
      )}

      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger
          id={inputId}
          role="combobox"
          aria-expanded={open}
          aria-controls={`${inputId}-listbox`}
          aria-required={required}
          aria-invalid={!!error}
          aria-describedby={
            [error ? errorId : null, description ? `${inputId}-desc` : null]
              .filter(Boolean)
              .join(" ") || undefined
          }
          disabled={disabled}
          className={cn(
            "flex w-full h-9 items-center justify-between rounded-lg border border-border bg-card px-2.5 py-1.5 text-sm text-foreground transition-colors outline-none select-none hover:bg-muted/40 focus-visible:border-ring focus-visible:ring-1 focus-visible:ring-ring cursor-pointer disabled:cursor-not-allowed disabled:opacity-50",
            error && "border-destructive ring-1 ring-destructive/30",
            values.length === 0 && "text-muted-foreground"
          )}
        >
          <span className="truncate">
            {values.length === 0 ? placeholder : `${values.length} selected`}
          </span>
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </PopoverTrigger>
        <PopoverContent
          className="w-(--anchor-width) min-w-[280px] p-0 shadow-dropdown border border-border bg-popover"
          align="start"
        >
          <Command id={`${inputId}-listbox`}>
            <CommandInput placeholder={searchPlaceholder} />
            <CommandList>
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
                {options.map((option) => {
                  const isSelected = values.includes(option.id);
                  const isDisabledOption = !isSelected && isMaxReached;
                  return (
                    <CommandItem
                      key={option.id}
                      value={option.name}
                      onSelect={() => {
                        if (!isDisabledOption) toggle(option.id);
                      }}
                      className={cn(
                        isDisabledOption && "opacity-40 cursor-not-allowed"
                      )}
                    >
                      <Check
                        className={cn(
                          "mr-2 h-4 w-4 shrink-0",
                          isSelected ? "opacity-100" : "opacity-0"
                        )}
                      />
                      <div className="flex flex-col flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate">{option.name}</span>
                          {option.badge && (
                            <span className="shrink-0 text-[10px] font-mono px-1.5 py-0.5 rounded bg-muted text-muted-foreground tabular-nums">
                              {option.badge}
                            </span>
                          )}
                        </div>
                        {option.subtitle && (
                          <span className="text-xs text-muted-foreground truncate">
                            {option.subtitle}
                          </span>
                        )}
                      </div>
                    </CommandItem>
                  );
                })}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>

      {/* Selected chips */}
      {selectedOptions.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mt-1.5">
          {selectedOptions.map((opt) => (
            <span
              key={opt.id}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-primary/10 text-primary border border-primary/20"
            >
              {opt.name}
              <button
                type="button"
                onClick={() => remove(opt.id)}
                aria-label={`Remove ${opt.name}`}
                className="hover:text-danger focus:outline-none"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
      )}

      {description && !error && (
        <p id={`${inputId}-desc`} className="text-xs text-muted-foreground">
          {description}
        </p>
      )}
      {error && (
        <p id={errorId} role="alert" className="text-xs text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

export default MultiEntityCombobox;

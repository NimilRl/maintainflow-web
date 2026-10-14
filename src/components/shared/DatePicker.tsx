/**
 * @file DatePicker.tsx
 * @description Accessible date picker combining shadcn Popover and Calendar with date-fns formatting.
 * Used for due dates, start dates, and purchase dates across forms per design.md ★Form controls.
 * Features a visible label, formatted trigger, inline calendar view, clear button, and accessible validation states.
 */
"use client";

import React, { useState } from "react";
import { format, parseISO, isValid } from "date-fns";
import { Calendar as CalendarIcon, X } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export interface DatePickerProps {
  id?: string;
  name?: string;
  label?: string;
  required?: boolean;
  error?: string;
  description?: string;
  placeholder?: string;
  value?: string | null;
  onChange?: (dateString: string | null) => void;
  disabled?: boolean;
  clearable?: boolean;
  minDate?: Date;
  maxDate?: Date;
  className?: string;
  triggerClassName?: string;
}

export function DatePicker({
  id,
  name,
  label,
  required = false,
  error,
  description,
  placeholder = "Pick a date...",
  value,
  onChange,
  disabled = false,
  clearable = true,
  minDate,
  maxDate,
  className = "",
  triggerClassName = "",
}: DatePickerProps) {
  const [open, setOpen] = useState(false);
  const generatedId = React.useId();
  const inputId = id || name || generatedId;
  const errorId = `${inputId}-error`;
  const descId = `${inputId}-desc`;

  // Parse value to Date object if present and valid
  const parsedDate = React.useMemo(() => {
    if (!value) return undefined;
    try {
      // If it's already an ISO or yyyy-MM-dd date string
      const d = parseISO(value);
      if (isValid(d)) return d;
      const nativeD = new Date(value);
      return isValid(nativeD) ? nativeD : undefined;
    } catch {
      return undefined;
    }
  }, [value]);

  const handleSelectDate = (date: Date | undefined) => {
    if (!date) {
      onChange?.(null);
    } else {
      // Save as standard yyyy-MM-dd format for backend compatibility
      onChange?.(format(date, "yyyy-MM-dd"));
    }
    setOpen(false);
  };

  const handleClear = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    e.preventDefault();
    onChange?.(null);
  };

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
        <div className="relative flex items-center w-full">
          <PopoverTrigger
            id={inputId}
            aria-expanded={open}
            aria-invalid={!!error}
            aria-describedby={error ? errorId : description ? descId : undefined}
            disabled={disabled}
            className={cn(
              "flex w-full h-8 items-center justify-between rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs text-foreground transition-colors outline-none select-none hover:bg-muted/40 focus-visible:border-ring focus-visible:ring-1 focus-visible:ring-ring cursor-pointer disabled:cursor-not-allowed disabled:opacity-50",
              clearable && parsedDate && !disabled && "pr-8",
              error && "border-destructive ring-1 ring-destructive/30",
              !parsedDate && "text-muted-foreground",
              triggerClassName
            )}
          >
            <div className="flex items-center gap-2 truncate">
              <CalendarIcon className="w-3.5 h-3.5 shrink-0 text-muted-foreground" />
              <span className={cn("truncate", parsedDate && "font-mono tabular-nums text-foreground font-medium")}>
                {parsedDate ? format(parsedDate, "MMM d, yyyy") : placeholder}
              </span>
            </div>
          </PopoverTrigger>

          {clearable && parsedDate && !disabled && (
            <button
              type="button"
              onClick={handleClear}
              aria-label="Clear date"
              className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 rounded hover:bg-muted text-muted-foreground hover:text-foreground cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            >
              <X className="w-3 h-3" />
            </button>
          )}
        </div>

        <PopoverContent
          align="start"
          side="bottom"
          sideOffset={4}
          className="w-auto p-2 shadow-dropdown border border-border bg-popover space-y-2"
        >
          <div className="px-1 pt-1">
            <Input
              type="date"
              aria-label="Enter date directly"
              value={value || ""}
              onChange={(e) => {
                if (e.target.value) {
                  handleSelectDate(parseISO(e.target.value));
                }
              }}
              className="h-8 text-xs font-mono"
            />
          </div>
          <Calendar
            mode="single"
            selected={parsedDate}
            onSelect={handleSelectDate}
            disabled={(date) => {
              if (minDate && date < minDate) return true;
              if (maxDate && date > maxDate) return true;
              return false;
            }}
          />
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

export default DatePicker;

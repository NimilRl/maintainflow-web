/**
 * @file FormSelect.tsx
 * @description Reusable accessible form select control using shadcn / Base UI Select primitive.
 * Designed for short fixed enumerations (e.g. status, priority, criticality, work type) per design.md.
 * Features visible labels, inline error messages, helper descriptions, and WCAG AA accessibility.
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

export interface FormSelectOption {
  label: string;
  value: string;
  icon?: React.ComponentType<{ className?: string }>;
}

export interface FormSelectProps {
  id?: string;
  name?: string;
  label?: string;
  required?: boolean;
  error?: string;
  description?: string;
  placeholder?: string;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  options: FormSelectOption[];
  disabled?: boolean;
  className?: string;
  triggerClassName?: string;
}

export function FormSelect({
  id,
  name,
  label,
  required = false,
  error,
  description,
  placeholder = "Select an option...",
  value,
  defaultValue,
  onValueChange,
  options,
  disabled = false,
  className = "",
  triggerClassName = "",
}: FormSelectProps) {
  const generatedId = React.useId();
  const inputId = id || name || generatedId;
  const errorId = `${inputId}-error`;
  const descId = `${inputId}-desc`;

  // Format items for Base UI Select
  const selectItems = React.useMemo(() => {
    return options.map((opt) => ({
      label: opt.label,
      value: opt.value,
    }));
  }, [options]);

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

      <Select
        items={selectItems}
        value={value ?? null}
        defaultValue={defaultValue}
        onValueChange={(val) => {
          if (val !== null && onValueChange) {
            onValueChange(String(val));
          }
        }}
        disabled={disabled}
      >
        <SelectTrigger
          id={inputId}
          aria-invalid={!!error}
          aria-describedby={error ? errorId : description ? descId : undefined}
          className={cn(
            "w-full h-8 text-xs bg-card border-border px-2.5 py-1.5 rounded-lg justify-between cursor-pointer",
            error && "border-destructive ring-1 ring-destructive/30",
            triggerClassName
          )}
        >
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>

        <SelectContent align="start" side="bottom" sideOffset={4} className="min-w-[160px]">
          <SelectGroup>
            {options.map((opt) => {
              const Icon = opt.icon;
              return (
                <SelectItem key={opt.value} value={opt.value} className="text-xs cursor-pointer">
                  {Icon && (
                    <Icon className="w-3.5 h-3.5 text-muted-foreground mr-1.5 shrink-0 inline-block" />
                  )}
                  <span>{opt.label}</span>
                </SelectItem>
              );
            })}
          </SelectGroup>
        </SelectContent>
      </Select>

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

export default FormSelect;

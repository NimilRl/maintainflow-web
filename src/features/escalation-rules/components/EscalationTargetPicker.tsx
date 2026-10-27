/**
 * @file EscalationTargetPicker.tsx
 * @description Searchable picker for who an escalation rule notifies (a user or a role). Replaces the raw
 * id text inputs. Covers its own loading and error states so the rule dialog stays usable if the list fails.
 */
"use client";

import React from "react";
import { EntityCombobox, type EntityOption } from "@/components/shared/EntityCombobox";
import { Button } from "@/components/ui/button";

export interface EscalationTargetPickerProps {
  id: string;
  label: string;
  placeholder: string;
  searchPlaceholder: string;
  emptyText: string;
  options: EntityOption[];
  value: string;
  onChange: (value: string) => void;
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  disabled?: boolean;
  /** Shown when the list holds only part of the available items. */
  truncatedNote?: string;
}

export function EscalationTargetPicker({
  id,
  label,
  placeholder,
  searchPlaceholder,
  emptyText,
  options,
  value,
  onChange,
  isLoading,
  isError,
  onRetry,
  disabled = false,
  truncatedNote,
}: EscalationTargetPickerProps) {
  return (
    <div className="space-y-1">
      <EntityCombobox
        id={id}
        label={label}
        placeholder={isLoading ? "Loading…" : placeholder}
        searchPlaceholder={searchPlaceholder}
        emptyText={emptyText}
        options={options}
        value={value || null}
        onChange={(v) => onChange(v ?? "")}
        clearLabel="None"
        disabled={disabled || isLoading}
      />
      {isError && (
        <p className="text-[10px] text-danger flex items-center gap-1.5">
          Could not load the list.
          <Button type="button" variant="link" size="sm" className="h-auto p-0 text-[10px]" onClick={onRetry}>
            Retry
          </Button>
        </p>
      )}
      {truncatedNote && !isError && (
        <p className="text-[10px] text-muted-foreground">{truncatedNote}</p>
      )}
    </div>
  );
}

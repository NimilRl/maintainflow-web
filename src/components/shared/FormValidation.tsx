/**
 * @file FormValidation.tsx
 * @description Standardized form validation components for MaintainFlow CMMS.
 * Provides accessible field-level error messages, required indicators, and
 * non-intercepting form error summaries that prevent pointer event blockage (BUG-03, BUG-04).
 */
"use client";

import React from "react";
import { AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import type { FieldErrors } from "react-hook-form";

export interface RequiredIndicatorProps {
  className?: string;
}

export function RequiredIndicator({ className }: RequiredIndicatorProps) {
  return (
    <span
      className={cn("text-destructive font-medium ml-0.5 select-none", className)}
      aria-hidden="true"
    >
      *
    </span>
  );
}

export interface FieldErrorProps {
  id?: string;
  message?: string;
  className?: string;
}

export function FieldError({ id, message, className }: FieldErrorProps) {
  if (!message) return null;
  return (
    <p
      id={id}
      role="alert"
      className={cn(
        "text-[11px] text-destructive font-medium flex items-center gap-1 mt-1 transition-opacity",
        className
      )}
    >
      <AlertCircle className="w-3 h-3 shrink-0" />
      <span>{message}</span>
    </p>
  );
}

export interface FormErrorSummaryProps {
  errors: FieldErrors;
  title?: string;
  className?: string;
}

export function FormErrorSummary({
  errors,
  title = "Please correct the following before submitting:",
  className,
}: FormErrorSummaryProps) {
  const errorEntries = Object.entries(errors).filter(([_, err]) => Boolean(err?.message));
  if (errorEntries.length === 0) return null;

  return (
    <div
      role="alert"
      aria-live="polite"
      className={cn(
        // pointer-events-none prevents blocking clicks on inputs underneath/shifted (BUG-03)
        "pointer-events-none rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive flex flex-col gap-1.5 transition-all duration-150 animate-in fade-in-50",
        className
      )}
    >
      <div className="font-semibold flex items-center gap-1.5 text-destructive">
        <AlertCircle className="w-4 h-4 shrink-0" />
        <span>{title}</span>
      </div>
      <ul className="list-disc list-inside space-y-0.5 pl-1 text-[11px]">
        {errorEntries.map(([key, err]) => {
          // Format camelCase key into title case (e.g. assetTag -> Asset Tag)
          const fieldLabel = key
            .replace(/([A-Z])/g, " $1")
            .replace(/^./, (str) => str.toUpperCase());
          return (
            <li key={key}>
              <span className="font-medium">{fieldLabel}</span>:{" "}
              {String(err?.message || "Invalid value")}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export interface FormFieldProps {
  id: string;
  label: string;
  required?: boolean;
  error?: string;
  description?: string;
  className?: string;
  children: React.ReactNode;
}

export function FormField({
  id,
  label,
  required = false,
  error,
  description,
  className,
  children,
}: FormFieldProps) {
  return (
    <div className={cn("space-y-1.5 text-left", className)}>
      <div className="flex items-center justify-between">
        <label
          htmlFor={id}
          className="text-xs font-medium text-foreground select-none flex items-center"
        >
          {label}
          {required && <RequiredIndicator />}
        </label>
      </div>
      {children}
      {description && !error && (
        <p className="text-[11px] text-muted-foreground">{description}</p>
      )}
      <FieldError id={`${id}-error`} message={error} />
    </div>
  );
}


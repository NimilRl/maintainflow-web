/**
 * @file CategoryForm.tsx
 * @description React Hook Form + Zod form component for creating and editing categories.
 * Features inline color swatch selector, input validation, and Calm Precision styling.
 */
"use client";

import React from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Check, Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  categorySchema,
  CategoryFormValues,
  DEFAULT_CATEGORY_COLORS,
} from "../types";
import { cn } from "@/lib/utils";

export interface CategoryFormProps {
  initialValues?: Partial<CategoryFormValues>;
  onSubmit: (values: CategoryFormValues) => Promise<void> | void;
  onCancel: () => void;
  isSubmitting?: boolean;
  submitLabel?: string;
}

export function CategoryForm({
  initialValues,
  onSubmit,
  onCancel,
  isSubmitting = false,
  submitLabel = "Save category",
}: CategoryFormProps) {
  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<CategoryFormValues>({
    mode: "onBlur",
    resolver: zodResolver(categorySchema),
    defaultValues: {
      name: initialValues?.name ?? "",
      color: initialValues?.color ?? DEFAULT_CATEGORY_COLORS[0].value,
      description: initialValues?.description ?? "",
    },
  });

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      {/* Name Input */}
      <div className="space-y-1.5 text-left">
        <label
          htmlFor="category-name"
          className="text-xs font-medium text-foreground select-none"
        >
          Category name <span className="text-destructive">*</span>
        </label>
        <Input
          id="category-name"
          placeholder="e.g. Electrical, Mechanical, Safety"
          {...register("name")}
          aria-invalid={!!errors.name}
          className="h-8 text-xs bg-card border-border"
          autoFocus
        />
        {errors.name && (
          <p className="text-[11px] text-destructive font-medium">
            {errors.name.message}
          </p>
        )}
      </div>

      {/* Color Swatch Picker */}
      <div className="space-y-1.5 text-left">
        <label className="text-xs font-medium text-foreground select-none">
          Accent color
        </label>
        <Controller
          name="color"
          control={control}
          render={({ field }) => (
            <div className="space-y-2">
              <div className="flex flex-wrap gap-2 pt-1">
                {DEFAULT_CATEGORY_COLORS.map((swatch) => {
                  const isSelected = field.value === swatch.value;
                  return (
                    <button
                      key={swatch.value}
                      type="button"
                      onClick={() => field.onChange(swatch.value)}
                      title={swatch.name}
                      aria-label={swatch.name}
                      className={cn(
                        "relative flex items-center justify-center w-6 h-6 rounded-full transition-transform hover:scale-110 cursor-pointer shadow-2xs ring-offset-2 ring-offset-background",
                        isSelected
                          ? "ring-2 ring-primary scale-110"
                          : "hover:ring-1 hover:ring-border"
                      )}
                      style={{ backgroundColor: swatch.value }}
                    >
                      {isSelected && (
                        <Check className="w-3.5 h-3.5 text-white stroke-[2.5]" />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Custom Hex Preview/Input */}
              <div className="flex items-center gap-2 pt-1">
                <span className="text-[11px] text-muted-foreground font-mono">
                  Selected:
                </span>
                <div
                  className="w-4 h-4 rounded-full border border-border"
                  style={{ backgroundColor: field.value || "#334155" }}
                />
                <Input
                  value={field.value || ""}
                  onChange={(e) => field.onChange(e.target.value)}
                  placeholder="#059669"
                  className="h-7 w-28 text-xs font-mono bg-card border-border uppercase"
                />
              </div>
            </div>
          )}
        />
      </div>

      {/* Description Textarea */}
      <div className="space-y-1.5 text-left">
        <label
          htmlFor="category-description"
          className="text-xs font-medium text-foreground select-none"
        >
          Description
        </label>
        <textarea
          id="category-description"
          rows={3}
          placeholder="Brief description of when this category applies..."
          {...register("description")}
          className="w-full rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs text-foreground placeholder:text-muted-foreground outline-none transition-colors focus-visible:border-ring focus-visible:ring-1 focus-visible:ring-ring resize-none"
        />
        {errors.description && (
          <p className="text-[11px] text-destructive font-medium">
            {errors.description.message}
          </p>
        )}
      </div>

      {/* Form Action Buttons */}
      <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onCancel}
          disabled={isSubmitting}
          className="h-8 text-xs cursor-pointer"
        >
          Cancel
        </Button>
        <Button
          type="submit"
          size="sm"
          disabled={isSubmitting}
          className="h-8 gap-1.5 text-xs cursor-pointer font-medium"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>Saving...</span>
            </>
          ) : (
            submitLabel
          )}
        </Button>
      </div>
    </form>
  );
}

export default CategoryForm;

/**
 * @file CategoryDialog.tsx
 * @description Modal dialog wrapping CategoryForm for creating or editing a category.
 * Composes shadcn/Base UI Dialog primitives.
 */
"use client";

import React from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { CategoryForm } from "./CategoryForm";
import type { Category, CategoryFormValues } from "../types";

export interface CategoryDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  category?: Category | null;
  onSubmit: (values: CategoryFormValues) => Promise<void> | void;
  isSubmitting?: boolean;
}

export function CategoryDialog({
  open,
  onOpenChange,
  category,
  onSubmit,
  isSubmitting = false,
}: CategoryDialogProps) {
  const isEditing = Boolean(category);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? "Edit Category" : "New Category"}
          </DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Update category details and accent color."
              : "Create a new category to categorize work orders and procedures."}
          </DialogDescription>
        </DialogHeader>

        <div className="pt-1">
          <CategoryForm
            initialValues={
              category
                ? {
                    name: category.name,
                    color: category.color || undefined,
                    description: category.description || undefined,
                  }
                : undefined
            }
            onSubmit={onSubmit}
            onCancel={() => onOpenChange(false)}
            isSubmitting={isSubmitting}
            submitLabel={isEditing ? "Update Category" : "Create Category"}
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default CategoryDialog;

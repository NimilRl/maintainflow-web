/**
 * @file page.tsx
 * @description Categories management screen.
 * Reuses the Session-5 DataTable and FilterBar patterns with live CRUD operations,
 * optimistic updates, and modal creation/editing.
 */
"use client";

import React, { useState, useMemo } from "react";
import { Plus, Tag, FilterX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FilterBar } from "@/components/shared/FilterBar";
import { CategoriesTable } from "@/features/categories/components/CategoriesTable";
import { CategoryDialog } from "@/features/categories/components/CategoryDialog";
import { useCategories } from "@/features/categories/hooks/useCategories";
import { EmptyState } from "@/components/states/EmptyState";
import { ErrorState } from "@/components/states/ErrorState";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import type { Category, CategoryFormValues } from "@/features/categories/types";

export default function CategoriesPage() {
  const {
    categories,
    isLoading,
    isError,
    error,
    refetch,
    createCategory,
    isCreating,
    updateCategory,
    isUpdating,
    deleteCategory,
    isDeleting,
  } = useCategories();

  // Search filter state
  const [searchQuery, setSearchQuery] = useState("");

  // Dialog state for create / edit
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);

  // Deletion state
  const [deletingCategory, setDeletingCategory] = useState<Category | null>(null);

  // Filter categories client-side by search query
  const filteredCategories = useMemo(() => {
    if (!searchQuery.trim()) return categories;
    const q = searchQuery.toLowerCase().trim();
    return categories.filter(
      (cat) =>
        cat.name.toLowerCase().includes(q) ||
        (cat.description && cat.description.toLowerCase().includes(q))
    );
  }, [categories, searchQuery]);

  const handleOpenCreate = () => {
    setEditingCategory(null);
    setDialogOpen(true);
  };

  const handleOpenEdit = (category: Category) => {
    setEditingCategory(category);
    setDialogOpen(true);
  };

  const handleOpenDelete = (category: Category) => {
    setDeletingCategory(category);
  };

  const handleFormSubmit = async (values: CategoryFormValues) => {
    if (editingCategory) {
      await updateCategory(editingCategory.id, {
        name: values.name,
        color: values.color,
        description: values.description,
      });
    } else {
      await createCategory({
        name: values.name,
        color: values.color,
        description: values.description,
      });
    }
    setDialogOpen(false);
  };

  const hasSearch = searchQuery.trim().length > 0;

  return (
    <div className="space-y-4 max-w-7xl mx-auto">
      {/* Action Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-foreground">
            Categories
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Organize and classify work orders, assets, and procedures
          </p>
        </div>

        <Button
          variant="default"
          size="sm"
          onClick={handleOpenCreate}
          className="gap-1.5 cursor-pointer font-semibold shadow-xs"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>New category</span>
        </Button>
      </div>

      {/* Filter Bar */}
      <FilterBar
        searchValue={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder="Search categories by name or description..."
        hasActiveFilters={hasSearch}
        onResetAll={() => setSearchQuery("")}
      />

      {/* Main Content Area: 4 States */}
      {isError ? (
        <ErrorState
          title="Failed to load categories"
          message={
            error instanceof Error
              ? error.message
              : "Unable to retrieve categories from the server. Please check your connection."
          }
          onRetry={() => refetch()}
        />
      ) : !isLoading && categories.length === 0 ? (
        // Completely Empty State (no categories in facility)
        <EmptyState
          icon={Tag}
          title="No categories yet"
          description="Categories allow you to organize work orders by discipline, such as Mechanical, Electrical, or Safety."
          actionLabel="New category"
          onAction={handleOpenCreate}
        />
      ) : !isLoading && filteredCategories.length === 0 ? (
        // Filtered Empty State (search returned 0 results)
        <EmptyState
          icon={FilterX}
          title="No matching categories"
          description={`No categories match your search "${searchQuery}". Try a different keyword.`}
          actionLabel="Reset search"
          onAction={() => setSearchQuery("")}
        />
      ) : (
        // Table View with Skeleton Loading support
        <CategoriesTable
          categories={filteredCategories}
          isLoading={isLoading}
          onEdit={handleOpenEdit}
          onDelete={handleOpenDelete}
        />
      )}

      {/* Create / Edit Modal Dialog */}
      <CategoryDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        category={editingCategory}
        onSubmit={handleFormSubmit}
        isSubmitting={isCreating || isUpdating}
      />

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        isOpen={Boolean(deletingCategory)}
        onOpenChange={(open) => {
          if (!open) setDeletingCategory(null);
        }}
        title="Delete Category"
        description={
          <span>
            Are you sure you want to delete{" "}
            <strong className="font-semibold text-foreground">
              {deletingCategory?.name}
            </strong>
            ? This action cannot be undone.
          </span>
        }
        confirmText="Delete category"
        onConfirm={async () => {
          if (deletingCategory) {
            await deleteCategory(deletingCategory.id);
            setDeletingCategory(null);
          }
        }}
        isLoading={isDeleting}
      />
    </div>
  );
}

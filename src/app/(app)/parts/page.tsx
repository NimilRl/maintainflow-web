/**
 * @file page.tsx
 * @description Parts inventory page with live backend data, stock tracking, and low-stock filtering.
 * Reuses the DataTable/FilterBar/Dialog architecture with Calm Precision styling,
 * a one-click low-stock toggle, 4 states, and zero 'any'.
 */
"use client";

import React, { useState, useMemo } from "react";
import { Plus, Package, FilterX, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FilterBar } from "@/components/shared/FilterBar";
import { PartsTable } from "@/features/parts/components/PartsTable";
import { PartDialog } from "@/features/parts/components/PartDialog";
import { useParts } from "@/features/parts/hooks/useParts";
import { isLowStock } from "@/features/parts/types";
import { EmptyState } from "@/components/states/EmptyState";
import { ErrorState } from "@/components/states/ErrorState";
import { cn } from "@/lib/utils";
import type { Part, PartFormValues } from "@/features/parts/types";

export default function PartsPage() {
  // Low stock query filter state
  const [lowStockOnly, setLowStockOnly] = useState(false);

  // Search filter query state
  const [searchQuery, setSearchQuery] = useState("");

  // Dialog state for create / edit
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingPart, setEditingPart] = useState<Part | null>(null);

  // Live query from backend
  const {
    parts,
    isLoading,
    isError,
    error,
    refetch,
    createPart,
    isCreating,
    updatePart,
    isUpdating,
  } = useParts({ lowStockOnly });

  // Count low stock items from current list
  const lowStockCount = useMemo(() => {
    return parts.filter(isLowStock).length;
  }, [parts]);

  // Client-side text search over the queried parts
  const filteredParts = useMemo(() => {
    if (!searchQuery.trim()) return parts;
    const q = searchQuery.toLowerCase().trim();
    return parts.filter((part) => {
      const nameMatch = part.name.toLowerCase().includes(q);
      const skuMatch = part.sku ? part.sku.toLowerCase().includes(q) : false;
      const descMatch = part.description ? part.description.toLowerCase().includes(q) : false;
      const catMatch = part.category ? part.category.name.toLowerCase().includes(q) : false;
      const locMatch = part.locations
        ? part.locations.some((l) => l.name.toLowerCase().includes(q))
        : false;
      return nameMatch || skuMatch || descMatch || catMatch || locMatch;
    });
  }, [parts, searchQuery]);

  const handleOpenCreate = () => {
    setEditingPart(null);
    setDialogOpen(true);
  };

  const handleOpenEdit = (part: Part) => {
    setEditingPart(part);
    setDialogOpen(true);
  };

  const handleFormSubmit = async (values: PartFormValues) => {
    if (editingPart) {
      await updatePart(editingPart.id, values);
    } else {
      await createPart(values);
    }
    setDialogOpen(false);
  };

  const hasSearch = searchQuery.trim().length > 0;
  const hasActiveFilters = hasSearch || lowStockOnly;

  const handleResetFilters = () => {
    setSearchQuery("");
    setLowStockOnly(false);
  };

  return (
    <div className="space-y-4 max-w-7xl mx-auto">
      {/* Header with Title & Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-foreground">
            Parts inventory
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Monitor stock levels, reorder thresholds, and equipment replacement parts
          </p>
        </div>

        <Button
          variant="default"
          size="sm"
          onClick={handleOpenCreate}
          className="gap-1.5 cursor-pointer font-semibold shadow-xs"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>New part</span>
        </Button>
      </div>

      {/* Filter Toolbar: Search Bar + Low Stock Chip */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
        <div className="flex-1">
          <FilterBar
            searchValue={searchQuery}
            onSearchChange={setSearchQuery}
            searchPlaceholder="Search parts by name, SKU, category, or location..."
            hasActiveFilters={hasActiveFilters}
            onResetAll={handleResetFilters}
          />
        </div>

        {/* Low Stock Toggle Chip */}
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setLowStockOnly((prev) => !prev)}
          className={cn(
            "h-8 gap-1.5 text-xs font-medium cursor-pointer shrink-0 transition-colors border select-none",
            lowStockOnly
              ? "bg-destructive/15 text-destructive border-destructive/30 hover:bg-destructive/20"
              : "text-muted-foreground hover:text-foreground border-border hover:bg-accent"
          )}
          aria-pressed={lowStockOnly}
        >
          <AlertTriangle className="w-3.5 h-3.5" />
          <span>Low stock only</span>
          {lowStockCount > 0 && (
            <span
              className={cn(
                "ml-0.5 px-1.5 py-0.2 rounded-full text-[10px] font-mono tabular-nums",
                lowStockOnly
                  ? "bg-destructive text-destructive-foreground"
                  : "bg-muted text-muted-foreground"
              )}
            >
              {lowStockCount}
            </span>
          )}
        </Button>
      </div>

      {/* Main Content Area: 4 States */}
      {isError ? (
        <ErrorState
          title="Failed to load parts inventory"
          message={
            error instanceof Error
              ? error.message
              : "Unable to retrieve parts from the server. Please check your connection."
          }
          onRetry={() => refetch()}
        />
      ) : !isLoading && parts.length === 0 ? (
        lowStockOnly ? (
          // Filtered by Low Stock Only returned 0 items
          <EmptyState
            icon={Package}
            title="All parts well stocked"
            description="No parts currently fall below their configured minimum quantity threshold."
            actionLabel="Show all parts"
            onAction={() => setLowStockOnly(false)}
          />
        ) : (
          // Completely Empty State (no parts in facility)
          <EmptyState
            icon={Package}
            title="No inventory parts yet"
            description="Add spare parts, consumables, and maintenance tools to track stock levels and associate with work orders."
            actionLabel="New part"
            onAction={handleOpenCreate}
          />
        )
      ) : !isLoading && filteredParts.length === 0 ? (
        // Search Filter returned 0 results
        <EmptyState
          icon={FilterX}
          title="No matching parts"
          description={`No inventory parts match "${searchQuery}". Try a different keyword.`}
          actionLabel="Reset filters"
          onAction={handleResetFilters}
        />
      ) : (
        // Table View with Skeleton Loading support
        <PartsTable
          parts={filteredParts}
          isLoading={isLoading}
          onEdit={handleOpenEdit}
        />
      )}

      {/* Create / Edit Dialog */}
      <PartDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        part={editingPart}
        onSubmit={handleFormSubmit}
        isSubmitting={isCreating || isUpdating}
      />

      {/* Future Phase Card Placeholder: Stock Transactions & History */}
      <div className="rounded-lg border border-dashed border-border/80 p-3 text-center bg-muted/10 mt-6">
        <p className="text-xs text-muted-foreground">
          <span className="font-semibold text-foreground">Stock Transactions & History:</span>{" "}
          Available stock restock transactions, consumption logs, and Parts Insights/History tabs are scheduled for Phase 2.2 & 2.3.
        </p>
      </div>
    </div>
  );
}

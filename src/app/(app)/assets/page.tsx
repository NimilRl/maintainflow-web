/**
 * @file page.tsx
 * @description Assets management screen.
 * Reuses the Session-5 DataTable and FilterBar patterns with live CRUD operations,
 * equipment hierarchy mapping, and modal creation/editing.
 *
 * Session 35: Added AssetDetailDrawer with real status-change action and history panel.
 * Status enum updated to match live backend: online | offline_planned | offline_unplanned | decommissioned.
 */
"use client";

import React, { useState, useMemo } from "react";
import { Plus, Boxes, FilterX, List, GitBranch } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FilterBar, FilterConfig } from "@/components/shared/FilterBar";
import { AssetsTable } from "@/features/assets/components/AssetsTable";
import { AssetDialog } from "@/features/assets/components/AssetDialog";
import { AssetDetailDrawer } from "@/features/assets/components/AssetDetailDrawer";
import { AssetHierarchyView } from "@/features/assets/components/AssetHierarchyView";
import { useAssets } from "@/features/assets/hooks/useAssets";
import { useCategories } from "@/features/categories/hooks/useCategories";
import { useLocations } from "@/features/locations/hooks/useLocations";
import { EmptyState } from "@/components/states/EmptyState";
import { ErrorState } from "@/components/states/ErrorState";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import type { Asset, AssetFormValues } from "@/features/assets/types";

export default function AssetsPage() {
  const {
    assets,
    isLoading: isAssetsLoading,
    isError,
    error,
    refetch,
    createAsset,
    isCreating,
    updateAsset,
    isUpdating,
    deleteAsset,
    isDeleting,
  } = useAssets();

  const { categories } = useCategories();
  const { locations } = useLocations();

  // Search and filter states
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [criticalityFilter, setCriticalityFilter] = useState("all");

  // Asset edit dialog state
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingAsset, setEditingAsset] = useState<Asset | null>(null);

  // Deletion state
  const [deletingAsset, setDeletingAsset] = useState<Asset | null>(null);

  // Asset detail drawer state
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selectedAsset, setSelectedAsset] = useState<Asset | null>(null);

  // Filter assets by search query, status, and criticality
  const filteredAssets = useMemo(() => {
    return assets.filter((asset) => {
      // Status filter — real backend values
      if (statusFilter !== "all" && asset.status !== statusFilter) {
        return false;
      }

      // Criticality filter
      if (
        criticalityFilter !== "all" &&
        asset.criticality !== criticalityFilter
      ) {
        return false;
      }

      // Search query
      if (searchQuery.trim().length > 0) {
        const q = searchQuery.toLowerCase().trim();
        const matchesName = asset.name.toLowerCase().includes(q);
        const matchesTag = asset.assetTag.toLowerCase().includes(q);
        const matchesCategory =
          asset.category && asset.category.toLowerCase().includes(q);
        const matchesLocation =
          asset.location?.name &&
          asset.location.name.toLowerCase().includes(q);
        const matchesManufacturer =
          asset.manufacturer &&
          asset.manufacturer.toLowerCase().includes(q);
        const matchesModel =
          asset.model && asset.model.toLowerCase().includes(q);

        return (
          matchesName ||
          matchesTag ||
          matchesCategory ||
          matchesLocation ||
          matchesManufacturer ||
          matchesModel
        );
      }

      return true;
    });
  }, [assets, searchQuery, statusFilter, criticalityFilter]);

  const handleOpenCreate = () => {
    setEditingAsset(null);
    setDialogOpen(true);
  };

  const handleOpenEdit = (asset: Asset) => {
    setEditingAsset(asset);
    setDrawerOpen(false);
    setDialogOpen(true);
  };

  const handleRowClick = (asset: Asset) => {
    setSelectedAsset(asset);
    setDrawerOpen(true);
  };

  const handleFormSubmit = async (values: AssetFormValues) => {
    const cost =
      values.purchaseCost && values.purchaseCost.trim().length > 0
        ? Number(values.purchaseCost)
        : undefined;

    if (editingAsset) {
      await updateAsset(editingAsset.id, {
        name: values.name,
        assetTag: values.assetTag,
        category: values.category || undefined,
        locationId: values.locationId || undefined,
        parentAssetId: values.parentAssetId || undefined,
        criticality: values.criticality,
        model: values.model || undefined,
        serialNumber: values.serialNumber || undefined,
        manufacturer: values.manufacturer || undefined,
        purchaseDate: values.purchaseDate || undefined,
        purchaseCost: cost,
      });
    } else {
      await createAsset({
        name: values.name,
        assetTag: values.assetTag,
        category: values.category || undefined,
        locationId: values.locationId || undefined,
        parentAssetId: values.parentAssetId || undefined,
        criticality: values.criticality,
        model: values.model || undefined,
        serialNumber: values.serialNumber || undefined,
        manufacturer: values.manufacturer || undefined,
        purchaseDate: values.purchaseDate || undefined,
        purchaseCost: cost,
      });
    }
    setDialogOpen(false);
  };

  // When status changes via the drawer, update selectedAsset in local state so
  // the open drawer reflects the new status immediately (cache invalidation
  // also refreshes the table on next render).
  const handleStatusChanged = (updatedAsset: Asset) => {
    setSelectedAsset(updatedAsset);
  };

  const [viewMode, setViewMode] = useState<"list" | "hierarchy">("list");

  const hasActiveFilters = Boolean(
    searchQuery.trim() || statusFilter !== "all" || criticalityFilter !== "all"
  );

  const handleResetFilters = () => {
    setSearchQuery("");
    setStatusFilter("all");
    setCriticalityFilter("all");
  };

  // Status filter options — must match real backend enum values
  const filters: FilterConfig[] = [
    {
      id: "status",
      label: "Status",
      value: statusFilter,
      options: [
        { label: "All", value: "all" },
        { label: "Online", value: "online" },
        { label: "Offline (planned)", value: "offline_planned" },
        { label: "Offline (unplanned)", value: "offline_unplanned" },
        { label: "Decommissioned", value: "decommissioned" },
      ],
      onChange: setStatusFilter,
    },
    {
      id: "criticality",
      label: "Criticality",
      value: criticalityFilter,
      options: [
        { label: "All", value: "all" },
        { label: "High", value: "high" },
        { label: "Medium", value: "medium" },
        { label: "Low", value: "low" },
      ],
      onChange: setCriticalityFilter,
    },
  ];

  return (
    <div className="space-y-4 max-w-7xl mx-auto">
      {/* Action Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-foreground">
            Assets
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Register and monitor machinery, systems, and production equipment
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* View toggle */}
          <div className="flex items-center rounded-md border border-border overflow-hidden">
            <button
              type="button"
              onClick={() => setViewMode("list")}
              className={`flex items-center gap-1 px-2.5 h-8 text-xs transition-colors ${
                viewMode === "list"
                  ? "bg-primary text-primary-foreground font-medium"
                  : "bg-card text-muted-foreground hover:bg-muted"
              }`}
              aria-pressed={viewMode === "list"}
            >
              <List className="h-3.5 w-3.5" />
              List
            </button>
            <button
              type="button"
              onClick={() => setViewMode("hierarchy")}
              className={`flex items-center gap-1 px-2.5 h-8 text-xs transition-colors border-l border-border ${
                viewMode === "hierarchy"
                  ? "bg-primary text-primary-foreground font-medium"
                  : "bg-card text-muted-foreground hover:bg-muted"
              }`}
              aria-pressed={viewMode === "hierarchy"}
            >
              <GitBranch className="h-3.5 w-3.5" />
              Tree
            </button>
          </div>
          <Button
            variant="default"
            size="sm"
            onClick={handleOpenCreate}
            className="gap-1.5 cursor-pointer font-semibold shadow-xs"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New asset</span>
          </Button>
        </div>
      </div>

      {/* Filter Bar */}
      <FilterBar
        searchValue={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder="Search by name, tag, model, or manufacturer..."
        filters={filters}
        hasActiveFilters={hasActiveFilters}
        onResetAll={handleResetFilters}
      />

      {/* Hierarchy tree view */}
      {viewMode === "hierarchy" && <AssetHierarchyView />}

      {/* List view — Main Content Area: 4 States */}
      {viewMode === "list" && (
        isError ? (
          <ErrorState
            title="Failed to load assets"
            message={
              error instanceof Error
                ? error.message
                : "Unable to retrieve equipment assets from the server. Please check your connection."
            }
            onRetry={() => refetch()}
          />
        ) : !isAssetsLoading && assets.length === 0 ? (
          <EmptyState
            icon={Boxes}
            title="No assets registered"
            description="Register machines, HVAC units, and equipment to track preventive maintenance schedules and downtime."
            actionLabel="New asset"
            onAction={handleOpenCreate}
          />
        ) : !isAssetsLoading && filteredAssets.length === 0 ? (
          <EmptyState
            icon={FilterX}
            title="No matching assets"
            description="No equipment matches your current search and filter criteria. Try adjusting or resetting your filters."
            actionLabel="Reset filters"
            onAction={handleResetFilters}
          />
        ) : (
          <AssetsTable
            assets={filteredAssets}
            isLoading={isAssetsLoading}
            onEdit={handleOpenEdit}
            onDelete={(asset) => setDeletingAsset(asset)}
            onRowClick={handleRowClick}
          />
        )
      )}

      {/* Asset detail drawer with status change + history */}
      <AssetDetailDrawer
        asset={selectedAsset}
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        onEdit={handleOpenEdit}
        onDelete={(asset) => setDeletingAsset(asset)}
        onStatusChanged={handleStatusChanged}
      />

      {/* Create / Edit Modal Dialog */}
      <AssetDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        asset={editingAsset}
        categories={categories}
        locations={locations}
        existingAssets={assets}
        onSubmit={handleFormSubmit}
        isSubmitting={isCreating || isUpdating}
      />

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        isOpen={Boolean(deletingAsset)}
        onOpenChange={(open) => {
          if (!open) setDeletingAsset(null);
        }}
        title="Delete Asset"
        description={
          <span>
            Are you sure you want to delete{" "}
            <strong className="font-semibold text-foreground">
              {deletingAsset?.name}
            </strong>{" "}
            ({deletingAsset?.assetTag})? This action cannot be undone.
          </span>
        }
        confirmText="Delete asset"
        onConfirm={async () => {
          if (deletingAsset) {
            await deleteAsset(deletingAsset.id);
            setDeletingAsset(null);
          }
        }}
        isLoading={isDeleting}
      />
    </div>
  );
}

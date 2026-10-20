/**
 * @file page.tsx
 * @description Assets management screen.
 * Reuses the Session-5 DataTable and FilterBar patterns with live CRUD operations,
 * equipment hierarchy mapping, and modal creation/editing.
 *
 * Session 35: Added AssetDetailDrawer with real status-change action and history panel.
 * Status enum updated to match live backend: online | offline_planned | offline_unplanned | decommissioned.
 *
 * FIX-CAP-2-B: Added server-side pagination via URL search params (page, pageSize).
 * Search is server-side (API supports the `search` param). Status/criticality remain
 * client-side because the API does not expose those as query params.
 */
"use client";

import React, { useState, useMemo, useCallback, useEffect } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { Plus, Boxes, FilterX, List, GitBranch } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FilterBar, FilterConfig } from "@/components/shared/FilterBar";
import { Pagination } from "@/components/shared/Pagination";
import { AssetsTable } from "@/features/assets/components/AssetsTable";
import { AssetDialog } from "@/features/assets/components/AssetDialog";
import { AssetDetailDrawer } from "@/features/assets/components/AssetDetailDrawer";
import { AssetHierarchyView } from "@/features/assets/components/AssetHierarchyView";
import { useAssets } from "@/features/assets/hooks/useAssets";
import { useCategories } from "@/features/categories/hooks/useCategories";
import { useLocations } from "@/features/locations/hooks/useLocations";
import { EmptyState } from "@/components/states/EmptyState";
import { ErrorState } from "@/components/states/ErrorState";
import type { Asset, AssetFormValues } from "@/features/assets/types";

export default function AssetsPage() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // ─── URL search params ────────────────────────────────────
  const page = Math.max(1, Number(searchParams.get("page")) || 1);
  const pageSize = Math.max(5, Number(searchParams.get("pageSize")) || 25);
  const urlSearch = searchParams.get("search") || "";

  // Local search state synced with URL (avoids stale closure on back-nav)
  const [prevUrlSearch, setPrevUrlSearch] = useState(urlSearch);
  const [searchInput, setSearchInput] = useState(urlSearch);
  if (prevUrlSearch !== urlSearch) {
    setPrevUrlSearch(urlSearch);
    setSearchInput(urlSearch);
  }

  // Client-side only filters (API has no query params for these)
  const [statusFilter, setStatusFilter] = useState("all");
  const [criticalityFilter, setCriticalityFilter] = useState("all");

  const updateQueryParams = useCallback(
    (updates: Record<string, string | number | null | undefined>) => {
      const current = new URLSearchParams(searchParams.toString());
      Object.entries(updates).forEach(([key, val]) => {
        if (
          val === null ||
          val === undefined ||
          val === "" ||
          val === "all" ||
          (key === "page" && val === 1) ||
          (key === "pageSize" && val === 25)
        ) {
          current.delete(key);
        } else {
          current.set(key, String(val));
        }
      });
      const queryString = current.toString();
      const targetUrl = queryString ? `${pathname}?${queryString}` : pathname;
      router.push(targetUrl, { scroll: false });
    },
    [router, pathname, searchParams]
  );

  // Debounce search → URL (300ms)
  useEffect(() => {
    const id = setTimeout(() => {
      if (searchInput !== urlSearch) {
        updateQueryParams({ search: searchInput.trim() || null, page: 1 });
      }
    }, 300);
    return () => clearTimeout(id);
  }, [searchInput, urlSearch, updateQueryParams]);


  const {
    assets,
    meta,
    isLoading: isAssetsLoading,
    isError,
    error,
    refetch,
    createAsset,
    isCreating,
    updateAsset,
    isUpdating,
  } = useAssets({ search: urlSearch || undefined, page, pageSize });

  const { categories } = useCategories();
  const { locations } = useLocations();

  // Asset edit dialog state
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingAsset, setEditingAsset] = useState<Asset | null>(null);

  // Asset detail drawer state
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selectedAsset, setSelectedAsset] = useState<Asset | null>(null);

  // Client-side filter for status/criticality (API has no query params for these)
  const filteredAssets = useMemo(() => {
    return assets.filter((asset) => {
      if (statusFilter !== "all" && asset.status !== statusFilter) return false;
      if (criticalityFilter !== "all" && asset.criticality !== criticalityFilter) return false;
      return true;
    });
  }, [assets, statusFilter, criticalityFilter]);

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

  const hasClientFilter = statusFilter !== "all" || criticalityFilter !== "all";
  const hasActiveFilters = Boolean(searchInput.trim() || hasClientFilter);

  const handleResetFilters = () => {
    setSearchInput("");
    setStatusFilter("all");
    setCriticalityFilter("all");
    updateQueryParams({ search: null, page: 1 });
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

        <div className="flex items-center gap-2">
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
        searchValue={searchInput}
        onSearchChange={setSearchInput}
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
        ) : !isAssetsLoading && assets.length === 0 && !hasClientFilter ? (
          urlSearch ? (
            <EmptyState
              icon={FilterX}
              title="No matching assets"
              description="No equipment matches your search. Try adjusting or clearing your search."
              actionLabel="Clear search"
              onAction={handleResetFilters}
            />
          ) : (
            <EmptyState
              icon={Boxes}
              title="No assets registered"
              description="Register machines, HVAC units, and equipment to track preventive maintenance schedules and downtime."
              actionLabel="New asset"
              onAction={handleOpenCreate}
            />
          )
        ) : !isAssetsLoading && filteredAssets.length === 0 ? (
          <EmptyState
            icon={FilterX}
            title="No matching assets"
            description="No equipment matches your current search and filter criteria. Try adjusting or resetting your filters."
            actionLabel="Reset filters"
            onAction={handleResetFilters}
          />
        ) : (
          <>
            <AssetsTable
              assets={filteredAssets}
              isLoading={isAssetsLoading}
              onEdit={handleOpenEdit}
              onRowClick={handleRowClick}
            />
            {meta.total > 0 && (
              <Pagination
                total={meta.total}
                page={meta.page}
                pageSize={meta.pageSize}
                onPageChange={(p) => updateQueryParams({ page: p })}
                onPageSizeChange={(ps) => updateQueryParams({ pageSize: ps, page: 1 })}
              />
            )}
          </>
        )
      )}

      {/* Asset detail drawer with status change + history */}
      <AssetDetailDrawer
        asset={selectedAsset}
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        onEdit={handleOpenEdit}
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
    </div>
  );
}

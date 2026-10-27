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
 * POLISH-1 job 4: search, status and criticality are all server-side (?search=&status=&criticality=),
 * so a filter spans every page instead of only the 25 rows on screen.
 */
"use client";

import React, { useState, useCallback, useEffect } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { Plus, Boxes, List, GitBranch } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Pagination } from "@/components/shared/Pagination";
import {
  PageShell,
  PageHeader,
  Toolbar,
  EmptyState,
  type ToolbarFilterConfig,
} from "@/components/shared";
import { AssetsTable } from "@/features/assets/components/AssetsTable";
import { AssetDialog } from "@/features/assets/components/AssetDialog";
import { AssetDetailDrawer } from "@/features/assets/components/AssetDetailDrawer";
import { AssetHierarchyView } from "@/features/assets/components/AssetHierarchyView";
import { useAssets } from "@/features/assets/hooks/useAssets";
import { parseAssetStatus, parseAssetCriticality } from "@/features/assets/assetFilters";
import { useCategories } from "@/features/categories/hooks/useCategories";
import { useLocations } from "@/features/locations/hooks/useLocations";
import { ErrorState } from "@/components/states/ErrorState";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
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

  // Server-side filters from the URL; unknown values are dropped (see assetFilters.ts)
  const statusFilter = parseAssetStatus(searchParams.get("status"));
  const criticalityFilter = parseAssetCriticality(searchParams.get("criticality"));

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
    deleteAsset,
    isDeleting,
  } = useAssets({
    search: urlSearch || undefined,
    status: statusFilter,
    criticality: criticalityFilter,
    page,
    pageSize,
  });

  const { categories } = useCategories();
  const { locations } = useLocations();

  // Asset edit dialog state
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingAsset, setEditingAsset] = useState<Asset | null>(null);

  // Deletion state
  const [deletingAsset, setDeletingAsset] = useState<Asset | null>(null);

  // Asset detail drawer state
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selectedAsset, setSelectedAsset] = useState<Asset | null>(null);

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

  const hasActiveFilters = Boolean(searchInput.trim() || statusFilter || criticalityFilter);

  const handleResetFilters = () => {
    setSearchInput("");
    updateQueryParams({ search: null, status: null, criticality: null, page: 1 });
  };

  // Status filter options — must match real backend enum values
  const filters: ToolbarFilterConfig[] = [
    {
      id: "status",
      label: "Status",
      value: statusFilter ?? "all",
      options: [
        { label: "All", value: "all" },
        { label: "Online", value: "online" },
        { label: "Offline (planned)", value: "offline_planned" },
        { label: "Offline (unplanned)", value: "offline_unplanned" },
        { label: "Decommissioned", value: "decommissioned" },
      ],
      onChange: (val) => updateQueryParams({ status: val, page: 1 }),
    },
    {
      id: "criticality",
      label: "Criticality",
      value: criticalityFilter ?? "all",
      options: [
        { label: "All", value: "all" },
        { label: "High", value: "high" },
        { label: "Medium", value: "medium" },
        { label: "Low", value: "low" },
      ],
      onChange: (val) => updateQueryParams({ criticality: val, page: 1 }),
    },
  ];

  return (
    <PageShell>
      {/* Action Header */}
      <PageHeader
        title="Assets"
        subtitle="Register and monitor machinery, systems, and production equipment"
        actions={
          <div className="flex items-center rounded-full border border-border overflow-hidden p-0.5 bg-card">
            <button
              type="button"
              onClick={() => setViewMode("list")}
              className={`flex items-center gap-1 px-3 h-8 text-xs rounded-full transition-colors ${
                viewMode === "list"
                  ? "bg-primary text-primary-foreground font-medium"
                  : "text-muted-foreground hover:text-foreground"
              }`}
              aria-pressed={viewMode === "list"}
            >
              <List className="h-3.5 w-3.5" />
              List
            </button>
            <button
              type="button"
              onClick={() => setViewMode("hierarchy")}
              className={`flex items-center gap-1 px-3 h-8 text-xs rounded-full transition-colors ${
                viewMode === "hierarchy"
                  ? "bg-primary text-primary-foreground font-medium"
                  : "text-muted-foreground hover:text-foreground"
              }`}
              aria-pressed={viewMode === "hierarchy"}
            >
              <GitBranch className="h-3.5 w-3.5" />
              Tree
            </button>
          </div>
        }
        primaryAction={{
          label: "New asset",
          onClick: handleOpenCreate,
        }}
      />

      {/* Toolbar */}
      <Toolbar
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
        ) : !isAssetsLoading && assets.length === 0 && !hasActiveFilters ? (
          <EmptyState
            icon={Boxes}
            title="No assets registered yet"
            description="Register machines, HVAC units, and equipment to track preventive maintenance schedules and downtime."
            actionLabel="New asset"
            onAction={handleOpenCreate}
          />
        ) : !isAssetsLoading && assets.length === 0 ? (
          <EmptyState
            isFiltered
            title="No results"
            description="No equipment matches your current search and filter criteria."
            actionLabel="Clear filters"
            onAction={handleResetFilters}
          />
        ) : (
          <>
            <AssetsTable
              assets={assets}
              isLoading={isAssetsLoading}
              onEdit={handleOpenEdit}
              onDelete={(asset) => setDeletingAsset(asset)}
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
    </PageShell>
  );
}

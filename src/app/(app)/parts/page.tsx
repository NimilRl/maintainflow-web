/**
 * @file page.tsx
 * @description Parts inventory page with live backend data, stock tracking, and low-stock filtering.
 * Reuses the DataTable/FilterBar/Dialog architecture with Calm Precision styling,
 * a one-click low-stock toggle, 4 states, and zero 'any'.
 */
"use client";

import React, { useState, useMemo } from "react";
import { Plus, Package, FilterX, AlertTriangle, ArrowRightLeft, List, Receipt } from "lucide-react";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { FilterBar } from "@/components/shared/FilterBar";
import { Pagination } from "@/components/shared/Pagination";
import { useUrlPagination, useStepBackFromEmptyPage } from "@/hooks/useUrlPagination";
import { PartsTable } from "@/features/parts/components/PartsTable";
import { PartDialog } from "@/features/parts/components/PartDialog";
import { TransferDialog } from "@/features/inventory/components/TransferDialog";
import { useParts } from "@/features/parts/hooks/useParts";
import { useInventory } from "@/features/inventory/hooks/useInventory";
import { useLocations } from "@/features/locations/hooks/useLocations";
import { EmptyState } from "@/components/states/EmptyState";
import { ErrorState } from "@/components/states/ErrorState";
import { cn } from "@/lib/utils";
import type { Part, PartFormValues } from "@/features/parts/types";
import type { TransferInventoryDto } from "@/lib/api/generated/model";

export default function PartsPage() {
  const { page, pageSize, setPage, setPageSize } = useUrlPagination();

  // Low stock query filter state
  const [lowStockOnly, setLowStockOnly] = useState(false);

  // Search filter query state
  const [searchQuery, setSearchQuery] = useState("");

  // Dialog state for create / edit
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingPart, setEditingPart] = useState<Part | null>(null);

  // View tab
  const [activeTab, setActiveTab] = useState<"parts" | "transactions">("parts");
  const [transferOpen, setTransferOpen] = useState(false);

  // Inventory hook for transactions + transfer
  const { transactions, isLoadingTransactions, transferInventory, isTransferring } = useInventory();
  const { locations } = useLocations();

  // Live query from backend
  const {
    parts,
    total,
    lowStockTotal,
    lowStockIsLowerBound,
    isLoading,
    isError,
    error,
    refetch,
    createPart,
    isCreating,
    updatePart,
    isUpdating,
  } = useParts({ lowStockOnly, page, pageSize });
  useStepBackFromEmptyPage(page, parts.length, isLoading, setPage);

  // Exact server count (meta.total), not a count of the rows on this page
  const lowStockCount = lowStockTotal;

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
    setPage(1);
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

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setTransferOpen(true)}
            className="gap-1.5 h-8 text-xs"
          >
            <ArrowRightLeft className="w-3.5 h-3.5" />
            Transfer
          </Button>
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
      </div>

      {/* Tab selector */}
      <div className="flex items-center gap-1 border-b border-border pb-0">
        {(["parts", "transactions"] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setActiveTab(tab)}
            className={cn(
              "flex items-center gap-1.5 px-3 pb-2 text-xs font-medium border-b-2 transition-colors capitalize",
              activeTab === tab
                ? "border-primary text-primary"
                : "border-transparent text-muted-foreground hover:text-foreground"
            )}
          >
            {tab === "parts" ? <List className="h-3.5 w-3.5" /> : <Receipt className="h-3.5 w-3.5" />}
            {tab === "parts" ? "Parts" : "Transactions"}
          </button>
        ))}
      </div>

      {/* Filter Toolbar: Search Bar + Low Stock Chip — parts tab only */}
      {activeTab === "parts" && <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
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
          onClick={() => {
            setLowStockOnly((prev) => !prev);
            setPage(1);
          }}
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
              {lowStockIsLowerBound ? `${lowStockCount}+` : lowStockCount}
            </span>
          )}
        </Button>
      </div>}

      {/* Main Content Area: 4 States — parts tab only */}
      {activeTab === "parts" && (isError ? (
        <ErrorState
          title="Failed to load parts inventory"
          message={
            error instanceof Error
              ? error.message
              : "Unable to retrieve parts from the server. Please check your connection."
          }
          onRetry={() => refetch()}
        />
      ) : !isLoading && parts.length === 0 && page === 1 ? (
        lowStockOnly ? (
          // Filtered by Low Stock Only returned 0 items
          <EmptyState
            icon={Package}
            title="All parts well stocked"
            description="No parts currently fall below their configured minimum quantity threshold."
            actionLabel="Show all parts"
            onAction={() => {
              setLowStockOnly(false);
              setPage(1);
            }}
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
        <>
          <PartsTable
            parts={filteredParts}
            isLoading={isLoading}
            onEdit={handleOpenEdit}
          />
          {total > 0 && (
            <Pagination
              total={total}
              page={page}
              pageSize={pageSize}
              onPageChange={setPage}
              onPageSizeChange={setPageSize}
            />
          )}
        </>
      ))}

      {/* Create / Edit Dialog */}
      <PartDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        part={editingPart}
        onSubmit={handleFormSubmit}
        isSubmitting={isCreating || isUpdating}
      />

      {/* Transfer dialog */}
      <TransferDialog
        open={transferOpen}
        onOpenChange={setTransferOpen}
        parts={parts.map((p) => ({ id: p.id, name: p.name }))}
        locations={locations.map((l) => ({ id: l.id, name: l.name }))}
        onSubmit={async (dto: TransferInventoryDto) => {
          await transferInventory(dto);
          setTransferOpen(false);
        }}
        isSubmitting={isTransferring}
      />

      {/* Transactions tab */}
      {activeTab === "transactions" && (
        <div className="space-y-3">
          {isLoadingTransactions ? (
            <div className="space-y-2">
              {[1, 2, 3].map((n) => <Skeleton key={n} className="h-12 w-full rounded-md" />)}
            </div>
          ) : (transactions as unknown[]).length === 0 ? (
            <EmptyState
              icon={Receipt}
              title="No transactions yet"
              description="Inventory adjustments, transfers, and consumption will appear here."
            />
          ) : (
            <div className="divide-y divide-border/60 rounded-lg border border-border bg-card overflow-hidden">
              {(transactions as Record<string, unknown>[]).map((tx, i) => (
                <div key={(tx.id as string) ?? i} className="flex items-center justify-between px-4 py-2.5 text-xs">
                  <div className="space-y-0.5 min-w-0">
                    <p className="font-medium truncate capitalize">
                      {String(tx.type ?? "transaction").replace(/_/g, " ")}
                    </p>
                    {tx.notes != null && <p className="text-muted-foreground truncate">{String(tx.notes)}</p>}
                  </div>
                  <div className="text-right shrink-0 ml-4 space-y-0.5">
                    <p className={cn("font-mono font-semibold tabular-nums", Number(tx.quantity) >= 0 ? "text-success" : "text-danger")}>
                      {Number(tx.quantity) >= 0 ? "+" : ""}{String(tx.quantity)}
                    </p>
                    {tx.createdAt != null && (
                      <p className="text-muted-foreground font-mono text-[10px]">
                        {format(new Date(tx.createdAt as string), "MMM d, h:mm a")}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * @file page.tsx
 * @description Vendors management page adhering to rules.md, docs/architecture/API_CONTRACT.md, and design.md.
 * Reuses the DataTable/FilterBar/Dialog pattern with live CRUD operations, 4 states,
 * phone formatting, and Industrial Precision styling (emerald CTA, font-mono numbers).
 */
"use client";

import React, { useState, useMemo } from "react";
import { Plus, Building2, FilterX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FilterBar } from "@/components/shared/FilterBar";
import { Pagination } from "@/components/shared/Pagination";
import { useUrlPagination, useStepBackFromEmptyPage } from "@/hooks/useUrlPagination";
import { VendorsTable } from "@/features/vendors/components/VendorsTable";
import { VendorDialog } from "@/features/vendors/components/VendorDialog";
import { useVendors } from "@/features/vendors/hooks/useVendors";
import { EmptyState } from "@/components/states/EmptyState";
import { ErrorState } from "@/components/states/ErrorState";
import type { Vendor, VendorFormValues } from "@/features/vendors/types";

export default function VendorsPage() {
  const { page, pageSize, setPage, setPageSize } = useUrlPagination();
  const {
    vendors,
    total,
    isLoading,
    isError,
    error,
    refetch,
    createVendor,
    isCreating,
    updateVendor,
    isUpdating,
  } = useVendors({ page, pageSize });
  useStepBackFromEmptyPage(page, vendors.length, isLoading, setPage);

  // Search filter state
  const [searchQuery, setSearchQuery] = useState("");

  // Dialog state for create / edit
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingVendor, setEditingVendor] = useState<Vendor | null>(null);

  // Filter vendors client-side by search query
  const filteredVendors = useMemo(() => {
    if (!searchQuery.trim()) return vendors;
    const q = searchQuery.toLowerCase().trim();
    return vendors.filter(
      (vendor) =>
        vendor.name.toLowerCase().includes(q) ||
        (vendor.contact && vendor.contact.toLowerCase().includes(q)) ||
        (vendor.email && vendor.email.toLowerCase().includes(q)) ||
        (vendor.phone && vendor.phone.includes(q))
    );
  }, [vendors, searchQuery]);

  const handleOpenCreate = () => {
    setEditingVendor(null);
    setDialogOpen(true);
  };

  const handleOpenEdit = (vendor: Vendor) => {
    setEditingVendor(vendor);
    setDialogOpen(true);
  };

  const handleFormSubmit = async (values: VendorFormValues) => {
    const cleanPayload = {
      name: values.name.trim(),
      contact: values.contact?.trim() || undefined,
      email: values.email?.trim() || undefined,
      phone: values.phone?.trim() || undefined,
    };

    if (editingVendor) {
      await updateVendor(editingVendor.id, cleanPayload);
    } else {
      await createVendor(cleanPayload);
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
            Vendors
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Manage parts suppliers, service contractors, and equipment vendors
          </p>
        </div>

        <Button
          variant="default"
          size="sm"
          onClick={handleOpenCreate}
          className="gap-1.5 cursor-pointer font-semibold shadow-xs"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>New vendor</span>
        </Button>
      </div>

      {/* Filter Bar */}
      <FilterBar
        searchValue={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder="Search vendors by name, contact, email, or phone..."
        hasActiveFilters={hasSearch}
        onResetAll={() => setSearchQuery("")}
      />

      {/* Main Content Area: 4 States */}
      {isError ? (
        <ErrorState
          title="Failed to load vendors"
          message={
            error instanceof Error
              ? error.message
              : "Unable to retrieve vendors from the server. Please check your connection."
          }
          onRetry={() => refetch()}
        />
      ) : !isLoading && vendors.length === 0 && page === 1 ? (
        // Completely Empty State
        <EmptyState
          icon={Building2}
          title="No vendors yet"
          description="Vendors provide replacement parts and specialized service for your assets and work orders."
          actionLabel="New vendor"
          onAction={handleOpenCreate}
        />
      ) : !isLoading && filteredVendors.length === 0 ? (
        // Filtered Empty State (search returned 0 results)
        <EmptyState
          icon={FilterX}
          title="No matching vendors"
          description={`No vendors match your search "${searchQuery}". Try a different keyword.`}
          actionLabel="Reset search"
          onAction={() => setSearchQuery("")}
        />
      ) : (
        // Table View with Skeleton Loading support
        <VendorsTable
          vendors={filteredVendors}
          isLoading={isLoading}
          onEdit={handleOpenEdit}
        />
      )}

      {total > 0 && (
        <Pagination
          total={total}
          page={page}
          pageSize={pageSize}
          onPageChange={setPage}
          onPageSizeChange={setPageSize}
        />
      )}

      {/* Create / Edit Dialog */}
      <VendorDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        vendor={editingVendor}
        onSubmit={handleFormSubmit}
        isSubmitting={isCreating || isUpdating}
      />
    </div>
  );
}

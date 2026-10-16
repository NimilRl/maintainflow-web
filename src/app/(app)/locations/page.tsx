/**
 * @file page.tsx
 * @description Locations management screen.
 * Reuses the Session-5 DataTable and FilterBar patterns with live CRUD operations,
 * hierarchical parent mapping, optimistic updates, and modal creation/editing.
 */
"use client";

import React, { useState, useMemo } from "react";
import { Plus, MapPin, FilterX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FilterBar } from "@/components/shared/FilterBar";
import { LocationsTable } from "@/features/locations/components/LocationsTable";
import { LocationDialog } from "@/features/locations/components/LocationDialog";
import { useLocations } from "@/features/locations/hooks/useLocations";
import { EmptyState } from "@/components/states/EmptyState";
import { ErrorState } from "@/components/states/ErrorState";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import type { Location, LocationFormValues } from "@/features/locations/types";

export default function LocationsPage() {
  const {
    locations,
    isLoading,
    isError,
    error,
    refetch,
    createLocation,
    isCreating,
    updateLocation,
    isUpdating,
    deleteLocation,
    isDeleting,
  } = useLocations();

  // Search filter state
  const [searchQuery, setSearchQuery] = useState("");

  // Dialog state for create / edit
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingLocation, setEditingLocation] = useState<Location | null>(null);

  // Deletion state
  const [deletingLocation, setDeletingLocation] = useState<Location | null>(null);

  // Filter locations client-side by search query
  const filteredLocations = useMemo(() => {
    if (!searchQuery.trim()) return locations;
    const q = searchQuery.toLowerCase().trim();
    return locations.filter(
      (loc) =>
        loc.name.toLowerCase().includes(q) ||
        (loc.address && loc.address.toLowerCase().includes(q)) ||
        (loc.parent?.name && loc.parent.name.toLowerCase().includes(q)) ||
        (loc.description && loc.description.toLowerCase().includes(q))
    );
  }, [locations, searchQuery]);

  const handleOpenCreate = () => {
    setEditingLocation(null);
    setDialogOpen(true);
  };

  const handleOpenEdit = (location: Location) => {
    setEditingLocation(location);
    setDialogOpen(true);
  };

  const handleOpenDelete = (location: Location) => {
    setDeletingLocation(location);
  };

  const handleFormSubmit = async (values: LocationFormValues) => {
    if (editingLocation) {
      await updateLocation(editingLocation.id, {
        name: values.name,
        parentLocationId: values.parentLocationId || undefined,
        address: values.address || undefined,
        description: values.description || undefined,
      });
    } else {
      await createLocation({
        name: values.name,
        parentLocationId: values.parentLocationId || undefined,
        address: values.address || undefined,
        description: values.description || undefined,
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
            Locations
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Organize physical facilities, buildings, lines, and storage zones
          </p>
        </div>

        <Button
          variant="default"
          size="sm"
          onClick={handleOpenCreate}
          className="gap-1.5 cursor-pointer font-semibold shadow-xs"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>New location</span>
        </Button>
      </div>

      {/* Filter Bar */}
      <FilterBar
        searchValue={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder="Search locations by name, address, or parent..."
        hasActiveFilters={hasSearch}
        onResetAll={() => setSearchQuery("")}
      />

      {/* Main Content Area: 4 States */}
      {isError ? (
        <ErrorState
          title="Failed to load locations"
          message={
            error instanceof Error
              ? error.message
              : "Unable to retrieve locations from the server. Please check your connection."
          }
          onRetry={() => refetch()}
        />
      ) : !isLoading && locations.length === 0 ? (
        // Completely Empty State (no locations in facility)
        <EmptyState
          icon={MapPin}
          title="No locations configured"
          description="Create physical spaces to track where equipment, work orders, and parts are assigned."
          actionLabel="New location"
          onAction={handleOpenCreate}
        />
      ) : !isLoading && filteredLocations.length === 0 ? (
        // Filtered Empty State (search returned 0 results)
        <EmptyState
          icon={FilterX}
          title="No matching locations"
          description={`No locations match your search "${searchQuery}". Try a different keyword.`}
          actionLabel="Reset search"
          onAction={() => setSearchQuery("")}
        />
      ) : (
        // Table View with Skeleton Loading support
        <LocationsTable
          locations={filteredLocations}
          isLoading={isLoading}
          onEdit={handleOpenEdit}
          onDelete={handleOpenDelete}
        />
      )}

      {/* Create / Edit Modal Dialog */}
      <LocationDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        location={editingLocation}
        existingLocations={locations}
        onSubmit={handleFormSubmit}
        isSubmitting={isCreating || isUpdating}
      />

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        isOpen={Boolean(deletingLocation)}
        onOpenChange={(open) => {
          if (!open) setDeletingLocation(null);
        }}
        title="Delete Location"
        description={
          <span>
            Are you sure you want to delete{" "}
            <strong className="font-semibold text-foreground">
              {deletingLocation?.name}
            </strong>
            ? This action cannot be undone.
          </span>
        }
        confirmText="Delete location"
        onConfirm={async () => {
          if (deletingLocation) {
            await deleteLocation(deletingLocation.id);
            setDeletingLocation(null);
          }
        }}
        isLoading={isDeleting}
      />
    </div>
  );
}

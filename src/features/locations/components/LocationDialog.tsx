/**
 * @file LocationDialog.tsx
 * @description Modal dialog wrapping LocationForm for creating or editing locations.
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
import { LocationForm } from "./LocationForm";
import type { Location, LocationFormValues } from "../types";

export interface LocationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  location?: Location | null;
  existingLocations?: Location[];
  onSubmit: (values: LocationFormValues) => Promise<void> | void;
  isSubmitting?: boolean;
}

export function LocationDialog({
  open,
  onOpenChange,
  location,
  existingLocations = [],
  onSubmit,
  isSubmitting = false,
}: LocationDialogProps) {
  const isEditing = Boolean(location);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? "Edit location" : "New location"}
          </DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Update location details, physical address, and hierarchy."
              : "Define a physical facility, building, room, or production zone."}
          </DialogDescription>
        </DialogHeader>

        <div className="pt-1">
          <LocationForm
            initialValues={
              location
                ? {
                    name: location.name,
                    parentLocationId: location.parentLocationId || "",
                    address: location.address || "",
                    description: location.description || "",
                  }
                : undefined
            }
            existingLocations={existingLocations}
            currentLocationId={location?.id}
            onSubmit={onSubmit}
            onCancel={() => onOpenChange(false)}
            isSubmitting={isSubmitting}
            submitLabel={isEditing ? "Update location" : "Create location"}
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default LocationDialog;

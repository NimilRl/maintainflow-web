/**
 * @file AssetDetailDrawer.tsx
 * @description Slide-over panel showing asset details, operational status actions, and history.
 * Opens when a row is clicked in the Assets table.
 *
 * Session 36 Refinements:
 * - Desktop width expanded to 500px (480–520px target)
 * - Clear header hierarchy: Title, tag pill, status badge, grouped actions (Change status, Edit)
 * - Clean 2-column metadata overview (no card-inside-card clutter)
 * - Removed floating bottom Edit button
 * - Preserves all Session 35 behavior, callbacks, and status transitions
 */
"use client";

import React, { useState } from "react";
import { format } from "date-fns";
import { Edit2, RefreshCcw, Trash2 } from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { AssetStatusBadge } from "./AssetStatusBadge";
import { CriticalityBadge } from "./CriticalityBadge";
import { AssetStatusDialog } from "./AssetStatusDialog";
import { AssetHistoryPanel } from "./AssetHistoryPanel";
import { AttachmentsPanel } from "@/features/attachments/components/AttachmentsPanel";
import { AssetDowntimePanel } from "./AssetDowntimePanel";
import type { Asset } from "../types";

export interface AssetDetailDrawerProps {
  asset: Asset | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onEdit: (asset: Asset) => void;
  onDelete?: (asset: Asset) => void;
  onStatusChanged?: (updatedAsset: Asset) => void;
}

export function AssetDetailDrawer({
  asset,
  open,
  onOpenChange,
  onEdit,
  onDelete,
  onStatusChanged,
}: AssetDetailDrawerProps) {
  const [statusDialogOpen, setStatusDialogOpen] = useState(false);

  if (!asset) return null;

  const handleStatusSuccess = (updated: Asset) => {
    onStatusChanged?.(updated);
  };

  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent
          side="right"
          className="data-[side=right]:w-full data-[side=right]:max-w-full sm:data-[side=right]:w-[500px] sm:data-[side=right]:max-w-[500px] overflow-y-auto p-6 space-y-6"
        >
          {/* Header section */}
          <SheetHeader className="p-0 space-y-3.5">
            <div className="pr-8">
              <SheetTitle className="text-lg font-bold tracking-tight text-foreground leading-snug">
                {asset.name}
              </SheetTitle>
              <SheetDescription className="sr-only">
                Asset details, specifications, and operational timeline for {asset.name}
              </SheetDescription>
              <div className="mt-2 flex items-center gap-2 flex-wrap">
                <span className="font-mono tabular-nums text-xs font-medium text-muted-foreground bg-muted px-2 py-0.5 rounded border border-border/50">
                  {asset.assetTag}
                </span>
                <AssetStatusBadge status={asset.status} />
              </div>
            </div>

            {/* Actions visually grouped near the header */}
            <div className="flex items-center gap-2 pt-0.5 flex-wrap">
              <Button
                variant="default"
                size="sm"
                className="h-8 gap-1.5 text-xs font-medium cursor-pointer"
                onClick={() => setStatusDialogOpen(true)}
                aria-label={`Change status of ${asset.name}`}
              >
                <RefreshCcw className="w-3.5 h-3.5" aria-hidden="true" />
                Change status
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => onEdit(asset)}
                className="h-8 gap-1.5 text-xs font-medium cursor-pointer"
                aria-label={`Edit ${asset.name}`}
              >
                <Edit2 className="w-3.5 h-3.5" aria-hidden="true" />
                Edit asset
              </Button>
              {onDelete && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    onOpenChange(false);
                    onDelete(asset);
                  }}
                  className="h-8 gap-1.5 text-xs font-medium text-destructive hover:bg-destructive/10 hover:text-destructive cursor-pointer"
                  aria-label={`Delete ${asset.name}`}
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  Delete
                </Button>
              )}
            </div>
          </SheetHeader>

          <Separator />

          {/* Overview Section — calm 2-column metadata layout */}
          <div className="space-y-3">
            <h3 className="text-xs font-semibold text-muted-foreground">
              Overview
            </h3>
            <div className="grid grid-cols-2 gap-x-4 gap-y-3.5 text-xs">
              <div>
                <span className="block text-[11px] text-muted-foreground font-medium">Criticality</span>
                <div className="mt-1">
                  <CriticalityBadge criticality={asset.criticality} />
                </div>
              </div>
              {asset.location && (
                <div>
                  <span className="block text-[11px] text-muted-foreground font-medium">Location</span>
                  <span className="mt-1 block text-xs font-medium text-foreground truncate" title={asset.location.name}>
                    {asset.location.name}
                  </span>
                </div>
              )}
              {asset.category && (
                <div>
                  <span className="block text-[11px] text-muted-foreground font-medium">Category</span>
                  <span className="mt-1 block text-xs font-medium text-foreground truncate" title={asset.category}>
                    {asset.category}
                  </span>
                </div>
              )}
              {asset.manufacturer && (
                <div>
                  <span className="block text-[11px] text-muted-foreground font-medium">Manufacturer</span>
                  <span className="mt-1 block text-xs font-medium text-foreground truncate" title={asset.manufacturer}>
                    {asset.manufacturer}
                  </span>
                </div>
              )}
              {asset.model && (
                <div>
                  <span className="block text-[11px] text-muted-foreground font-medium">Model</span>
                  <span className="mt-1 block text-xs font-medium text-foreground truncate" title={asset.model}>
                    {asset.model}
                  </span>
                </div>
              )}
              {asset.serialNumber && (
                <div>
                  <span className="block text-[11px] text-muted-foreground font-medium">Serial number</span>
                  <span className="mt-1 block text-xs font-mono tabular-nums text-foreground truncate" title={asset.serialNumber}>
                    {asset.serialNumber}
                  </span>
                </div>
              )}
              {asset.createdAt && (
                <div>
                  <span className="block text-[11px] text-muted-foreground font-medium">Created</span>
                  <span className="mt-1 block text-xs font-mono tabular-nums text-muted-foreground">
                    {format(new Date(asset.createdAt), "MMM d, yyyy")}
                  </span>
                </div>
              )}
            </div>
          </div>

          <Separator />

          {/* Status History Section */}
          <AssetHistoryPanel assetId={asset.id} />

          <Separator />

          {/* Downtime logging */}
          <AssetDowntimePanel assetId={asset.id} />

          <Separator />

          {/* Photos and files */}
          <AttachmentsPanel ownerType="asset" ownerId={asset.id} variant="flat" />
        </SheetContent>
      </Sheet>

      {/* Status change dialog */}
      <AssetStatusDialog
        open={statusDialogOpen}
        onOpenChange={setStatusDialogOpen}
        asset={asset}
        onSuccess={handleStatusSuccess}
      />
    </>
  );
}

export default AssetDetailDrawer;

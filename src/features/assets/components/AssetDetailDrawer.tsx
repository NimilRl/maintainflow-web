/**
 * @file AssetDetailDrawer.tsx
 * @description Slide-over panel showing asset details, status change action, and history.
 * Opens when a row is clicked in the Assets table.
 *
 * Contains:
 *   - Asset name, tag, criticality, location summary
 *   - Current status badge + "Change status" button
 *   - AssetStatusDialog (inline, opened on button click)
 *   - AssetHistoryPanel (status timeline below)
 *   - Edit button (opens existing AssetDialog)
 *
 * Uses Sheet (shadcn slide-over) for a non-blocking context panel.
 * Does NOT duplicate the full edit form — delegates to AssetDialog.
 */
"use client";

import React, { useState } from "react";
import { format } from "date-fns";
import { Edit2, RefreshCcw, Boxes, MapPin, Tag } from "lucide-react";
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
import type { Asset } from "../types";

export interface AssetDetailDrawerProps {
  asset: Asset | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onEdit: (asset: Asset) => void;
  onStatusChanged?: (updatedAsset: Asset) => void;
}

function DetailRow({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ElementType;
  label: string;
  value: React.ReactNode;
}) {
  return (
    <div className="flex items-start gap-2.5">
      <Icon className="w-3.5 h-3.5 mt-0.5 text-muted-foreground shrink-0" aria-hidden="true" />
      <div className="flex flex-col gap-0.5 min-w-0">
        <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-medium">
          {label}
        </span>
        <span className="text-sm text-foreground">{value}</span>
      </div>
    </div>
  );
}

export function AssetDetailDrawer({
  asset,
  open,
  onOpenChange,
  onEdit,
  onStatusChanged,
}: AssetDetailDrawerProps) {
  const [statusDialogOpen, setStatusDialogOpen] = useState(false);

  if (!asset) return null;

  const handleStatusSuccess = (updated: Asset) => {
    onStatusChanged?.(updated);
    // Dialog closes itself; parent will update via cache invalidation
  };

  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent
          side="right"
          className="w-full sm:max-w-md overflow-y-auto"
        >
          <SheetHeader className="pb-4">
            <div className="flex items-start gap-3">
              <Boxes
                className="w-5 h-5 text-primary mt-0.5 shrink-0"
                aria-hidden="true"
              />
              <div className="flex-1 min-w-0">
                <SheetTitle className="text-base font-bold leading-snug">
                  {asset.name}
                </SheetTitle>
                <SheetDescription className="font-mono tabular-nums text-xs text-muted-foreground mt-0.5">
                  {asset.assetTag}
                </SheetDescription>
              </div>
            </div>
          </SheetHeader>

          <div className="space-y-5">
            {/* Status + action */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground font-medium">
                  Status
                </span>
                <AssetStatusBadge status={asset.status} />
              </div>
              <Button
                variant="outline"
                size="sm"
                className="h-7 text-xs gap-1.5"
                onClick={() => setStatusDialogOpen(true)}
                aria-label={`Change status of ${asset.name}`}
              >
                <RefreshCcw className="w-3.5 h-3.5" aria-hidden="true" />
                Change status
              </Button>
            </div>

            {/* Details */}
            <div className="space-y-3">
              <DetailRow
                icon={Tag}
                label="Criticality"
                value={<CriticalityBadge criticality={asset.criticality} />}
              />
              {asset.location && (
                <DetailRow
                  icon={MapPin}
                  label="Location"
                  value={asset.location.name}
                />
              )}
              {asset.manufacturer && (
                <DetailRow
                  icon={Boxes}
                  label="Manufacturer"
                  value={asset.manufacturer}
                />
              )}
              {asset.model && (
                <DetailRow
                  icon={Boxes}
                  label="Model"
                  value={asset.model}
                />
              )}
              {asset.serialNumber && (
                <DetailRow
                  icon={Tag}
                  label="Serial number"
                  value={
                    <span className="font-mono tabular-nums text-xs">
                      {asset.serialNumber}
                    </span>
                  }
                />
              )}
              {asset.createdAt && (
                <DetailRow
                  icon={Tag}
                  label="Created"
                  value={
                    <span className="font-mono tabular-nums text-xs text-muted-foreground">
                      {format(new Date(asset.createdAt), "MMM d, yyyy")}
                    </span>
                  }
                />
              )}
            </div>

            <Separator />

            {/* Status history */}
            <AssetHistoryPanel assetId={asset.id} />

            <Separator />

            {/* Edit action */}
            <div className="flex justify-end">
              <Button
                variant="outline"
                size="sm"
                onClick={() => onEdit(asset)}
                className="gap-1.5 text-xs"
              >
                <Edit2 className="w-3.5 h-3.5" aria-hidden="true" />
                Edit asset
              </Button>
            </div>
          </div>
        </SheetContent>
      </Sheet>

      {/* Status change dialog (separate from the sheet so it renders above) */}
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

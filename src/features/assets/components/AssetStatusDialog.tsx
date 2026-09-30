/**
 * @file AssetStatusDialog.tsx
 * @description Modal dialog for changing an asset's operational status.
 *
 * Uses the real backend action: POST /api/v1/assets/{id}/status
 * DTO: { status: "online"|"offline_planned"|"offline_unplanned"|"decommissioned", reason: string (required) }
 *
 * Design:
 * - Radio group of valid target statuses (excludes the current status)
 * - Required reason text field (backend rejects if empty)
 * - No optimistic update: waits for server confirmation, then cache is invalidated
 * - Full keyboard navigation, WCAG AA
 */
"use client";

import React, { useState } from "react";
import { Loader2, ArrowRight } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { AssetStatusBadge } from "./AssetStatusBadge";
import { useAssetStatus } from "../hooks/useAssetStatus";
import type { Asset, AssetStatus } from "../types";
import { cn } from "@/lib/utils";

// All valid backend statuses in display order
const ALL_STATUSES: AssetStatus[] = [
  "online",
  "offline_planned",
  "offline_unplanned",
  "decommissioned",
];

// Human-readable descriptions for each target status (shown in radio option)
const STATUS_DESCRIPTIONS: Record<AssetStatus, string> = {
  online: "Asset is operational and available for use.",
  offline_planned: "Scheduled maintenance or planned downtime.",
  offline_unplanned: "Unexpected failure or emergency shutdown.",
  decommissioned: "Asset has been permanently retired from service.",
};

export interface AssetStatusDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  asset: Asset;
  onSuccess?: (updatedAsset: Asset) => void;
}

export function AssetStatusDialog({
  open,
  onOpenChange,
  asset,
  onSuccess,
}: AssetStatusDialogProps) {
  const { changeStatus, isPending, reset } = useAssetStatus(asset.id);

  const [selectedStatus, setSelectedStatus] = useState<AssetStatus | null>(null);
  const [reason, setReason] = useState("");
  const [reasonError, setReasonError] = useState("");

  // Reset form state when dialog closes
  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      setTimeout(() => {
        setSelectedStatus(null);
        setReason("");
        setReasonError("");
        reset();
      }, 150);
    }
    onOpenChange(nextOpen);
  };

  // Available targets are all statuses EXCEPT the current one
  const availableStatuses = ALL_STATUSES.filter((s) => s !== asset.status);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedStatus) return;

    if (!reason.trim()) {
      setReasonError("A reason is required for this status change.");
      return;
    }
    setReasonError("");

    try {
      const updated = await changeStatus({
        status: selectedStatus,
        reason: reason.trim(),
      });
      onSuccess?.(updated);
      handleOpenChange(false);
    } catch {
      // error toast is handled in the hook
    }
  };

  const canSubmit = selectedStatus !== null && reason.trim().length > 0 && !isPending;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md" aria-describedby="status-dialog-desc">
        <DialogHeader>
          <DialogTitle>Change asset status</DialogTitle>
          <DialogDescription id="status-dialog-desc">
            Change the operational status of {asset.name}.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-5 pt-1">
          {/* Current status */}
          <div className="flex items-center gap-2 text-sm">
            <span className="text-muted-foreground">Current:</span>
            <AssetStatusBadge status={asset.status} />
          </div>

          {/* Target status radio group */}
          <fieldset>
            <legend className="text-sm font-medium text-foreground mb-2.5">
              Select new status
            </legend>
            <div className="space-y-2" role="radiogroup">
              {availableStatuses.map((status) => {
                const isSelected = selectedStatus === status;
                return (
                  <label
                    key={status}
                    className={cn(
                      "flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-colors",
                      "hover:bg-muted/40 focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-1",
                      isSelected
                        ? "border-primary bg-primary/5"
                        : "border-border bg-card"
                    )}
                  >
                    <input
                      type="radio"
                      name="assetStatus"
                      value={status}
                      checked={isSelected}
                      onChange={() => setSelectedStatus(status)}
                      className="mt-0.5 accent-primary"
                      aria-describedby={`desc-${status}`}
                    />
                    <div className="flex-1 min-w-0">
                      <AssetStatusBadge status={status} />
                      <p
                        id={`desc-${status}`}
                        className="text-xs text-muted-foreground mt-1"
                      >
                        {STATUS_DESCRIPTIONS[status]}
                      </p>
                    </div>
                  </label>
                );
              })}
            </div>
          </fieldset>

          {/* Arrow summary when status is selected */}
          {selectedStatus && (
            <div
              className="flex items-center gap-2 text-xs text-muted-foreground py-1"
              aria-live="polite"
            >
              <AssetStatusBadge status={asset.status} />
              <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <AssetStatusBadge status={selectedStatus} />
            </div>
          )}

          {/* Reason field — required by backend */}
          <div className="space-y-1.5">
            <Label htmlFor="status-reason">
              Reason
              <span className="text-danger ml-0.5" aria-hidden="true">*</span>
            </Label>
            <Input
              id="status-reason"
              placeholder="Explain the reason for this status change…"
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
                if (e.target.value.trim()) setReasonError("");
              }}
              disabled={isPending}
              aria-required="true"
              aria-invalid={Boolean(reasonError)}
              aria-describedby={reasonError ? "reason-error" : undefined}
              className={cn(reasonError && "border-danger focus-visible:ring-danger")}
            />
            {reasonError && (
              <p id="reason-error" className="text-xs text-danger" role="alert">
                {reasonError}
              </p>
            )}
          </div>

          <DialogFooter className="gap-2 pt-1">
            <Button
              type="button"
              variant="ghost"
              onClick={() => handleOpenChange(false)}
              disabled={isPending}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="default"
              disabled={!canSubmit}
              className="min-w-[120px]"
            >
              {isPending ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 mr-2 animate-spin" aria-hidden="true" />
                  Updating…
                </>
              ) : (
                "Update status"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default AssetStatusDialog;

/**
 * @file PermissionsReviewDialog.tsx
 * @description Confirmation and review modal for batch permission changes.
 * Outlines added and removed permissions per role, flags self-lockout risks,
 * and allows the user to commit or cancel the update.
 */

"use client";

import React from "react";
import { PlusCircle, MinusCircle, AlertTriangle, ShieldCheck } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { PermissionCatalogueItem } from "../types";
import type { RoleDiffItem } from "../hooks/usePermissionsMatrix";

export interface PermissionsReviewDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  roleDiffs: RoleDiffItem[];
  catalogue: PermissionCatalogueItem[];
  onConfirm: () => Promise<void>;
  isSaving: boolean;
}

export function PermissionsReviewDialog({
  open,
  onOpenChange,
  roleDiffs,
  catalogue,
  onConfirm,
  isSaving,
}: PermissionsReviewDialogProps) {
  // Map of permission keys to descriptions
  const descriptionMap = React.useMemo(() => {
    const map = new Map<string, string>();
    for (const item of catalogue) {
      if (item.description) map.set(item.key, item.description);
    }
    return map;
  }, [catalogue]);

  const hasAccessWarning = roleDiffs.some((d) => d.wouldLoseAccess);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl max-h-[85vh] flex flex-col p-0 overflow-hidden">
        <DialogHeader className="p-6 pb-2">
          <div className="flex items-center gap-2">
            <span className="flex size-7 items-center justify-center rounded-md bg-primary/10 text-primary">
              <ShieldCheck className="size-4" />
            </span>
            <DialogTitle className="text-lg font-semibold">Review permission changes</DialogTitle>
          </div>
          <DialogDescription className="text-xs text-muted-foreground">
            Verify the permissions being granted and revoked before saving.
          </DialogDescription>
        </DialogHeader>

        {hasAccessWarning && (
          <div className="mx-6 p-3 rounded-lg bg-warning/10 border border-warning/30 flex items-start gap-2.5 text-xs text-warning">
            <AlertTriangle className="size-4 shrink-0 mt-0.5 text-warning" />
            <div>
              <p className="font-semibold">You may lose access to this page</p>
              <p className="text-warning/90 mt-0.5">
                Your role is custom and this update revokes its role management permissions.
              </p>
            </div>
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-6 py-3 space-y-4 scroll-thin">
          {roleDiffs.length === 0 ? (
            <p className="text-center text-sm text-muted-foreground py-6">
              No permission changes to review.
            </p>
          ) : (
            roleDiffs.map(({ role, diff, wouldLoseAccess }) => (
              <div
                key={role.id}
                className="rounded-lg border border-border bg-card p-3.5 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2 border-b border-border pb-2">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-sm text-foreground">{role.name}</span>
                    <Badge variant="outline" className="text-[10px] h-4 font-normal">
                      Custom
                    </Badge>
                  </div>
                  <span className="text-xs text-muted-foreground">
                    +{diff.granted.length} / -{diff.revoked.length}
                  </span>
                </div>

                {wouldLoseAccess && (
                  <p className="text-xs text-warning font-medium">
                    Warning: revoking roles.* permissions from your own role.
                  </p>
                )}

                {diff.granted.length > 0 && (
                  <div className="space-y-1">
                    <span className="text-[11px] font-semibold text-success uppercase tracking-wider">
                      Granted ({diff.granted.length})
                    </span>
                    <ul className="space-y-1 text-xs pl-1">
                      {diff.granted.map((key) => (
                        <li key={key} className="flex items-start gap-1.5 text-foreground/90">
                          <PlusCircle className="size-3.5 text-success shrink-0 mt-0.5" />
                          <div>
                            <span className="font-mono text-[11px] text-foreground font-medium">
                              {key}
                            </span>
                            {descriptionMap.get(key) && (
                              <span className="text-muted-foreground text-[11px] ml-1.5">
                                — {descriptionMap.get(key)}
                              </span>
                            )}
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {diff.revoked.length > 0 && (
                  <div className="space-y-1">
                    <span className="text-[11px] font-semibold text-danger uppercase tracking-wider">
                      Revoked ({diff.revoked.length})
                    </span>
                    <ul className="space-y-1 text-xs pl-1">
                      {diff.revoked.map((key) => (
                        <li key={key} className="flex items-start gap-1.5 text-foreground/90">
                          <MinusCircle className="size-3.5 text-danger shrink-0 mt-0.5" />
                          <div>
                            <span className="font-mono text-[11px] text-foreground font-medium">
                              {key}
                            </span>
                            {descriptionMap.get(key) && (
                              <span className="text-muted-foreground text-[11px] ml-1.5">
                                — {descriptionMap.get(key)}
                              </span>
                            )}
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ))
          )}
        </div>

        <DialogFooter className="p-4 border-t border-border bg-muted/20 flex items-center justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onOpenChange(false)}
            disabled={isSaving}
          >
            Cancel
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={onConfirm}
            disabled={isSaving || roleDiffs.length === 0}
          >
            {isSaving ? "Saving changes…" : "Confirm & save"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

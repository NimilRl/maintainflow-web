/**
 * @file UserAccessReviewDialog.tsx
 * @description Confirmation modal that lists granular site access changes (grants, updates, revocations)
 * before sequentially committing them to the backend API.
 * Adheres strictly to design tokens, dark mode, 44px touch targets, and a11y standards.
 */

"use client";

import React from "react";
import { ShieldCheck, ArrowRight, UserCheck, AlertCircle, Loader2 } from "lucide-react";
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
import type { SiteAccessChange } from "../permissionsPeopleRules";

export interface UserAccessReviewDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  userName: string;
  changes: readonly SiteAccessChange[];
  onConfirm: () => Promise<void>;
  isApplying: boolean;
  error?: string | null;
}

export function UserAccessReviewDialog({
  open,
  onOpenChange,
  userName,
  changes,
  onConfirm,
  isApplying,
  error,
}: UserAccessReviewDialogProps) {
  return (
    <Dialog open={open} onOpenChange={(val) => !isApplying && onOpenChange(val)}>
      <DialogContent className="sm:max-w-lg max-h-[85vh] flex flex-col p-0 overflow-hidden">
        <DialogHeader className="p-6 pb-3">
          <div className="flex items-center gap-2.5">
            <span className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <ShieldCheck className="size-4.5" />
            </span>
            <div>
              <DialogTitle className="text-base font-semibold">
                Review access changes
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                Target teammate: <strong className="text-foreground">{userName}</strong>
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto px-6 py-2 space-y-4">
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-xs text-destructive"
            >
              <AlertCircle className="size-4 shrink-0 mt-0.5" />
              <div className="flex-1 font-medium">{error}</div>
            </div>
          )}

          <div className="space-y-2">
            <p className="text-xs font-medium text-muted-foreground">
              {changes.length} {changes.length === 1 ? "change" : "changes"} to apply:
            </p>

            <div className="divide-y divide-border/60 rounded-lg border border-border bg-card/60 overflow-hidden">
              {changes.map((change) => {
                const isRevoke = change.type === "revoke";
                const isGrant = change.type === "grant";

                return (
                  <div
                    key={change.siteId}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 text-xs"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-semibold text-foreground truncate max-w-[180px]">
                        {change.siteName}
                      </span>
                      {isGrant && (
                        <Badge variant="outline" className="text-[10px] bg-primary/10 text-primary border-primary/20">
                          Grant
                        </Badge>
                      )}
                      {change.type === "update" && (
                        <Badge variant="outline" className="text-[10px] bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20">
                          Update
                        </Badge>
                      )}
                      {isRevoke && (
                        <Badge variant="destructive" className="text-[10px]">
                          Revoke
                        </Badge>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 text-xs tabular-nums text-muted-foreground font-mono">
                      <span>{change.oldRoleName || "No access"}</span>
                      <ArrowRight className="size-3 text-muted-foreground shrink-0" />
                      <span className={isRevoke ? "text-destructive font-semibold" : "text-foreground font-semibold"}>
                        {isRevoke ? "Revoke access" : (change as { roleName: string }).roleName}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <DialogFooter className="p-4 border-t border-border bg-muted/20 flex flex-row items-center justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={isApplying}
            onClick={() => onOpenChange(false)}
            className="min-h-[44px] px-4 text-xs cursor-pointer"
          >
            Back to edit
          </Button>
          <Button
            type="button"
            variant="default"
            disabled={isApplying}
            onClick={onConfirm}
            className="min-h-[44px] px-4 text-xs gap-1.5 cursor-pointer"
          >
            {isApplying ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                <span>Applying changes…</span>
              </>
            ) : (
              <>
                <UserCheck className="size-4" />
                <span>Apply changes</span>
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default UserAccessReviewDialog;

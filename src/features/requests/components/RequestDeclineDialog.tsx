/**
 * @file RequestDeclineDialog.tsx
 * @description Accessible confirmation dialog for declining a Work Request.
 * Allows the reviewer to capture decline notes sent to the backend.
 * Per rules.md §2: strictly typed, zero 'any'.
 */
"use client";

import React, { useState } from "react";
import { Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

export interface RequestDeclineDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  requestTitle?: string;
  onConfirm: (notes?: string) => Promise<void> | void;
  isSubmitting?: boolean;
}

export function RequestDeclineDialog({
  open,
  onOpenChange,
  requestTitle,
  onConfirm,
  isSubmitting = false,
}: RequestDeclineDialogProps) {
  const [notes, setNotes] = useState("");

  const handleDecline = async () => {
    await onConfirm(notes);
    setNotes("");
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Decline Work Request</DialogTitle>
          <DialogDescription>
            Are you sure you want to decline{" "}
            {requestTitle ? (
              <span className="font-medium text-foreground">
                &ldquo;{requestTitle}&rdquo;
              </span>
            ) : (
              "this work request"
            )}
            ? You can provide a reason for the requester below.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-1.5 pt-1">
          <label
            htmlFor="decline-notes"
            className="block text-xs font-medium text-foreground"
          >
            Reason for Declining (Optional)
          </label>
          <Textarea
            id="decline-notes"
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="e.g. Duplicate issue, covered under routine PM schedule, or insufficient information..."
            className="text-xs"
          />
        </div>

        <DialogFooter className="gap-2 sm:gap-0 pt-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onOpenChange(false)}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            size="sm"
            onClick={handleDecline}
            disabled={isSubmitting}
            className="gap-1.5"
          >
            {isSubmitting && (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            )}
            {isSubmitting ? "Declining…" : "Decline Request"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default RequestDeclineDialog;

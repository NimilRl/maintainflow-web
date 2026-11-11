/**
 * @file BulkPriorityDialog.tsx
 * @description Dialog to update priority across multiple selected work orders.
 */
"use client";

import React, { useState } from "react";
import { AlertCircle } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { PrototypePriority } from "../types";
import { usePrototypeStore } from "../store/prototypeStore";
import { WorkOrderPriorityBadge } from "./WorkOrderPriorityBadge";

export interface BulkPriorityDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedIds: string[];
  onComplete: () => void;
}

export function BulkPriorityDialog({
  open,
  onOpenChange,
  selectedIds,
  onComplete,
}: BulkPriorityDialogProps) {
  const { bulkUpdatePriority } = usePrototypeStore();
  const [priority, setPriority] = useState<PrototypePriority>("medium");

  const handleSave = () => {
    bulkUpdatePriority(selectedIds, priority);
    onOpenChange(false);
    onComplete();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md bg-card border-border">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <AlertCircle className="w-5 h-5 text-primary" />
            Update Priority for {selectedIds.length} Work Orders
          </DialogTitle>
          <DialogDescription>
            Choose the target priority level to apply across all selected work orders.
          </DialogDescription>
        </DialogHeader>

        <div className="py-4 space-y-3">
          <label className="text-xs font-medium text-foreground">Select New Priority</label>
          <Select
            value={priority}
            onValueChange={(val) => setPriority(val as PrototypePriority)}
          >
            <SelectTrigger className="h-10 text-sm bg-card border-border">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="critical">Critical</SelectItem>
              <SelectItem value="high">High</SelectItem>
              <SelectItem value="medium">Medium</SelectItem>
              <SelectItem value="low">Low</SelectItem>
            </SelectContent>
          </Select>

          <div className="flex items-center gap-2 pt-2">
            <span className="text-xs text-muted-foreground">Preview:</span>
            <WorkOrderPriorityBadge priority={priority} />
          </div>
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSave} className="bg-primary text-primary-foreground">
            Apply Priority
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}


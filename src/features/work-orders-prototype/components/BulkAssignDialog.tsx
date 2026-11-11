/**
 * @file BulkAssignDialog.tsx
 * @description Dialog to assign multiple selected work orders to technicians.
 */
"use client";

import React, { useState } from "react";
import { UserCheck } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { MOCK_TECHNICIANS } from "../mock-data";
import { usePrototypeStore } from "../store/prototypeStore";

export interface BulkAssignDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedIds: string[];
  onComplete: () => void;
}

export function BulkAssignDialog({
  open,
  onOpenChange,
  selectedIds,
  onComplete,
}: BulkAssignDialogProps) {
  const { bulkAssign } = usePrototypeStore();
  const [selectedTechs, setSelectedTechs] = useState<string[]>([]);

  const handleToggleTech = (techId: string) => {
    setSelectedTechs((prev) =>
      prev.includes(techId)
        ? prev.filter((id) => id !== techId)
        : [...prev, techId]
    );
  };

  const handleSave = () => {
    bulkAssign(selectedIds, selectedTechs);
    onOpenChange(false);
    onComplete();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md bg-card border-border">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <UserCheck className="w-5 h-5 text-primary" />
            Bulk Assign Technicians
          </DialogTitle>
          <DialogDescription>
            Assign {selectedIds.length} selected work orders to one or more maintenance technicians.
          </DialogDescription>
        </DialogHeader>

        <div className="py-3 space-y-2 max-h-[300px] overflow-y-auto">
          {MOCK_TECHNICIANS.map((tech) => {
            const isChecked = selectedTechs.includes(tech.id);
            return (
              <label
                key={tech.id}
                className="flex items-center gap-3 p-2.5 rounded-md border border-border hover:bg-muted/50 cursor-pointer select-none"
              >
                <Checkbox
                  checked={isChecked}
                  onCheckedChange={() => handleToggleTech(tech.id)}
                />
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium text-foreground">{tech.name}</div>
                  <div className="text-xs text-muted-foreground">
                    {tech.skills.slice(0, 2).join(", ")} • ${tech.hourlyRate}/hr
                  </div>
                </div>
              </label>
            );
          })}
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            onClick={handleSave}
            disabled={selectedTechs.length === 0}
            className="bg-primary text-primary-foreground"
          >
            Assign Technicians
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}


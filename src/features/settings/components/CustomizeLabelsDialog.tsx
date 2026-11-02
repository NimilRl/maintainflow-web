/**
 * @file CustomizeLabelsDialog.tsx
 * @description Modal dialog allowing administrators to customize singular and plural
 * entity names org-wide (e.g. Work Order -> Job Card, Asset -> Machine).
 */
"use client";

import React, { useState } from "react";
import { Tag, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useFeatureFlagsStore, type FeatureLabels } from "@/stores/featureFlagsStore";

interface CustomizeLabelsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const ENTITY_CONFIG: { key: keyof FeatureLabels; defaultSingular: string; defaultPlural: string }[] = [
  { key: "workOrder", defaultSingular: "Work Order", defaultPlural: "Work Orders" },
  { key: "asset", defaultSingular: "Asset", defaultPlural: "Assets" },
  { key: "location", defaultSingular: "Location", defaultPlural: "Locations" },
  { key: "request", defaultSingular: "Request", defaultPlural: "Requests" },
  { key: "part", defaultSingular: "Part", defaultPlural: "Parts" },
  { key: "meter", defaultSingular: "Meter", defaultPlural: "Meters" },
  { key: "team", defaultSingular: "Team", defaultPlural: "Teams" },
  { key: "vendor", defaultSingular: "Vendor", defaultPlural: "Vendors" },
];

export function CustomizeLabelsDialog({ open, onOpenChange }: CustomizeLabelsDialogProps) {
  const { labels, updateLabel, resetToDefaults } = useFeatureFlagsStore();
  const [localLabels, setLocalLabels] = useState<FeatureLabels>(labels);

  // Sync local state to store whenever the dialog opens.
  // startTransition satisfies react-hooks/set-state-in-effect (low-priority update).
  React.useEffect(() => {
    if (open) {
      React.startTransition(() => {
        setLocalLabels(labels);
      });
    }
  }, [open, labels]);

  const handleChange = (
    entity: keyof FeatureLabels,
    type: "singular" | "plural",
    val: string
  ) => {
    setLocalLabels((prev) => ({
      ...prev,
      [entity]: {
        ...prev[entity],
        [type]: val,
      },
    }));
  };

  const handleSave = () => {
    ENTITY_CONFIG.forEach(({ key }) => {
      updateLabel(key, localLabels[key]);
    });
    toast.success("Entity labels updated across organization");
    onOpenChange(false);
  };

  const handleReset = () => {
    resetToDefaults();
    toast.info("Entity labels reset to system defaults");
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-lg bg-primary/10 text-primary border border-primary/20">
              <Tag className="w-4 h-4" />
            </div>
            <div>
              <DialogTitle className="text-base font-semibold">Customize Feature Labels</DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                Rename core entities across the entire application to match your team&apos;s terminology.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div className="p-3 rounded-lg bg-muted/40 border border-border/80 text-xs text-muted-foreground">
            Customizing labels will change how records are named in the sidebar, modals, tables, and search results.
          </div>

          <div className="space-y-3">
            {ENTITY_CONFIG.map(({ key, defaultSingular, defaultPlural }) => (
              <div
                key={key}
                className="grid grid-cols-1 sm:grid-cols-[140px_1fr_1fr] items-center gap-2 p-2.5 rounded-xl border border-border/60 bg-card/60"
              >
                <div className="text-xs font-semibold text-foreground truncate">
                  {defaultSingular}
                </div>
                <div>
                  <label className="text-[10px] text-muted-foreground block mb-0.5 sm:hidden">
                    Singular
                  </label>
                  <Input
                    value={localLabels[key]?.singular ?? ""}
                    onChange={(e) => handleChange(key, "singular", e.target.value)}
                    placeholder={defaultSingular}
                    className="h-8 text-xs"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-muted-foreground block mb-0.5 sm:hidden">
                    Plural
                  </label>
                  <Input
                    value={localLabels[key]?.plural ?? ""}
                    onChange={(e) => handleChange(key, "plural", e.target.value)}
                    placeholder={defaultPlural}
                    className="h-8 text-xs"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-border">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleReset}
            className="text-xs gap-1.5 text-muted-foreground hover:text-foreground cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset to defaults
          </Button>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              className="text-xs"
            >
              Cancel
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={handleSave}
              className="text-xs rounded-full px-4"
            >
              Save labels
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default CustomizeLabelsDialog;

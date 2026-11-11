/**
 * @file ExportDialog.tsx
 * @description Export dataset dialog supporting Mode 1 (Direct chunked CSV stream)
 * and Mode 2 (Background BullMQ worker job queue) with facility scoping and date filters.
 */
"use client";

import React, { useState } from "react";
import { Download, Loader2, Sparkles, Server } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useSiteStore, type Site } from "@/stores/siteStore";
import { unwrapArray } from "@/lib/api/unwrap";
import {
  useDataExports,
  type ExportDataset,
} from "../hooks/useDataExports";

interface ExportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  dataset: { id: ExportDataset; label: string; description: string } | null;
}

export function ExportDialog({
  open,
  onOpenChange,
  dataset,
}: ExportDialogProps) {
  const { sites } = useSiteStore();
  const safeSites = unwrapArray<Site>(sites);
  const { downloadDirect, createExportJob, isCreatingJob } = useDataExports();

  const [siteId, setSiteId] = useState<string>("all");
  const [startDate, setStartDate] = useState<string>("");
  const [endDate, setEndDate] = useState<string>("");
  const [mode, setMode] = useState<"direct" | "background">("direct");
  const [isDownloading, setIsDownloading] = useState(false);

  if (!dataset) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const filters = {
      siteId: siteId !== "all" ? siteId : undefined,
      startDate: startDate || undefined,
      endDate: endDate || undefined,
    };

    if (mode === "direct") {
      setIsDownloading(true);
      try {
        await downloadDirect(dataset.id, filters);
        onOpenChange(false);
      } catch {
        // error notification handled in hook
      } finally {
        setIsDownloading(false);
      }
    } else {
      try {
        await createExportJob({ dataset: dataset.id, filters });
        onOpenChange(false);
      } catch {
        // error notification handled in hook
      }
    }
  };

  const isSubmitting = isDownloading || isCreatingJob;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[480px]">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Download className="w-5 h-5 text-primary" />
              Export {dataset.label}
            </DialogTitle>
            <DialogDescription>
              {dataset.description}. Exports RFC 4180-compliant CSV files with formula injection protection.
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-4">
            {/* Site selector */}
            <div className="grid gap-2">
              <Label htmlFor="site-select">Filter by Facility / Site</Label>
              <Select value={siteId} onValueChange={(val) => setSiteId(val ?? "all")}>
                <SelectTrigger id="site-select" className="w-full">
                  <SelectValue placeholder="All Sites" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Sites (Full Organization)</SelectItem>
                  {safeSites.map((site) => (
                    <SelectItem key={site.id} value={site.id}>
                      {site.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Date range filters */}
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-2">
                <Label htmlFor="start-date" className="text-xs">
                  Created From
                </Label>
                <Input
                  id="start-date"
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="text-xs"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="end-date" className="text-xs">
                  Created To
                </Label>
                <Input
                  id="end-date"
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="text-xs"
                />
              </div>
            </div>

            {/* Export processing mode */}
            <div className="grid gap-2 pt-1">
              <Label className="text-xs font-semibold">Processing Mode</Label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setMode("direct")}
                  className={`p-3 text-left rounded-xl border transition-all cursor-pointer ${
                    mode === "direct"
                      ? "border-primary bg-primary/5 text-primary font-medium ring-1 ring-primary/20"
                      : "border-border hover:bg-muted/30 text-foreground"
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-xs font-semibold mb-1">
                    <Sparkles className="w-3.5 h-3.5" />
                    Direct Stream
                  </div>
                  <p className="text-[11px] text-muted-foreground leading-snug">
                    Instant chunked download with UTF-8 BOM. Best for &lt;50k records.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setMode("background")}
                  className={`p-3 text-left rounded-xl border transition-all cursor-pointer ${
                    mode === "background"
                      ? "border-primary bg-primary/5 text-primary font-medium ring-1 ring-primary/20"
                      : "border-border hover:bg-muted/30 text-foreground"
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-xs font-semibold mb-1">
                    <Server className="w-3.5 h-3.5" />
                    Background Job
                  </div>
                  <p className="text-[11px] text-muted-foreground leading-snug">
                    Enqueues BullMQ worker job to private storage. Best for large archives.
                  </p>
                </button>
              </div>
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting} className="gap-2">
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  {mode === "direct" ? "Streaming CSV..." : "Queueing Job..."}
                </>
              ) : (
                <>
                  <Download className="w-4 h-4" />
                  {mode === "direct" ? "Download Now" : "Queue Background Export"}
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

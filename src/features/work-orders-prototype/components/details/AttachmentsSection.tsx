/**
 * @file AttachmentsSection.tsx
 * @description Section J: Technical attachments, before/after maintenance photos,
 * engineering schematics, equipment manuals, and preview dialogs.
 */
"use client";

import React, { useState } from "react";
import { Paperclip, Image as ImageIcon, FileText, Eye } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { PrototypeWorkOrder, PrototypeAttachment } from "../../types";

export interface AttachmentsSectionProps {
  workOrder: PrototypeWorkOrder;
}

export function AttachmentsSection({ workOrder }: AttachmentsSectionProps) {
  const [previewFile, setPreviewFile] = useState<PrototypeAttachment | null>(null);

  return (
    <Card className="border border-border bg-card">
      <CardHeader className="p-4 pb-2 border-b border-border/60">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-semibold flex items-center gap-2 text-foreground">
            <Paperclip className="w-4 h-4 text-primary" />
            <span>Section J: Media, Photo Evidence & Technical Documents</span>
          </CardTitle>

          <span className="text-xs text-muted-foreground font-mono">
            {workOrder.attachments.length} files attached
          </span>
        </div>
      </CardHeader>

      <CardContent className="p-4 space-y-4 text-xs">
        {/* Photos Grid */}
        <div className="space-y-2">
          <span className="font-semibold text-muted-foreground uppercase tracking-wider block">
            Visual Inspection & Maintenance Photos (Before / After)
          </span>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {/* Before Photo Card */}
            <div
              onClick={() =>
                setPreviewFile({
                  id: "preview-1",
                  name: "Drive-End Bearing Race Crack (Before)",
                  sizeBytes: 2450000,
                  type: "photo_before",
                  url: "/mock/failed-bearing.jpg",
                  uploadedAt: "Today 07:22",
                  uploadedBy: "Elena Rostova",
                })
              }
              className="group p-2.5 rounded-lg border border-border bg-muted/30 hover:border-primary cursor-pointer transition-colors"
            >
              <div className="w-full h-24 rounded bg-muted/60 flex items-center justify-center mb-2 overflow-hidden border border-border-subtle">
                <ImageIcon className="w-8 h-8 text-muted-foreground group-hover:scale-110 transition-transform" />
              </div>
              <div className="font-medium text-foreground truncate">Drive-End Bearing Crack</div>
              <div className="text-[11px] text-danger font-semibold">Photo: Before Repair</div>
            </div>

            {/* After Photo Card */}
            <div
              onClick={() =>
                setPreviewFile({
                  id: "preview-2",
                  name: "New SKF Bearing Fitted & Aligned (After)",
                  sizeBytes: 2150000,
                  type: "photo_after",
                  url: "/mock/aligned-bearing.jpg",
                  uploadedAt: "Today 10:15",
                  uploadedBy: "Elena Rostova",
                })
              }
              className="group p-2.5 rounded-lg border border-border bg-muted/30 hover:border-primary cursor-pointer transition-colors"
            >
              <div className="w-full h-24 rounded bg-muted/60 flex items-center justify-center mb-2 overflow-hidden border border-border-subtle">
                <ImageIcon className="w-8 h-8 text-success group-hover:scale-110 transition-transform" />
              </div>
              <div className="font-medium text-foreground truncate">New SKF Bearing Fitted</div>
              <div className="text-[11px] text-success font-semibold">Photo: Completed State</div>
            </div>
          </div>
        </div>

        {/* Documents & Manuals */}
        <div className="space-y-2 pt-2 border-t border-border">
          <span className="font-semibold text-muted-foreground uppercase tracking-wider block">
            Manuals, Schematics & CAD Drawings
          </span>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {workOrder.attachments.map((file) => (
              <div
                key={file.id}
                className="flex items-center justify-between p-2.5 rounded-lg border border-border bg-card"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <FileText className="w-4 h-4 text-primary shrink-0" />
                  <div className="min-w-0">
                    <div className="font-medium text-foreground truncate">{file.name}</div>
                    <div className="text-[11px] text-muted-foreground">
                      {(file.sizeBytes / 1024 / 1024).toFixed(2)} MB • {file.type.replace("_", " ")}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setPreviewFile(file)}
                    className="h-7 w-7 text-muted-foreground hover:text-foreground cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Preview Lightbox Modal */}
        <Dialog open={Boolean(previewFile)} onOpenChange={(open) => !open && setPreviewFile(null)}>
          <DialogContent className="sm:max-w-lg bg-card border-border">
            <DialogHeader>
              <DialogTitle className="text-sm font-semibold truncate">
                {previewFile?.name}
              </DialogTitle>
            </DialogHeader>
            <div className="py-6 flex flex-col items-center justify-center rounded-lg bg-muted/40 border border-border text-center">
              <ImageIcon className="w-16 h-16 text-primary mb-3 opacity-80" />
              <div className="text-sm font-semibold text-foreground">
                Document Preview (Mock Renderer)
              </div>
              <div className="text-xs text-muted-foreground mt-1">
                File size: {((previewFile?.sizeBytes || 0) / 1024 / 1024).toFixed(2)} MB
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </CardContent>
    </Card>
  );
}

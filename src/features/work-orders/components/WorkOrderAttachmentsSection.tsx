/**
 * @file WorkOrderAttachmentsSection.tsx
 * @description Real API-powered attachment manager for Work Orders.
 * Supports:
 *   - Listing attachments via GET /api/v1/attachments/work_order/{workOrderId}
 *   - Uploading files up to 50MB via POST /api/v1/attachments/work_order/{workOrderId}
 *   - Secure presigned downloading via GET /api/v1/attachments/{id}/download-url
 *   - Deleting attachments via DELETE /api/v1/attachments/{id} with confirmation
 * Replaces previous PlaceholderSection. Zero mock data.
 */
"use client";

import React, { useState, useRef } from "react";
import { format } from "date-fns";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Paperclip,
  UploadCloud,
  File,
  FileText,
  Image as ImageIcon,
  Table as TableIcon,
  Download,
  Trash2,
  Loader2,
  Calendar,
  User as UserIcon,
  AlertCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import {
  useAttachmentsControllerGetAttachments,
  useAttachmentsControllerUpload,
  useAttachmentsControllerDeleteAttachment,
  attachmentsControllerGetDownloadUrl,
  getAttachmentsControllerGetAttachmentsQueryKey,
} from "@/lib/api/generated/attachments/attachments";
import type { AttachmentResponseDto } from "@/lib/api/generated/model";
import { unwrapArray } from "@/lib/api/unwrap";
import { cn } from "@/lib/utils";

export interface WorkOrderAttachmentsSectionProps {
  workOrderId: string;
  readOnly?: boolean;
}

const MAX_FILE_SIZE_BYTES = 50 * 1024 * 1024; // 50MB per backend spec

function formatFileSize(bytes: number): string {
  if (!bytes || bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

function getFileIcon(fileName: string, fileType: string) {
  const mime = fileType.toLowerCase();
  const ext = fileName.split(".").pop()?.toLowerCase() || "";

  if (mime.startsWith("image/") || ["png", "jpg", "jpeg", "gif", "webp", "svg"].includes(ext)) {
    return <ImageIcon className="w-4 h-4 text-sky-500 shrink-0" />;
  }
  if (mime === "application/pdf" || ext === "pdf") {
    return <FileText className="w-4 h-4 text-rose-500 shrink-0" />;
  }
  if (
    mime.includes("spreadsheet") ||
    mime.includes("excel") ||
    ["csv", "xlsx", "xls"].includes(ext)
  ) {
    return <TableIcon className="w-4 h-4 text-emerald-500 shrink-0" />;
  }
  return <File className="w-4 h-4 text-muted-foreground shrink-0" />;
}

export function WorkOrderAttachmentsSection({
  workOrderId,
  readOnly = false,
}: WorkOrderAttachmentsSectionProps) {
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [deletingAttachment, setDeletingAttachment] =
    useState<AttachmentResponseDto | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  // ─── Query attachments ─────────────────────────────────────
  const attachmentsQuery = useAttachmentsControllerGetAttachments(
    "work_order",
    workOrderId,
    {
      query: {
        enabled: Boolean(workOrderId),
      },
    }
  );

  const queryKey = getAttachmentsControllerGetAttachmentsQueryKey(
    "work_order",
    workOrderId
  );

  const attachments = unwrapArray<AttachmentResponseDto>(attachmentsQuery.data);

  // ─── Upload mutation ───────────────────────────────────────
  const uploadMutation = useAttachmentsControllerUpload({
    mutation: {
      onSuccess: () => {
        toast.success("Attachment uploaded successfully");
        queryClient.invalidateQueries({ queryKey });
      },
      onError: (err: unknown) => {
        const msg =
          err instanceof Error ? err.message : "Failed to upload file";
        toast.error(msg);
      },
    },
  });

  // ─── Delete mutation ───────────────────────────────────────
  const deleteMutation = useAttachmentsControllerDeleteAttachment({
    mutation: {
      onSuccess: () => {
        toast.success("Attachment deleted");
        queryClient.invalidateQueries({ queryKey });
        setDeletingAttachment(null);
      },
      onError: (err: unknown) => {
        const msg =
          err instanceof Error ? err.message : "Failed to delete attachment";
        toast.error(msg);
      },
    },
  });

  // ─── Handlers ──────────────────────────────────────────────
  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const file = files[0];

    // File size check: 50MB max
    if (file.size > MAX_FILE_SIZE_BYTES) {
      toast.error(
        `File "${file.name}" exceeds the 50MB maximum size limit.`
      );
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    try {
      await uploadMutation.mutateAsync({
        ownerType: "work_order",
        ownerId: workOrderId,
        data: { file },
      });
    } catch {
      // Handled by onError callback
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleDownload = async (attachment: AttachmentResponseDto) => {
    try {
      setDownloadingId(attachment.id);
      const res = await attachmentsControllerGetDownloadUrl(attachment.id);
      const data = res?.data;
      const downloadUrl = (data && "downloadUrl" in data) ? data.downloadUrl : (data as unknown as { url?: string })?.url;

      if (!downloadUrl) {
        throw new Error("Download URL could not be generated");
      }

      // Open download URL in a new window or trigger browser download
      const link = document.createElement("a");
      link.href = downloadUrl;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.download = attachment.fileName || "attachment";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Failed to download file";
      toast.error(msg);
    } finally {
      setDownloadingId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingAttachment) return;
    try {
      await deleteMutation.mutateAsync({ id: deletingAttachment.id });
    } catch {
      // Handled by onError callback
    }
  };

  return (
    <Card className="border border-border shadow-xs">
      <CardHeader className="pb-3 border-b border-border/50 bg-muted/10">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <Paperclip className="h-4 w-4 text-primary" />
            <span>Attachments & Documents ({attachments.length})</span>
          </CardTitle>

          {!readOnly && (
            <div>
              <input
                ref={fileInputRef}
                type="file"
                className="hidden"
                onChange={handleFileSelected}
                disabled={uploadMutation.isPending}
              />
              <Button
                variant="outline"
                size="sm"
                className="h-8 gap-1.5 text-xs font-medium cursor-pointer"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploadMutation.isPending}
              >
                {uploadMutation.isPending ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <UploadCloud className="w-3.5 h-3.5" />
                )}
                <span>{uploadMutation.isPending ? "Uploading…" : "Upload file"}</span>
              </Button>
            </div>
          )}
        </div>
      </CardHeader>

      <CardContent className="pt-4 space-y-3">
        {/* Upload in progress banner */}
        {uploadMutation.isPending && (
          <div className="rounded-lg border border-primary/20 bg-primary/5 p-3 flex items-center gap-2.5 text-xs text-primary animate-pulse">
            <Loader2 className="w-4 h-4 animate-spin shrink-0" />
            <span>Uploading file attachment to secure storage…</span>
          </div>
        )}

        {/* Loading skeleton */}
        {attachmentsQuery.isLoading ? (
          <div className="space-y-2">
            {[1, 2].map((n) => (
              <div
                key={n}
                className="h-12 rounded-lg bg-muted/40 animate-pulse border border-border"
              />
            ))}
          </div>
        ) : attachmentsQuery.isError ? (
          <div className="rounded-lg border border-destructive/20 bg-destructive/5 p-3 text-xs text-destructive flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>
              Failed to load attachments:{" "}
              {attachmentsQuery.error instanceof Error
                ? attachmentsQuery.error.message
                : "Server error"}
            </span>
          </div>
        ) : attachments.length > 0 ? (
          <div className="rounded-lg border border-border divide-y divide-border overflow-hidden">
            {attachments.map((file) => {
              const uploaderName = file.uploader
                ? `${file.uploader.firstName} ${file.uploader.lastName}`.trim() || file.uploader.id
                : file.uploadedBy || "User";

              const formattedDate = file.createdAt
                ? format(new Date(String(file.createdAt)), "MMM d, yyyy h:mm a")
                : "";

              const isDownloading = downloadingId === file.id;

              return (
                <div
                  key={file.id}
                  className="p-3 flex items-center justify-between gap-3 text-xs hover:bg-muted/30 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-muted flex items-center justify-center shrink-0 border border-border">
                      {getFileIcon(file.fileName, file.fileType)}
                    </div>

                    <div className="min-w-0 space-y-0.5">
                      <p className="font-medium text-foreground truncate max-w-sm sm:max-w-md">
                        {file.fileName}
                      </p>
                      <div className="flex items-center gap-2 text-muted-foreground flex-wrap">
                        <span className="font-mono tabular-nums">
                          {formatFileSize(file.fileSizeBytes)}
                        </span>
                        <span>•</span>
                        <span className="flex items-center gap-1">
                          <UserIcon className="w-3 h-3" />
                          {uploaderName}
                        </span>
                        {formattedDate && (
                          <>
                            <span>•</span>
                            <span className="flex items-center gap-1">
                              <Calendar className="w-3 h-3" />
                              {formattedDate}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-8 px-2.5 text-xs gap-1 cursor-pointer font-medium"
                      onClick={() => handleDownload(file)}
                      disabled={isDownloading}
                      title="Download file"
                    >
                      {isDownloading ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Download className="w-3.5 h-3.5" />
                      )}
                      <span className="hidden sm:inline">Download</span>
                    </Button>

                    {!readOnly && (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 px-2 text-xs text-destructive/80 hover:text-destructive hover:bg-destructive/10 cursor-pointer"
                        onClick={() => setDeletingAttachment(file)}
                        title="Delete attachment"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          /* Empty drop zone state */
          <div
            className={cn(
              "rounded-lg border border-dashed border-border p-6 text-center text-xs text-muted-foreground space-y-2",
              !readOnly && "hover:border-primary/50 transition-colors cursor-pointer"
            )}
            onClick={() => {
              if (!readOnly) fileInputRef.current?.click();
            }}
          >
            <Paperclip className="w-6 h-6 mx-auto text-muted-foreground/40" />
            <div>
              <p className="font-medium text-foreground">No attachments uploaded</p>
              <p className="text-muted-foreground mt-0.5">
                Attach technical schematics, inspection photos, equipment manuals, or invoices.
              </p>
            </div>
            {!readOnly && (
              <p className="text-[11px] text-muted-foreground/60">
                Click to browse files (Maximum 50MB per file)
              </p>
            )}
          </div>
        )}
      </CardContent>

      {/* ── Confirm Delete Dialog ────────────────────────── */}
      <ConfirmDialog
        isOpen={Boolean(deletingAttachment)}
        onOpenChange={(open) => {
          if (!open) setDeletingAttachment(null);
        }}
        title="Delete Attachment"
        description={
          <span>
            Are you sure you want to permanently delete{" "}
            <strong className="font-semibold text-foreground">
              {deletingAttachment?.fileName}
            </strong>
            ? This action cannot be undone.
          </span>
        }
        confirmText="Delete file"
        onConfirm={handleConfirmDelete}
        isLoading={deleteMutation.isPending}
      />
    </Card>
  );
}

export default WorkOrderAttachmentsSection;


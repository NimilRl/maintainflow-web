"use client";

/**
 * @file AttachmentsPanel.tsx
 * @description Photos and files on a work order, asset or part. Multipart upload (works with the local and
 * S3 storage drivers). Needs attachments.manage; without it no request is made.
 */
import React from "react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  AlertTriangle,
  FileText,
  Film,
  Loader2,
  Lock,
  Paperclip,
  RotateCw,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { useEffectivePermissions } from "@/features/auth/hooks/useCan";
import { cn } from "@/lib/utils";
import {
  ATTACHMENT_ACCEPT,
  useAttachments,
  validateAttachmentFile,
  type Attachment,
  type AttachmentOwnerType,
} from "../hooks/useAttachments";

export interface AttachmentsPanelProps {
  ownerType: AttachmentOwnerType;
  ownerId: string;
}

interface UploadItem {
  key: string;
  file: File;
  status: "uploading" | "failed";
  error?: string;
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

const isImage = (a: { fileType: string }) => a.fileType.startsWith("image/");

function uploaderName(a: Attachment): string {
  const u = a.uploader ?? (a.uploadedBy && typeof a.uploadedBy === "object" ? a.uploadedBy : null);
  return u ? `${u.firstName} ${u.lastName}`.trim() : "";
}

/** Download URL for one attachment: the list's own URL when present, else fetched once and cached. */
function useAttachmentUrl(
  attachment: Attachment,
  getDownloadUrl: (id: string) => Promise<string>,
  enabled: boolean
) {
  const query = useQuery({
    queryKey: ["attachment-url", attachment.id],
    queryFn: () => getDownloadUrl(attachment.id),
    enabled: enabled && !attachment.downloadUrl,
    staleTime: 4 * 60 * 1000,
  });
  return attachment.downloadUrl ?? query.data ?? null;
}

function FileIcon({ type, className }: { type: string; className?: string }) {
  return type.startsWith("video/") ? <Film className={className} /> : <FileText className={className} />;
}

function AttachmentRow({
  attachment,
  getDownloadUrl,
  onPreview,
  onDelete,
}: {
  attachment: Attachment;
  getDownloadUrl: (id: string) => Promise<string>;
  onPreview: (a: Attachment, url: string) => void;
  onDelete: (a: Attachment) => void;
}) {
  const image = isImage(attachment);
  const url = useAttachmentUrl(attachment, getDownloadUrl, image);
  const [opening, setOpening] = React.useState(false);

  const open = async () => {
    if (image && url) return onPreview(attachment, url);
    setOpening(true);
    try {
      const target = url ?? (await getDownloadUrl(attachment.id));
      window.open(target, "_blank", "noopener,noreferrer");
    } catch {
      toast.error("Couldn't open this file. Please try again.");
    } finally {
      setOpening(false);
    }
  };

  const meta = [
    formatBytes(attachment.fileSizeBytes),
    uploaderName(attachment),
    attachment.createdAt ? new Date(attachment.createdAt).toLocaleDateString() : "",
  ].filter(Boolean);

  return (
    <li className="flex items-center gap-3 rounded-lg border bg-card p-2" data-testid="attachment-row">
      <button
        type="button"
        onClick={open}
        aria-label={image ? `Preview ${attachment.fileName}` : `Open ${attachment.fileName}`}
        className="flex h-14 w-14 min-h-11 min-w-11 shrink-0 items-center justify-center overflow-hidden rounded-md bg-muted"
      >
        {image && url ? (
          // eslint-disable-next-line @next/next/no-img-element -- presigned / proxied URL, not optimizable
          <img src={url} alt={attachment.fileName} className="h-full w-full object-cover" />
        ) : opening ? (
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        ) : (
          <FileIcon type={attachment.fileType} className="h-6 w-6 text-muted-foreground" />
        )}
      </button>
      <button type="button" onClick={open} className="min-w-0 flex-1 text-left">
        <p className="truncate text-sm font-medium">{attachment.fileName}</p>
        <p className="truncate text-xs text-muted-foreground">{meta.join(" · ")}</p>
      </button>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="h-11 w-11 shrink-0 text-muted-foreground hover:text-destructive"
        aria-label={`Delete ${attachment.fileName}`}
        onClick={() => onDelete(attachment)}
      >
        <Trash2 className="h-4 w-4" />
      </Button>
    </li>
  );
}

export function AttachmentsPanel({ ownerType, ownerId }: AttachmentsPanelProps) {
  const { keys, ready } = useEffectivePermissions();
  // Unknown list after /auth/me settled (older backend) = allowed; the server enforces anyway.
  const allowed = keys ? keys.has("attachments.manage") : ready;
  const denied = keys ? !keys.has("attachments.manage") : false;

  const {
    attachments,
    isLoading,
    isError,
    refetch,
    uploadFile,
    getDownloadUrl,
    deleteAttachment,
    isDeleting,
  } = useAttachments(ownerType, ownerId, { enabled: allowed });

  const [uploads, setUploads] = React.useState<UploadItem[]>([]);
  const [dragging, setDragging] = React.useState(false);
  const [preview, setPreview] = React.useState<{ attachment: Attachment; url: string } | null>(null);
  const [toDelete, setToDelete] = React.useState<Attachment | null>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);

  const startUpload = React.useCallback(
    async (item: UploadItem) => {
      setUploads((prev) =>
        prev.some((u) => u.key === item.key)
          ? prev.map((u) => (u.key === item.key ? { ...u, status: "uploading", error: undefined } : u))
          : [...prev, item]
      );
      try {
        await uploadFile(item.file);
        setUploads((prev) => prev.filter((u) => u.key !== item.key));
      } catch (err) {
        const message = err instanceof Error ? err.message : "Upload failed";
        setUploads((prev) => prev.map((u) => (u.key === item.key ? { ...u, status: "failed", error: message } : u)));
      }
    },
    [uploadFile]
  );

  const addFiles = (files: FileList | File[]) => {
    for (const file of Array.from(files)) {
      const problem = validateAttachmentFile(file);
      if (problem) {
        toast.error(problem);
        continue;
      }
      void startUpload({ key: `${file.name}-${file.size}-${Date.now()}-${Math.random()}`, file, status: "uploading" });
    }
  };

  if (denied) {
    return (
      <Card data-testid="attachments-no-access">
        <CardContent className="flex flex-col items-center gap-2 py-8 text-center">
          <Lock className="h-8 w-8 text-muted-foreground/50" />
          <p className="text-sm font-medium">You don&apos;t have access to attachments</p>
          <p className="text-xs text-muted-foreground">Ask an admin if you need to view or add files here.</p>
        </CardContent>
      </Card>
    );
  }

  const pickFiles = () => inputRef.current?.click();
  const busy = uploads.some((u) => u.status === "uploading");

  return (
    <Card
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        if (e.dataTransfer?.files?.length) addFiles(e.dataTransfer.files);
      }}
      className={cn(dragging && "border-primary ring-2 ring-primary/30")}
      data-testid="attachments-panel"
    >
      <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0">
        <CardTitle className="flex items-center gap-2 text-base">
          <Paperclip className="h-4 w-4" /> Attachments
        </CardTitle>
        <Button type="button" size="sm" className="min-h-11" onClick={pickFiles} disabled={!allowed}>
          {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Upload className="mr-2 h-4 w-4" />}
          Upload
        </Button>
        <input
          ref={inputRef}
          type="file"
          multiple
          accept={ATTACHMENT_ACCEPT}
          className="hidden"
          data-testid="attachments-input"
          onChange={(e) => {
            if (e.target.files) addFiles(e.target.files);
            e.target.value = "";
          }}
        />
      </CardHeader>
      <CardContent className="space-y-3">
        {uploads.length > 0 && (
          <ul className="space-y-2" aria-label="Uploads in progress">
            {uploads.map((u) => (
              <li key={u.key} className="flex items-center gap-3 rounded-lg border border-dashed p-2" data-testid="upload-item">
                {u.status === "uploading" ? (
                  <Loader2 className="h-5 w-5 shrink-0 animate-spin text-muted-foreground" />
                ) : (
                  <AlertTriangle className="h-5 w-5 shrink-0 text-destructive" />
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm">{u.file.name}</p>
                  {u.status === "uploading" ? (
                    <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted" role="progressbar" aria-label="Uploading">
                      <div className="h-full w-1/3 animate-pulse rounded-full bg-primary" />
                    </div>
                  ) : (
                    <p className="truncate text-xs text-destructive">Upload failed. {u.error}</p>
                  )}
                </div>
                {u.status === "failed" && (
                  <>
                    <Button type="button" variant="outline" size="sm" className="min-h-11" onClick={() => void startUpload(u)}>
                      <RotateCw className="mr-1 h-3 w-3" /> Retry
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-11 w-11"
                      aria-label={`Dismiss ${u.file.name}`}
                      onClick={() => setUploads((prev) => prev.filter((x) => x.key !== u.key))}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </>
                )}
              </li>
            ))}
          </ul>
        )}

        {isLoading || !allowed ? (
          <div className="space-y-2" data-testid="attachments-loading">
            {[0, 1].map((i) => (
              <Skeleton key={i} className="h-16 w-full" />
            ))}
          </div>
        ) : isError ? (
          <div className="flex flex-col items-center gap-2 py-6 text-center" role="alert">
            <AlertTriangle className="h-6 w-6 text-destructive" />
            <p className="text-sm">We couldn&apos;t load attachments.</p>
            <Button type="button" variant="outline" className="min-h-11" onClick={() => void refetch()}>
              <RotateCw className="mr-2 h-4 w-4" /> Try again
            </Button>
          </div>
        ) : attachments.length === 0 && uploads.length === 0 ? (
          <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed py-8 text-center">
            <Paperclip className="h-8 w-8 text-muted-foreground/40" />
            <p className="text-sm font-medium">No attachments yet</p>
            <p className="text-xs text-muted-foreground">Add photos, videos, PDFs or Word documents. You can also drop files here.</p>
            <Button type="button" className="min-h-11" onClick={pickFiles}>
              <Upload className="mr-2 h-4 w-4" /> Upload a file
            </Button>
          </div>
        ) : (
          <ul className="space-y-2">
            {attachments.map((a) => (
              <AttachmentRow
                key={a.id}
                attachment={a}
                getDownloadUrl={getDownloadUrl}
                onPreview={(attachment, url) => setPreview({ attachment, url })}
                onDelete={setToDelete}
              />
            ))}
          </ul>
        )}
      </CardContent>

      <Dialog open={!!preview} onOpenChange={(open) => !open && setPreview(null)}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle className="truncate">{preview?.attachment.fileName}</DialogTitle>
            <DialogDescription className="sr-only">Image preview</DialogDescription>
          </DialogHeader>
          {preview && (
            // eslint-disable-next-line @next/next/no-img-element -- presigned / proxied URL
            <img src={preview.url} alt={preview.attachment.fileName} className="max-h-[70vh] w-full rounded-md object-contain" />
          )}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        isOpen={!!toDelete}
        onOpenChange={(open) => !open && setToDelete(null)}
        title="Delete attachment?"
        description={`"${toDelete?.fileName ?? ""}" will be removed permanently.`}
        confirmText="Delete"
        isLoading={isDeleting}
        onConfirm={async () => {
          if (!toDelete) return;
          await deleteAttachment(toDelete.id);
          setToDelete(null);
        }}
      />
    </Card>
  );
}

export default AttachmentsPanel;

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
  Download,
  ExternalLink,
  Eye,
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
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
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
  /** "card" (default) is a bordered Card; "flat" is a plain section for use inside a drawer. */
  variant?: "card" | "flat";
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

/** Short badge label for a non-image file. */
export function typeLabel(fileType: string): string {
  if (fileType === "application/pdf") return "PDF";
  if (fileType === "application/msword" || fileType.includes("wordprocessingml")) return "DOC";
  if (fileType.startsWith("video/")) return "VIDEO";
  return "FILE";
}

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

/** Triggers a browser download of `url` (same-origin /uploads honours the filename; presigned URLs just open). */
export function triggerDownload(url: string, fileName: string) {
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  a.rel = "noopener noreferrer";
  a.target = "_blank";
  document.body.appendChild(a);
  a.click();
  a.remove();
}

function FileIcon({ type, className }: { type: string; className?: string }) {
  return type.startsWith("video/") ? <Film className={className} /> : <FileText className={className} />;
}

const toolBtn =
  "h-11 w-11 min-h-11 min-w-11 text-foreground hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring";

function AttachmentTile({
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
  const [busy, setBusy] = React.useState(false);

  const resolveUrl = async () => url ?? (await getDownloadUrl(attachment.id));

  const open = async () => {
    if (image && url) return onPreview(attachment, url);
    setBusy(true);
    try {
      window.open(await resolveUrl(), "_blank", "noopener,noreferrer");
    } catch {
      toast.error("Couldn't open this file. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const download = async () => {
    setBusy(true);
    try {
      triggerDownload(await resolveUrl(), attachment.fileName);
    } catch {
      toast.error("Couldn't download this file. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const who = [uploaderName(attachment), attachment.createdAt ? new Date(attachment.createdAt).toLocaleDateString(undefined, { month: "short", day: "numeric" }) : ""]
    .filter(Boolean)
    .join(" · ");
  const OpenIcon = image ? Eye : ExternalLink;

  return (
    <li className="group min-w-0" data-testid="attachment-row">
      <div className="relative aspect-square overflow-hidden rounded-lg bg-muted ring-1 ring-border" onClick={() => void open()}>
        {image && url ? (
          // eslint-disable-next-line @next/next/no-img-element -- presigned / proxied URL, not optimizable
          <img src={url} alt={attachment.fileName} className="h-full w-full cursor-pointer object-cover" />
        ) : (
          <div className="flex h-full w-full cursor-pointer flex-col items-center justify-center gap-2 p-2 pb-14">
            {image ? (
              <Skeleton className="h-full w-full" />
            ) : (
              <>
                <FileIcon type={attachment.fileType} className="h-8 w-8 text-muted-foreground" />
                <span
                  data-testid="attachment-type-badge"
                  className="rounded-md border border-border bg-secondary px-2 py-0.5 text-xs font-semibold tracking-wide text-secondary-foreground"
                >
                  {typeLabel(attachment.fileType)}
                </span>
              </>
            )}
          </div>
        )}
        {busy && (
          <div className="absolute inset-0 flex items-center justify-center bg-background/60">
            <Loader2 className="h-5 w-5 animate-spin text-foreground motion-reduce:animate-none" />
          </div>
        )}
        <div
          className={cn(
            "absolute inset-x-1 bottom-1 flex justify-end rounded-md bg-background/90 ring-1 ring-border backdrop-blur-sm",
            "opacity-0 transition-opacity motion-reduce:transition-none group-hover:opacity-100 group-focus-within:opacity-100",
            "[@media(hover:none)]:opacity-100"
          )}
          onClick={(e) => e.stopPropagation()}
        >
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className={toolBtn}
            aria-label={image ? `Preview ${attachment.fileName}` : `Open ${attachment.fileName}`}
            onClick={() => void open()}
          >
            <OpenIcon className="h-4 w-4" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className={toolBtn}
            aria-label={`Download ${attachment.fileName}`}
            onClick={() => void download()}
          >
            <Download className="h-4 w-4" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className={cn(toolBtn, "hover:text-destructive")}
            aria-label={`Delete ${attachment.fileName}`}
            onClick={() => onDelete(attachment)}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </div>
      <div className="mt-1.5 space-y-0.5 px-0.5">
        <p className="line-clamp-2 break-words text-xs font-medium leading-snug text-foreground" title={attachment.fileName}>
          {attachment.fileName}
        </p>
        <p className="text-xs text-muted-foreground">{formatBytes(attachment.fileSizeBytes)}</p>
        {who && <p className="truncate text-xs text-muted-foreground">{who}</p>}
      </div>
    </li>
  );
}

function UploadTile({
  item,
  onRetry,
  onDismiss,
}: {
  item: UploadItem;
  onRetry: () => void;
  onDismiss: () => void;
}) {
  const failed = item.status === "failed";
  return (
    <li className="min-w-0" data-testid="upload-item">
      <div
        className={cn(
          "relative flex aspect-square flex-col items-center justify-center gap-2 overflow-hidden rounded-lg p-2 text-center ring-1",
          failed ? "bg-destructive/10 ring-destructive/50" : "animate-pulse bg-muted ring-border motion-reduce:animate-none"
        )}
        role={failed ? "alert" : "status"}
        aria-label={failed ? undefined : `Uploading ${item.file.name}`}
      >
        {failed ? (
          <>
            <AlertTriangle className="h-6 w-6 text-destructive" />
            <p className="text-xs font-medium text-destructive">Upload failed</p>
            <div className="flex gap-1">
              <Button type="button" variant="outline" size="sm" className="min-h-11" onClick={onRetry}>
                <RotateCw className="mr-1 h-3 w-3" /> Retry
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-11 w-11"
                aria-label={`Dismiss ${item.file.name}`}
                onClick={onDismiss}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          </>
        ) : (
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground motion-reduce:animate-none" />
        )}
      </div>
      <div className="mt-1.5 space-y-0.5 px-0.5">
        <p className="line-clamp-2 break-words text-xs font-medium leading-snug text-foreground">{item.file.name}</p>
        <p className={cn("truncate text-xs", failed ? "text-destructive" : "text-muted-foreground")}>
          {failed && item.error && item.error !== "Upload failed" ? item.error : formatBytes(item.file.size)}
        </p>
      </div>
    </li>
  );
}

export function AttachmentsPanel({ ownerType, ownerId, variant = "card" }: AttachmentsPanelProps) {
  const { keys, ready } = useEffectivePermissions();
  // Unknown list after /auth/me settled (older backend) = allowed; the server enforces anyway.
  const allowed = keys ? keys.has("attachments.manage") : ready;
  const denied = keys ? !keys.has("attachments.manage") : false;
  const flat = variant === "flat";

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
    const body = (
      <div className="flex flex-col items-center gap-2 py-8 text-center" data-testid="attachments-no-access">
        <Lock className="h-8 w-8 text-muted-foreground" />
        <p className="text-sm font-medium">You don&apos;t have access to attachments</p>
        <p className="text-xs text-muted-foreground">Ask an admin if you need to view or add files here.</p>
      </div>
    );
    return flat ? <section>{body}</section> : <Card>{body}</Card>;
  }

  const pickFiles = () => inputRef.current?.click();
  const busy = uploads.some((u) => u.status === "uploading");
  const hasTiles = attachments.length > 0 || uploads.length > 0;

  const countBadge = !isLoading && !isError && allowed && (
    <span
      data-testid="attachments-count"
      aria-label={`${attachments.length} ${attachments.length === 1 ? "attachment" : "attachments"}`}
      className="inline-flex items-center rounded-full border border-border bg-muted px-2 py-0.5 font-mono text-xs font-medium tabular-nums text-foreground"
    >
      {attachments.length}
    </span>
  );

  const content = (
    <div
      className={cn("relative space-y-4", flat ? "pb-8" : "p-4")}
      onDragOver={(e) => {
        if (!e.dataTransfer?.types?.includes("Files")) return;
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDragging(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        if (e.dataTransfer?.files?.length) addFiles(e.dataTransfer.files);
      }}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Paperclip className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
          <h3 className={cn("font-semibold text-foreground", flat ? "text-sm" : "text-base")}>Attachments</h3>
          {countBadge}
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="hidden min-h-11 sm:inline-flex"
          onClick={pickFiles}
          disabled={!allowed}
        >
          {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin motion-reduce:animate-none" /> : <Upload className="mr-2 h-4 w-4" />}
          Upload
        </Button>
      </div>
      <Button type="button" className="min-h-11 w-full sm:hidden" onClick={pickFiles} disabled={!allowed}>
        {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin motion-reduce:animate-none" /> : <Upload className="mr-2 h-4 w-4" />}
        Add photo or file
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

      {isLoading || !allowed ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4" data-testid="attachments-loading">
          {[0, 1].map((i) => (
            <Skeleton key={i} className="aspect-square w-full rounded-lg" />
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
      ) : !hasTiles ? (
        <button
          type="button"
          onClick={pickFiles}
          data-testid="attachments-dropzone"
          className="flex min-h-40 w-full flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-muted-foreground/40 px-4 py-8 text-center transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none"
        >
          <Upload className="h-8 w-8 text-muted-foreground" aria-hidden="true" />
          <span className="text-sm font-medium text-foreground">
            Drag files here or <span className="underline underline-offset-2">browse</span>
          </span>
          <span className="text-xs text-muted-foreground">Photos, videos, PDF or Word · up to 50 MB each</span>
        </button>
      ) : (
        <ul className={cn("grid grid-cols-2 gap-3", !flat && "sm:grid-cols-3 lg:grid-cols-4")} aria-label="Attachments">
          {attachments.map((a) => (
            <AttachmentTile
              key={a.id}
              attachment={a}
              getDownloadUrl={getDownloadUrl}
              onPreview={(attachment, url) => setPreview({ attachment, url })}
              onDelete={setToDelete}
            />
          ))}
          {uploads.map((u) => (
            <UploadTile
              key={u.key}
              item={u}
              onRetry={() => void startUpload(u)}
              onDismiss={() => setUploads((prev) => prev.filter((x) => x.key !== u.key))}
            />
          ))}
        </ul>
      )}

      {dragging && (
        <div
          data-testid="attachments-drop-overlay"
          className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center rounded-lg border-2 border-dashed border-primary bg-background/85 backdrop-blur-sm"
        >
          <p className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <Upload className="h-5 w-5 text-primary" /> Drop to upload
          </p>
        </div>
      )}
    </div>
  );

  const dialogs = (
    <>
      <Dialog open={!!preview} onOpenChange={(open) => !open && setPreview(null)}>
        <DialogContent className="max-w-3xl" showCloseButton={false}>
          <DialogHeader>
            <DialogTitle className="truncate">{preview?.attachment.fileName}</DialogTitle>
            <DialogDescription className="sr-only">Image preview</DialogDescription>
          </DialogHeader>
          {preview && (
            // eslint-disable-next-line @next/next/no-img-element -- presigned / proxied URL
            <img
              src={preview.url}
              alt={preview.attachment.fileName}
              className="max-h-[65vh] w-full rounded-md bg-muted object-contain ring-1 ring-border"
            />
          )}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              className="min-h-11"
              onClick={() => preview && triggerDownload(preview.url, preview.attachment.fileName)}
            >
              <Download className="mr-2 h-4 w-4" /> Download
            </Button>
            <Button type="button" className="min-h-11" onClick={() => setPreview(null)}>
              Close
            </Button>
          </DialogFooter>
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
    </>
  );

  return flat ? (
    <section data-testid="attachments-panel" data-variant="flat" aria-label="Attachments">
      {content}
      {dialogs}
    </section>
  ) : (
    <Card className="py-0" data-testid="attachments-panel" data-variant="card">
      {content}
      {dialogs}
    </Card>
  );
}

export default AttachmentsPanel;

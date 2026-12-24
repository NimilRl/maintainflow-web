/**
 * @file MessageAttachments.tsx
 * @description Attachments inside a message bubble: image thumbnail grid (opens a preview dialog with
 * Download) and a row per document (type badge, name, size, Download). Signed URLs last ~900s, so a
 * failed image load and every Open/Download refetch GET /messages/attachments/:id/url.
 */
"use client";

import React from "react";
import { toast } from "sonner";
import { Download, FileText, Film, ImageOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { formatBytes, triggerDownload, typeLabel } from "@/features/attachments/components/AttachmentsPanel";
import { cn } from "@/lib/utils";
import { messagesClient } from "../client";
import type { MessageAttachment } from "../types";

const isImage = (a: MessageAttachment) => a.fileType.startsWith("image/");
const isLocal = (url?: string | null) => !!url && url.startsWith("blob:");

/** Fresh signed URL (falls back to the one we already have when the refresh fails). */
async function freshUrl(att: MessageAttachment, current: string | null): Promise<string | null> {
  if (isLocal(att.downloadUrl) || att.id.includes("/")) return current;
  try {
    const res = await messagesClient.getAttachmentUrl(att.id);
    return res.data.downloadUrl || current;
  } catch {
    return current;
  }
}

/** Only absolute http(s) and local blob: URLs are loadable as-is; anything else (e.g. a bare storage path) needs a fresh signed URL. */
const isUsable = (url?: string | null) => !!url && /^(https?:|blob:)/.test(url);

function useAttachmentSrc(att: MessageAttachment) {
  const [override, setOverride] = React.useState<string | null>(null);
  const triedRef = React.useRef(false);
  const [broken, setBroken] = React.useState(false);
  const candidate = override ?? att.thumbnailUrl ?? att.downloadUrl ?? null;
  const src = isUsable(candidate) ? candidate : null;

  const refresh = React.useCallback(async () => {
    if (triedRef.current) return;
    triedRef.current = true;
    // The row can be requested right after the send, before the server can sign it: back off a couple of times.
    for (const wait of [0, 1000, 2500]) {
      if (wait) await new Promise((r) => setTimeout(r, wait));
      const next = await freshUrl(att, null);
      if (next) {
        setBroken(false);
        setOverride(next);
        return;
      }
    }
    setBroken(true);
  }, [att]);

  const retry = React.useCallback(() => {
    triedRef.current = false;
    setBroken(false);
    void refresh();
  }, [refresh]);

  // No loadable URL from the server yet: fetch one now instead of requesting a path that 404s.
  React.useEffect(() => {
    if (src || isLocal(candidate)) return;
    const t = setTimeout(() => void refresh(), 0);
    return () => clearTimeout(t);
  }, [src, candidate, refresh]);

  const onError = React.useCallback(async () => {
    // A local preview, or a freshly signed URL that still fails, has nothing left to try.
    if (isLocal(src) || (triedRef.current && src === override)) return setBroken(true);
    await refresh();
  }, [src, override, refresh]);

  return { src, broken, onError, setOverride, retry };
}

function ImageTile({ att, onOpen }: { att: MessageAttachment; onOpen: (a: MessageAttachment, url: string) => void }) {
  const { src, broken, onError, setOverride, retry } = useAttachmentSrc(att);
  const open = async () => {
    const url = (await freshUrl(att, att.downloadUrl)) ?? att.downloadUrl;
    if (url !== att.downloadUrl) setOverride(url);
    onOpen(att, url);
  };
  return (
    <button
      type="button"
      onClick={() => (broken ? retry() : void open())}
      aria-label={broken ? `Retry loading ${att.fileName}` : `Preview ${att.fileName}`}
      data-testid="message-image-tile"
      className="relative aspect-square min-h-11 min-w-11 overflow-hidden rounded-lg bg-muted ring-1 ring-border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      {broken ? (
        <span className="flex h-full w-full flex-col items-center justify-center gap-1 text-xs text-muted-foreground">
          <ImageOff className="h-5 w-5" aria-hidden="true" />
          Unavailable · tap to retry
        </span>
      ) : !src ? (
        <span className="block h-full w-full animate-pulse bg-muted motion-reduce:animate-none" aria-label="Loading image" role="status" />
      ) : (
        // eslint-disable-next-line @next/next/no-img-element -- signed backend URL, not optimizable
        <img src={src} alt={att.fileName} loading="lazy" onError={() => void onError()} className="h-full w-full object-cover" />
      )}
    </button>
  );
}

function DocRow({ att }: { att: MessageAttachment }) {
  const [busy, setBusy] = React.useState(false);
  const download = async () => {
    setBusy(true);
    try {
      const url = await freshUrl(att, att.downloadUrl);
      if (!url) throw new Error("no url");
      triggerDownload(url, att.fileName);
    } catch {
      toast.error("Couldn't download this file. Please try again.");
    } finally {
      setBusy(false);
    }
  };
  const Icon = att.fileType.startsWith("video/") ? Film : FileText;
  return (
    <div data-testid="message-doc-row" className="flex items-center gap-2 rounded-lg border border-border bg-card p-2 text-card-foreground">
      <span className="flex h-11 w-11 shrink-0 flex-col items-center justify-center gap-0.5 rounded-md bg-muted ring-1 ring-border">
        <Icon className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
        <span data-testid="message-type-badge" className="text-[10px] font-semibold leading-none text-foreground">
          {typeLabel(att.fileType)}
        </span>
      </span>
      <span className="min-w-0 flex-1">
        <span className="line-clamp-2 break-words text-xs font-medium text-foreground">{att.fileName}</span>
        <span className="block text-xs text-muted-foreground">{formatBytes(att.fileSizeBytes)}</span>
      </span>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="h-11 w-11 shrink-0"
        aria-label={`Download ${att.fileName}`}
        disabled={busy}
        onClick={() => void download()}
      >
        <Download className="h-4 w-4" />
      </Button>
    </div>
  );
}

export function MessageAttachments({ attachments, className }: { attachments: MessageAttachment[]; className?: string }) {
  const [preview, setPreview] = React.useState<{ att: MessageAttachment; url: string } | null>(null);
  const images = attachments.filter(isImage);
  const docs = attachments.filter((a) => !isImage(a));
  if (attachments.length === 0) return null;

  return (
    <div className={cn("mt-2 space-y-2", className)} data-testid="message-attachments">
      {images.length > 0 && (
        <div className={cn("grid gap-1.5", images.length === 1 ? "w-40 sm:w-48 grid-cols-1" : "grid-cols-2 w-56 sm:w-72")}>
          {images.map((a) => (
            <ImageTile key={a.id} att={a} onOpen={(att, url) => setPreview({ att, url })} />
          ))}
        </div>
      )}
      {docs.map((a) => (
        <DocRow key={a.id} att={a} />
      ))}

      <Dialog open={!!preview} onOpenChange={(o) => !o && setPreview(null)}>
        <DialogContent className="max-w-3xl" showCloseButton={false}>
          <DialogHeader>
            <DialogTitle className="truncate">{preview?.att.fileName}</DialogTitle>
            <DialogDescription className="sr-only">Image preview</DialogDescription>
          </DialogHeader>
          {preview && (
            // eslint-disable-next-line @next/next/no-img-element -- signed backend URL
            <img
              src={preview.url}
              alt={preview.att.fileName}
              className="max-h-[65vh] w-full rounded-md bg-muted object-contain ring-1 ring-border"
            />
          )}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              className="min-h-11"
              onClick={() => preview && triggerDownload(preview.url, preview.att.fileName)}
            >
              <Download className="mr-2 h-4 w-4" /> Download
            </Button>
            <Button type="button" className="min-h-11" onClick={() => setPreview(null)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

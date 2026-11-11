/**
 * @file MessageBubble.tsx
 * @description Thread message bubble supporting self/other layout, 5-min grouping,
 * edited tags, soft-delete presentation, read-only reactions, and attachments.
 */
"use client";

import React, { useState, useRef, useEffect } from "react";
import { format, parseISO } from "date-fns";
import { FileIcon, Download, AlertCircle, Clock, Reply, Smile, X, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { Message, MessageAttachment } from "../types";
import { messagesClient } from "../client";

export interface MessageBubbleProps {
  message: Message;
  isSelf: boolean;
  showSender: boolean;
  onReply?: (message: Message) => void;
  onRetry?: (message: Message) => void;
  onAddReaction?: (messageId: string, emoji: string) => void;
  onRemoveReaction?: (messageId: string, emoji: string) => void;
}

const QUICK_EMOJIS = ["👍", "❤️", "😂", "🎉", "🚀", "👀"] as const;

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function ImageAttachmentView({
  attachment,
}: {
  attachment: MessageAttachment;
  isSelf?: boolean;
}) {
  const [src, setSrc] = useState(
    attachment.downloadUrl || attachment.thumbnailUrl || attachment.fileUrl
  );
  const [hasRetried, setHasRetried] = useState(false);
  const [isFailed, setIsFailed] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  // Close lightbox on Escape key
  useEffect(() => {
    if (!lightboxOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightboxOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [lightboxOpen]);

  const handleImageError = async () => {
    if (hasRetried) {
      setIsFailed(true);
      setIsLoading(false);
      return;
    }
    setHasRetried(true);
    try {
      if (attachment.id) {
        const res = await messagesClient.getAttachmentUrl(attachment.id);
        if (res.data?.downloadUrl) {
          setSrc(res.data.downloadUrl);
          setIsFailed(false);
          setIsLoading(false);
          return;
        }
      }
      setIsFailed(true);
    } catch {
      setIsFailed(true);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      <div
        className={cn(
          "group/img relative overflow-hidden rounded-xl border border-border/40 max-w-[280px] sm:max-w-sm bg-muted/20 cursor-pointer select-none",
          "min-h-[140px] aspect-video flex flex-col justify-between"
        )}
        onClick={() => !isFailed && setLightboxOpen(true)}
      >
        {isFailed ? (
          <div className="flex-1 flex flex-col items-center justify-center p-4 text-center text-xs text-muted-foreground gap-1.5">
            <AlertCircle className="w-5 h-5 text-destructive" />
            <span className="text-[11px]">Failed to load image</span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setHasRetried(false);
                setIsFailed(false);
                setIsLoading(true);
                handleImageError();
              }}
              className="text-primary underline text-[10px] cursor-pointer"
            >
              Retry
            </button>
          </div>
        ) : (
          <div className="relative flex-1 flex items-center justify-center overflow-hidden bg-black/5 dark:bg-black/20">
            {isLoading && (
              <div className="absolute inset-0 flex items-center justify-center">
                <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
              </div>
            )}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={src}
              alt={attachment.fileName}
              onLoad={() => setIsLoading(false)}
              onError={handleImageError}
              className={cn(
                "max-h-64 w-full object-cover transition-transform duration-200 group-hover/img:scale-[1.02]",
                isLoading ? "opacity-0" : "opacity-100"
              )}
              loading="lazy"
            />
          </div>
        )}

        {/* Footer with file name & size */}
        <div className="flex items-center justify-between p-1.5 bg-background/85 backdrop-blur-xs text-[10px] text-muted-foreground border-t border-border/30">
          <span className="truncate font-medium pr-2">{attachment.fileName}</span>
          <span className="shrink-0 font-mono">{formatBytes(attachment.fileSizeBytes)}</span>
        </div>
      </div>

      {/* Lightbox Modal */}
      {lightboxOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={attachment.fileName}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-xs p-4 animate-in fade-in"
          onClick={() => setLightboxOpen(false)}
        >
          <div
            className="relative max-w-4xl max-h-[90vh] flex flex-col items-center bg-card rounded-2xl overflow-hidden border border-border shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Lightbox Header */}
            <div className="w-full flex items-center justify-between px-4 py-3 border-b border-border bg-card/90">
              <div className="min-w-0 pr-4">
                <p className="font-semibold text-sm text-foreground truncate">{attachment.fileName}</p>
                <p className="text-xs text-muted-foreground font-mono">{formatBytes(attachment.fileSizeBytes)}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={src}
                  download={attachment.fileName}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary text-primary-foreground text-xs font-medium hover:opacity-90 transition-opacity"
                  title="Download image"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download</span>
                </a>
                <button
                  type="button"
                  onClick={() => setLightboxOpen(false)}
                  aria-label="Close lightbox"
                  className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Lightbox Image Body */}
            <div className="flex-1 overflow-auto p-4 flex items-center justify-center max-h-[calc(90vh-65px)]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={src}
                alt={attachment.fileName}
                className="max-h-[75vh] w-auto object-contain rounded-lg shadow-sm"
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function FileAttachmentCard({
  attachment,
  isSelf,
}: {
  attachment: MessageAttachment;
  isSelf: boolean;
}) {
  const downloadUrl = attachment.downloadUrl || attachment.fileUrl;
  return (
    <a
      href={downloadUrl}
      target="_blank"
      rel="noreferrer"
      download={attachment.fileName}
      className={cn(
        "flex items-center gap-2.5 p-2.5 rounded-xl border text-xs transition-colors max-w-sm",
        isSelf
          ? "bg-primary-foreground/15 border-primary-foreground/25 text-primary-foreground hover:bg-primary-foreground/20"
          : "bg-muted/60 border-border text-foreground hover:bg-muted"
      )}
    >
      <div className="p-2 rounded-lg bg-background/50 shrink-0">
        <FileIcon className="w-4 h-4 opacity-80" />
      </div>
      <div className="min-w-0 flex-1">
        <span className="truncate block font-medium text-xs">{attachment.fileName}</span>
        <span className="text-[10px] opacity-75 font-mono">
          {formatBytes(attachment.fileSizeBytes)}
        </span>
      </div>
      <Download className="w-4 h-4 shrink-0 opacity-70 hover:opacity-100 transition-opacity" />
    </a>
  );
}

export function MessageBubble({
  message,
  isSelf,
  showSender,
  onReply,
  onRetry,
  onAddReaction,
  onRemoveReaction,
}: MessageBubbleProps) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const pickerRef = useRef<HTMLDivElement>(null);

  // Close reaction picker on outside click
  useEffect(() => {
    if (!pickerOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) {
        setPickerOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [pickerOpen]);
  let timeStr = "";
  try {
    const d = parseISO(message.createdAt);
    if (!isNaN(d.getTime())) {
      timeStr = format(d, "h:mm a");
    }
  } catch {
    timeStr = "";
  }

  const senderName = message.sender
    ? `${message.sender.firstName} ${message.sender.lastName}`.trim()
    : "Unknown";

  const isSending = message.status === "sending";
  const isFailed = message.status === "failed";

  return (
    <div
      data-slot="message-bubble"
      className={cn(
        "group relative flex flex-col max-w-[85%] sm:max-w-[75%]",
        isSelf ? "ml-auto items-end" : "mr-auto items-start",
        showSender ? "mt-3" : "mt-0.5"
      )}
    >
      {/* Sender name for other users */}
      {!isSelf && showSender && message.sender && (
        <span className="text-[11px] font-semibold text-foreground/80 mb-1 ml-1 select-none">
          {senderName}
        </span>
      )}

      {/* Main bubble */}
      <div
        className={cn(
          "relative px-3.5 py-2 text-xs leading-relaxed shadow-2xs transition-all",
          isSelf
            ? "bg-primary text-primary-foreground rounded-2xl rounded-tr-xs"
            : "bg-card text-card-foreground border border-border rounded-2xl rounded-tl-xs",
          message.isDeleted && "opacity-75 italic",
          isSending && "opacity-70",
          isFailed && "border-destructive/60 bg-destructive/10 text-destructive-foreground"
        )}
      >
        {/* Reply Quote Preview */}
        {message.parentMessage && (
          <div
            className={cn(
              "mb-1.5 p-1.5 rounded text-[11px] border-l-2 bg-black/5 dark:bg-white/5",
              isSelf ? "border-primary-foreground/50 text-primary-foreground/90" : "border-primary text-foreground/80"
            )}
          >
            <span className="font-semibold block text-[10px]">
              {message.parentMessage.sender
                ? `${message.parentMessage.sender.firstName} ${message.parentMessage.sender.lastName || ""}`.trim()
                : "Replying to message"}
            </span>
            <p className="truncate line-clamp-1 italic">{message.parentMessage.body}</p>
          </div>
        )}

        {/* Message body with unbreakable string & long URL protection */}
        {message.body ? (
          <p
            data-slot="message-bubble-body"
            className="whitespace-pre-wrap break-words break-all [overflow-wrap:anywhere] max-w-full"
          >
            {message.body}
          </p>
        ) : null}

        {/* Read-only Attachments */}
        {!message.isDeleted && message.attachments && message.attachments.length > 0 && (
          <div className={cn("space-y-2", message.body && "mt-2")}>
            {message.attachments.map((att) => {
              const isImage =
                att.fileType?.startsWith("image/") ||
                /\.(jpe?g|png|webp|gif)$/i.test(att.fileName || "");

              if (isImage) {
                return <ImageAttachmentView key={att.id} attachment={att} isSelf={isSelf} />;
              }

              return <FileAttachmentCard key={att.id} attachment={att} isSelf={isSelf} />;
            })}
          </div>
        )}

        {/* Timestamp, Edited label & Status indicators */}
        <div
          className={cn(
            "flex items-center justify-end gap-1 mt-1 text-[9px] font-medium select-none",
            isSelf ? "text-primary-foreground/75" : "text-muted-foreground"
          )}
        >
          {isSending && <Clock className="w-2.5 h-2.5 animate-pulse shrink-0" />}
          {message.isEdited && <span>(edited)</span>}
          <span>{timeStr}</span>
        </div>

        {/* Quick Actions (Reaction & Reply) on Hover */}
        {!message.isDeleted && !isSending && !isFailed && (
          <div
            className={cn(
              "absolute top-1 flex items-center gap-1 z-20 transition-opacity",
              pickerOpen ? "opacity-100" : "opacity-0 group-hover:opacity-100",
              isSelf ? "-left-16" : "-right-16"
            )}
          >
            {/* Quick Reaction Button */}
            {(onAddReaction || onRemoveReaction) && (
              <div className="relative" ref={pickerRef}>
                <button
                  type="button"
                  data-slot="message-reaction-trigger"
                  onClick={() => setPickerOpen((prev) => !prev)}
                  title="Add reaction"
                  className="p-1 rounded-full bg-background/90 hover:bg-background border border-border text-muted-foreground hover:text-foreground cursor-pointer shadow-xs transition-colors"
                >
                  <Smile className="w-3 h-3" />
                </button>

                {/* Emoji Quick Picker Dropdown */}
                {pickerOpen && (
                  <div
                    data-slot="message-reaction-picker"
                    className={cn(
                      "absolute bottom-full mb-1.5 flex items-center gap-1 p-1 bg-popover/95 backdrop-blur-xs rounded-full border border-border shadow-md z-30 animate-in fade-in zoom-in-95",
                      isSelf ? "right-0" : "left-0"
                    )}
                  >
                    {QUICK_EMOJIS.map((emoji) => (
                      <button
                        key={emoji}
                        type="button"
                        onClick={() => {
                          onAddReaction?.(message.id, emoji);
                          setPickerOpen(false);
                        }}
                        className="w-7 h-7 flex items-center justify-center text-sm rounded-full hover:bg-muted transition-transform hover:scale-125 cursor-pointer"
                        title={emoji}
                      >
                        {emoji}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Quick Reply Action Button */}
            {onReply && (
              <button
                type="button"
                onClick={() => onReply(message)}
                title="Reply to message"
                className="p-1 rounded-full bg-background/90 hover:bg-background border border-border text-muted-foreground hover:text-foreground cursor-pointer shadow-xs transition-colors"
              >
                <Reply className="w-3 h-3" />
              </button>
            )}
          </div>
        )}
      </div>

      {/* Failure & Tap to Retry */}
      {isFailed && (
        <div className="flex items-center gap-1.5 mt-1 px-1 text-[11px] text-destructive">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          <span>{message.errorMessage || "Failed to send."}</span>
          {onRetry && (
            <button
              type="button"
              onClick={() => onRetry(message)}
              className="font-semibold underline cursor-pointer hover:opacity-80"
            >
              Tap to retry
            </button>
          )}
        </div>
      )}

      {/* Clickable Emoji Reactions */}
      {!message.isDeleted && message.reactions && message.reactions.length > 0 && (
        <div className="flex items-center flex-wrap gap-1 mt-1 px-1">
          {message.reactions.map((r, i) => (
            <button
              key={`${r.reaction}-${i}`}
              type="button"
              data-slot="message-reaction-pill"
              data-has-reacted={r.hasReacted ? "true" : undefined}
              onClick={() => {
                if (r.hasReacted) {
                  onRemoveReaction?.(message.id, r.reaction);
                } else {
                  onAddReaction?.(message.id, r.reaction);
                }
              }}
              className={cn(
                "inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] border cursor-pointer select-none transition-all active:scale-95",
                r.hasReacted
                  ? "bg-primary/10 border-primary/40 text-primary font-semibold hover:bg-primary/15"
                  : "bg-card border-border text-muted-foreground font-normal hover:bg-muted/80 hover:text-foreground"
              )}
              title={r.hasReacted ? `Remove ${r.reaction}` : `React with ${r.reaction}`}
            >
              <span>{r.reaction}</span>
              <span className="text-[10px]">{r.count}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

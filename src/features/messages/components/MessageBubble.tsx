/**
 * @file MessageBubble.tsx
 * @description Thread message bubble supporting self/other layout, 5-min grouping,
 * edited tags, soft-delete presentation, read-only reactions, and attachments.
 */
"use client";

import React from "react";
import { format, parseISO } from "date-fns";
import { FileIcon, Download, AlertCircle, Clock, Reply } from "lucide-react";
import { cn } from "@/lib/utils";
import { Message } from "../types";

export interface MessageBubbleProps {
  message: Message;
  isSelf: boolean;
  showSender: boolean;
  onReply?: (message: Message) => void;
  onRetry?: (message: Message) => void;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function MessageBubble({
  message,
  isSelf,
  showSender,
  onReply,
  onRetry,
}: MessageBubbleProps) {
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
        <p
          data-slot="message-bubble-body"
          className="whitespace-pre-wrap break-words break-all [overflow-wrap:anywhere] max-w-full"
        >
          {message.body}
        </p>

        {/* Read-only Attachments */}
        {!message.isDeleted && message.attachments && message.attachments.length > 0 && (
          <div className="mt-2 space-y-1.5">
            {message.attachments.map((att) => (
              <a
                key={att.id}
                href={att.downloadUrl}
                target="_blank"
                rel="noreferrer"
                className={cn(
                  "flex items-center gap-2 p-2 rounded-lg border text-[11px] transition-colors",
                  isSelf
                    ? "bg-primary-foreground/10 border-primary-foreground/20 text-primary-foreground hover:bg-primary-foreground/20"
                    : "bg-muted/50 border-border text-foreground hover:bg-muted"
                )}
              >
                <FileIcon className="w-4 h-4 shrink-0 opacity-80" />
                <span className="truncate flex-1 font-medium">{att.fileName}</span>
                <span className="text-[10px] opacity-70 shrink-0">
                  {formatBytes(att.fileSizeBytes)}
                </span>
                <Download className="w-3.5 h-3.5 shrink-0 opacity-80" />
              </a>
            ))}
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

        {/* Quick Reply Action Button on Hover */}
        {!message.isDeleted && onReply && (
          <button
            type="button"
            onClick={() => onReply(message)}
            title="Reply to message"
            className={cn(
              "absolute top-1 p-1 rounded-full bg-background/80 hover:bg-background border border-border text-muted-foreground hover:text-foreground opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer shadow-xs",
              isSelf ? "-left-7" : "-right-7"
            )}
          >
            <Reply className="w-3 h-3" />
          </button>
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

      {/* Read-only Emoji Reactions */}
      {!message.isDeleted && message.reactions && message.reactions.length > 0 && (
        <div className="flex items-center flex-wrap gap-1 mt-1 px-1">
          {message.reactions.map((r, i) => (
            <span
              key={`${r.reaction}-${i}`}
              data-has-reacted={r.hasReacted ? "true" : undefined}
              className={cn(
                "inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] border select-none transition-colors",
                r.hasReacted
                  ? "bg-primary/10 border-primary/40 text-primary font-semibold"
                  : "bg-card border-border text-muted-foreground font-normal"
              )}
            >
              <span>{r.reaction}</span>
              <span>{r.count}</span>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

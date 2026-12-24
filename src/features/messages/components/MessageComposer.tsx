/**
 * @file MessageComposer.tsx
 * @description Auto-growing composer component adhering strictly to F4 requirements:
 * - Enter sends, Shift+Enter newlines on desktop
 * - 44px tap targets and 16px font on coarse pointer (touch)
 * - 10,000 char maximum length limit
 * - Whitespace-only disabled
 * - Scoped localStorage drafts per tenantId + userId + conversationId
 * - RBAC permission check (replaces composer with locked notice for Viewer accounts)
 * - Effective permissions: a KNOWN list without messages.send disables the composer and says why
 * - Quoted reply-to bar with cancel button
 */
"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { Send, X, Lock, CornerDownLeft, Paperclip, FileText, Film, Loader2, AlertTriangle, RotateCw, Upload } from "lucide-react";
import { toast } from "sonner";
import { useAuthStore } from "@/stores/authStore";
import { useCan } from "@/features/auth/hooks/useCan";
import { ACCESS_COPY } from "@/features/auth/accessCopy";
import { getMessagesStorageKey } from "../keys";
import { Message, MessageAttachment } from "../types";
import { ATTACHMENT_ACCEPT } from "@/features/attachments/hooks/useAttachments";
import { formatBytes, typeLabel } from "@/features/attachments/components/AttachmentsPanel";
import { useComposerAttachments, MAX_CHAT_ATTACHMENTS } from "../hooks/useComposerAttachments";
import { messagesRealtime } from "../realtime";
import { cn } from "@/lib/utils";

export interface MessageComposerProps {
  conversationId: string;
  onSend: (content: {
    body: string;
    parentMessageId?: string | null;
    parentMessage?: Message | null;
    attachmentKeys?: string[];
    attachments?: MessageAttachment[];
  }) => Promise<void> | void;
  replyingTo?: Message | null;
  onCancelReply?: () => void;
  disabled?: boolean;
}

const MAX_MESSAGE_LENGTH = 10000;

export function MessageComposer({
  conversationId,
  onSend,
  replyingTo = null,
  onCancelReply,
  disabled = false,
}: MessageComposerProps) {
  const { user } = useAuthStore();
  // false only when the effective permission list is known and lacks messages.send; unknown keeps it enabled
  const sendLocked = useCan("messages.send") === false;
  const isDisabled = disabled || sendLocked;
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const att = useComposerAttachments(conversationId);

  // Scoped draft storage key — only created when user is authenticated
  const draftKey =
    user?.tenantId && user?.id
      ? getMessagesStorageKey("draft", user.tenantId, user.id, conversationId)
      : null;

  // Typing indicator debounce & stop management
  const isTypingRef = useRef(false);
  const typingTimerRef = useRef<NodeJS.Timeout | null>(null);

  const emitTypingStart = useCallback(() => {
    if (!isTypingRef.current) {
      isTypingRef.current = true;
      messagesRealtime.startTyping(conversationId);
    }
    if (typingTimerRef.current) {
      clearTimeout(typingTimerRef.current);
    }
    // Auto-stop typing broadcast after 3 seconds of idle
    typingTimerRef.current = setTimeout(() => {
      isTypingRef.current = false;
      messagesRealtime.stopTyping(conversationId);
    }, 3000);
  }, [conversationId]);

  const emitTypingStop = useCallback(() => {
    if (typingTimerRef.current) {
      clearTimeout(typingTimerRef.current);
      typingTimerRef.current = null;
    }
    if (isTypingRef.current) {
      isTypingRef.current = false;
      messagesRealtime.stopTyping(conversationId);
    }
  }, [conversationId]);

  // Stop typing on unmount or conversation switch
  useEffect(() => {
    return () => {
      emitTypingStop();
    };
  }, [conversationId, emitTypingStop]);

  // Read initial draft from localStorage without setState in effect
  const [body, setBody] = useState(() => {
    if (typeof window === "undefined" || !user?.tenantId || !user?.id) return "";
    try {
      const key = getMessagesStorageKey("draft", user.tenantId, user.id, conversationId);
      return localStorage.getItem(key) || "";
    } catch {
      return "";
    }
  });

  // Track conversation switch to load corresponding draft during render
  const [prevConversationId, setPrevConversationId] = useState(conversationId);
  if (prevConversationId !== conversationId) {
    setPrevConversationId(conversationId);
    let nextDraft = "";
    if (typeof window !== "undefined" && draftKey) {
      try {
        nextDraft = localStorage.getItem(draftKey) || "";
      } catch {
        nextDraft = "";
      }
    }
    setBody(nextDraft);
  }

  // Save draft to localStorage on text change
  const updateBody = (newText: string) => {
    setBody(newText);
    if (newText.trim().length > 0) {
      emitTypingStart();
    } else {
      emitTypingStop();
    }

    if (typeof window === "undefined" || !draftKey) return;
    try {
      if (newText.trim().length === 0) {
        localStorage.removeItem(draftKey);
      } else {
        localStorage.setItem(draftKey, newText);
      }
    } catch {
      // Storage quota safeguard
    }
  };

  // Auto-grow textarea height
  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    textarea.style.height = "auto";
    const nextHeight = Math.min(textarea.scrollHeight, 160);
    textarea.style.height = `${Math.max(nextHeight, 38)}px`;
  }, [body]);

  const hasContent = body.trim().length > 0 || att.ready.length > 0;
  const canSend =
    hasContent && body.length <= MAX_MESSAGE_LENGTH && !isDisabled && !isSubmitting && !att.isUploading && !att.hasFailed;

  const handleSend = async () => {
    if (!canSend) return;
    const textToSend = body.trim();
    emitTypingStop();
    setIsSubmitting(true);

    try {
      const sending = att.ready;
      await onSend({
        body: textToSend,
        parentMessageId: replyingTo?.id || null,
        parentMessage: replyingTo || null,
        ...(sending.length > 0
          ? {
              attachmentKeys: sending.map((i) => i.key as string),
              attachments: sending.map((i) => ({
                id: i.key as string,
                fileName: i.file.name,
                fileType: i.file.type,
                fileSizeBytes: i.file.size,
                downloadUrl: i.previewUrl ?? "",
                thumbnailUrl: i.previewUrl ?? null,
              })),
            }
          : {}),
      });
      att.clear();

      // Clear draft on successful optimistic dispatch
      setBody("");
      if (typeof window !== "undefined" && draftKey) {
        try {
          localStorage.removeItem(draftKey);
        } catch {
          // ignore
        }
      }
      onCancelReply?.();

      if (textareaRef.current) {
        textareaRef.current.style.height = "38px";
        textareaRef.current.focus();
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to send message";
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const files = Array.from(e.clipboardData?.files ?? []).filter((f) => f.type.startsWith("image/"));
    if (files.length > 0) {
      e.preventDefault();
      att.addFiles(files);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    // Desktop: Enter sends, Shift+Enter inserts newline
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  // Viewer accounts lack posting capability
  const isViewer = !user || user.accountType === "Viewer";
  if (isViewer) {
    return (
      <div className="p-3 border-t border-border bg-muted/40 text-center select-none shrink-0">
        <div className="flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
          <Lock className="w-3.5 h-3.5" />
          <span>You don&apos;t have permission to post messages in this conversation.</span>
        </div>
      </div>
    );
  }

  const isNearLimit = body.length > 8000;

  return (
    <div
      className="relative flex flex-col border-t border-border bg-card/90 backdrop-blur-xs p-2.5 sm:p-3 shrink-0"
      data-testid="message-composer"
      onDragOver={(e) => {
        if (isDisabled || !e.dataTransfer?.types?.includes("Files")) return;
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDragging(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        if (!isDisabled && e.dataTransfer?.files?.length) att.addFiles(e.dataTransfer.files);
      }}
    >
      {dragging && (
        <div
          data-testid="composer-drop-overlay"
          className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center rounded-lg border-2 border-dashed border-primary bg-background/85 backdrop-blur-sm"
        >
          <p className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <Upload className="h-5 w-5 text-primary" aria-hidden="true" /> Drop to attach
          </p>
        </div>
      )}
      {/* Selected files */}
      {att.items.length > 0 && (
        <ul className="mb-2 flex max-h-40 flex-col gap-1.5 overflow-y-auto" aria-label="Files to send" data-testid="composer-chips">
          {att.items.map((i) => (
            <li
              key={i.id}
              data-testid="composer-chip"
              data-status={i.status}
              className={cn(
                "flex items-center gap-2 rounded-lg border p-1.5 text-xs",
                i.status === "failed" ? "border-destructive/50 bg-destructive/10" : "border-border bg-card"
              )}
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-md bg-muted ring-1 ring-border">
                {i.previewUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element -- local blob preview
                  <img src={i.previewUrl} alt="" className="h-full w-full object-cover" />
                ) : i.file.type.startsWith("video/") ? (
                  <Film className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
                ) : (
                  <FileText className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
                )}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium text-foreground">{i.file.name}</span>
                {i.status === "uploading" ? (
                  <span className="mt-1 flex items-center gap-1.5 text-muted-foreground" role="status">
                    <Loader2 className="h-3 w-3 animate-spin motion-reduce:animate-none" aria-hidden="true" /> Uploading…
                    <span className="h-1 flex-1 overflow-hidden rounded-full bg-muted" aria-hidden="true">
                      <span className="block h-full w-1/3 animate-pulse rounded-full bg-primary motion-reduce:animate-none" />
                    </span>
                  </span>
                ) : i.status === "failed" ? (
                  <span className="flex items-center gap-1 text-destructive" role="alert">
                    <AlertTriangle className="h-3 w-3 shrink-0" aria-hidden="true" />
                    <span className="truncate">Upload failed{i.error && i.error !== "Upload failed" ? `: ${i.error}` : ""}</span>
                  </span>
                ) : (
                  <span className="text-muted-foreground">
                    {i.file.type.startsWith("image/") ? "IMAGE" : typeLabel(i.file.type)} · {formatBytes(i.file.size)} · Ready
                  </span>
                )}
              </span>
              {i.status === "failed" && (
                <button
                  type="button"
                  onClick={() => att.retry(i.id)}
                  aria-label={`Retry ${i.file.name}`}
                  className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-md text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <RotateCw className="h-4 w-4" />
                </button>
              )}
              <button
                type="button"
                onClick={() => att.remove(i.id)}
                aria-label={`Remove ${i.file.name}`}
                className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <X className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
      )}

      {/* Reply-to Quote Bar */}
      {replyingTo && (
        <div className="flex items-center justify-between gap-2 px-3 py-1.5 mb-2 rounded-md bg-muted/60 border border-border text-xs select-none animate-in fade-in slide-in-from-bottom-1">
          <div className="min-w-0 flex items-center gap-1.5">
            <CornerDownLeft className="w-3.5 h-3.5 text-primary shrink-0" />
            <span className="font-semibold truncate">
              {replyingTo.sender
                ? `${replyingTo.sender.firstName} ${replyingTo.sender.lastName || ""}`.trim()
                : "Replying to message"}
              :
            </span>
            <span className="truncate text-muted-foreground italic">{replyingTo.body}</span>
          </div>
          <button
            type="button"
            onClick={onCancelReply}
            className="p-1 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer shrink-0"
            aria-label="Cancel reply"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Main Composer Row */}
      <div className="flex items-end gap-2 relative">
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept={ATTACHMENT_ACCEPT}
          className="hidden"
          data-testid="composer-file-input"
          onChange={(e) => {
            if (e.target.files) att.addFiles(e.target.files);
            e.target.value = "";
          }}
        />
        <button
          type="button"
          data-slot="message-composer-attach"
          onClick={() => fileInputRef.current?.click()}
          disabled={isDisabled || isSubmitting || att.items.length >= MAX_CHAT_ATTACHMENTS}
          aria-label="Attach files"
          className="flex min-h-[44px] min-w-[44px] shrink-0 cursor-pointer items-center justify-center rounded-xl border border-input bg-background text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-40 sm:min-h-[32px] sm:min-w-[32px]"
        >
          <Paperclip className="h-4 w-4" />
        </button>
        <div className="flex-1 relative flex flex-col">
          <textarea
            ref={textareaRef}
            data-slot="message-composer-textarea"
            value={body}
            onChange={(e) => updateBody(e.target.value)}
            onKeyDown={handleKeyDown}
            onPaste={handlePaste}
            onBlur={emitTypingStop}
            disabled={isDisabled || isSubmitting}
            placeholder={
              sendLocked
                ? ACCESS_COPY.messages.composerLockedShort
                : replyingTo
                  ? "Write a reply..."
                  : "Type a message..."
            }
            aria-describedby={sendLocked ? "message-composer-locked" : undefined}
            rows={1}
            maxLength={MAX_MESSAGE_LENGTH}
            className={cn(
              "w-full resize-none rounded-xl border border-input bg-background px-3 py-2 text-xs sm:text-sm text-foreground",
              "placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring focus-visible:border-ring",
              "transition-all leading-relaxed",
              // 16px font on coarse pointer to prevent iOS safari auto-zoom
              "[body[data-pointer=coarse]_&]:text-base"
            )}
          />

          {/* Near limit warning indicator */}
          {isNearLimit && (
            <span className="absolute bottom-1 right-2 text-[10px] text-muted-foreground font-mono bg-background/80 px-1 rounded">
              {body.length} / {MAX_MESSAGE_LENGTH}
            </span>
          )}
        </div>

        {/* Send Button */}
        <button
          type="button"
          data-slot="message-composer-send"
          onClick={handleSend}
          disabled={!canSend}
          aria-label="Send message"
          title={att.isUploading ? "Wait for uploads to finish" : att.hasFailed ? "Retry or remove failed files" : undefined}
          className={cn(
            "flex items-center justify-center rounded-xl bg-primary text-primary-foreground font-medium transition-all shrink-0 cursor-pointer shadow-xs",
            // 44px tap target on touch / mobile
            "w-9 h-9 sm:w-8 sm:h-8",
            "min-h-[44px] min-w-[44px] sm:min-h-[32px] sm:min-w-[32px]",
            !canSend && "opacity-40 cursor-not-allowed shadow-none"
          )}
        >
          <Send className="w-4 h-4" />
        </button>
      </div>

      {sendLocked && (
        <p
          id="message-composer-locked"
          role="status"
          data-slot="message-composer-locked"
          className="mt-2 flex items-start gap-1.5 text-xs text-muted-foreground"
        >
          <Lock className="w-3.5 h-3.5 mt-0.5 shrink-0" aria-hidden="true" />
          <span>{ACCESS_COPY.messages.composerLocked}</span>
        </p>
      )}
    </div>
  );
}

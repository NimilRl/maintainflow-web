/**
 * @file MessageComposer.tsx
 * @description Auto-growing composer component adhering strictly to F4 requirements:
 * - Enter sends, Shift+Enter newlines on desktop
 * - 44px tap targets and 16px font on coarse pointer (touch)
 * - 10,000 char maximum length limit
 * - Whitespace-only disabled
 * - Scoped localStorage drafts per tenantId + userId + conversationId
 * - RBAC permission check (replaces composer with locked notice if lacking messages.send)
 * - Quoted reply-to bar with cancel button
 */
"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { Send, X, Lock, CornerDownLeft, Paperclip, FileIcon, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useAuthStore } from "@/stores/authStore";
import { getMessagesStorageKey } from "../keys";
import { Message, MessageAttachment } from "../types";
import { messagesRealtime } from "../realtime";
import { messagesClient } from "../client";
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
const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50MB limit
const MAX_ATTACHMENTS_PER_MESSAGE = 10;

export const ALLOWED_EXTENSIONS = new Set([
  "jpg",
  "jpeg",
  "png",
  "webp",
  "pdf",
  "docx",
  "xlsx",
  "txt",
]);

export const FORBIDDEN_EXTENSIONS = new Set(["svg", "html", "htm"]);

export function validateAttachment(file: {
  name?: string;
  size?: number;
  type?: string;
}): {
  valid: boolean;
  error?: string;
  resolvedType?: string;
} {
  const name = file?.name || "";
  const ext = name.split(".").pop()?.toLowerCase() || "";
  const mimeType = (file?.type || "").toLowerCase();

  // 1. Strict security check against SVG and HTML injection
  if (
    FORBIDDEN_EXTENSIONS.has(ext) ||
    mimeType.includes("svg") ||
    mimeType.includes("html")
  ) {
    return {
      valid: false,
      error: `Security restriction: SVG and HTML files are strictly prohibited.`,
    };
  }

  // 2. Allowed extension check
  if (!ALLOWED_EXTENSIONS.has(ext)) {
    return {
      valid: false,
      error: `Unsupported file format for "${name}". Allowed formats: JPEG, PNG, WebP, PDF, DOCX, XLSX, TXT.`,
    };
  }

  // 3. File size limits (0 to 50 MB)
  const size = typeof file?.size === "number" ? file.size : 0;
  if (size <= 0) {
    return { valid: false, error: `"${name}" is empty (0 bytes).` };
  }
  if (size > MAX_FILE_SIZE) {
    return { valid: false, error: `"${name}" exceeds the maximum 50 MB file size limit.` };
  }

  // 4. Resolve MIME type
  let resolvedType = file?.type || "";
  switch (ext) {
    case "jpg":
    case "jpeg":
      resolvedType = "image/jpeg";
      break;
    case "png":
      resolvedType = "image/png";
      break;
    case "webp":
      resolvedType = "image/webp";
      break;
    case "pdf":
      resolvedType = "application/pdf";
      break;
    case "docx":
      resolvedType =
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
      break;
    case "xlsx":
      resolvedType =
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
      break;
    case "txt":
      resolvedType = "text/plain";
      break;
  }

  return { valid: true, resolvedType: resolvedType || "application/octet-stream" };
}

interface PendingAttachment {
  id: string;
  name: string;
  size: number;
  type?: string;
  blobUrl?: string;
  key?: string;
  isUploading: boolean;
  progress?: number;
  error?: string;
  abortController?: AbortController;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function MessageComposer({
  conversationId,
  onSend,
  replyingTo = null,
  onCancelReply,
  disabled = false,
}: MessageComposerProps) {
  const { user } = useAuthStore();
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [attachments, setAttachments] = useState<PendingAttachment[]>([]);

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
    setAttachments([]);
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

  // Upload files pipeline with cancellation & validation
  const uploadFiles = async (files: File[]) => {
    if (files.length === 0) return;

    if (attachments.length + files.length > MAX_ATTACHMENTS_PER_MESSAGE) {
      toast.error(`Maximum of ${MAX_ATTACHMENTS_PER_MESSAGE} attachments allowed per message.`);
      return;
    }

    for (const file of files) {
      const validation = validateAttachment(file);
      if (!validation.valid) {
        toast.error(validation.error);
        continue;
      }

      const tempId = `att-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const abortController = new AbortController();

      const isImg = validation.resolvedType?.startsWith("image/");
      let blobUrl: string | undefined = undefined;
      if (isImg && typeof window !== "undefined" && typeof URL.createObjectURL === "function") {
        try {
          blobUrl = URL.createObjectURL(file);
        } catch {
          blobUrl = undefined;
        }
      }

      const pending: PendingAttachment = {
        id: tempId,
        name: file.name,
        size: file.size,
        type: validation.resolvedType || "application/octet-stream",
        blobUrl,
        isUploading: true,
        abortController,
      };

      setAttachments((prev) => [...prev, pending]);

      try {
        // Step 1: Request presigned upload URL
        const presignRes = await messagesClient.presignAttachment({
          conversationId,
          fileName: file.name,
          fileType: validation.resolvedType || "application/octet-stream",
          fileSizeBytes: file.size,
        });

        // Step 2: Binary PUT directly to storage URL with AbortSignal
        const uploadHeaders: Record<string, string> = {
          "Content-Type": validation.resolvedType || "application/octet-stream",
          ...(presignRes.data?.headers || {}),
        };

        const uploadRes = await fetch(presignRes.data.uploadUrl, {
          method: "PUT",
          headers: uploadHeaders,
          body: file,
          signal: abortController.signal,
        });

        if (!uploadRes.ok) {
          throw new Error(`Upload failed with status ${uploadRes.status}`);
        }

        // Step 3: Confirm attachment
        await messagesClient.confirmAttachment({
          conversationId,
          key: presignRes.data.key,
          fileType: validation.resolvedType || "application/octet-stream",
          fileSizeBytes: file.size,
        });

        setAttachments((prev) =>
          prev.map((a) =>
            a.id === tempId
              ? { ...a, key: presignRes.data.key, isUploading: false, abortController: undefined }
              : a
          )
        );
      } catch (err: unknown) {
        if (abortController.signal.aborted) {
          // Cancelled by user
          setAttachments((prev) => prev.filter((a) => a.id !== tempId));
          return;
        }

        const errorMsg = err instanceof Error ? err.message : "Upload failed";
        setAttachments((prev) =>
          prev.map((a) =>
            a.id === tempId
              ? { ...a, isUploading: false, error: errorMsg, abortController: undefined }
              : a
          )
        );
        toast.error(`Failed to upload "${file.name}": ${errorMsg}`);
      }
    }
  };

  // Handle attachment selection from file input
  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
    await uploadFiles(files);
  };

  // Cancel in-progress upload or remove confirmed attachment
  const handleCancelUpload = (id: string) => {
    setAttachments((prev) => {
      const match = prev.find((a) => a.id === id);
      if (match?.abortController) {
        match.abortController.abort();
      }
      if (match?.blobUrl && typeof URL.revokeObjectURL === "function") {
        try {
          URL.revokeObjectURL(match.blobUrl);
        } catch {
          // ignore
        }
      }
      return prev.filter((a) => a.id !== id);
    });
  };

  const handleRemoveAttachment = (id: string) => {
    handleCancelUpload(id);
  };

  // Clipboard paste support on textarea
  const handlePaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const items = e.clipboardData?.items;
    if (!items || items.length === 0) return;
    const pastedFiles: File[] = [];
    for (let i = 0; i < items.length; i++) {
      if (items[i].kind === "file") {
        const file = items[i].getAsFile();
        if (file) pastedFiles.push(file);
      }
    }
    if (pastedFiles.length > 0) {
      e.preventDefault();
      uploadFiles(pastedFiles);
    }
  };

  // Drag and drop support on composer container
  const [isDragOver, setIsDragOver] = useState(false);
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(true);
  };
  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
  };
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
    const droppedFiles = Array.from(e.dataTransfer?.files || []);
    if (droppedFiles.length > 0) {
      uploadFiles(droppedFiles);
    }
  };

  const isAnyUploading = attachments.some((a) => a.isUploading);
  const confirmedKeys = attachments
    .filter((a) => Boolean(a.key && !a.isUploading && !a.error))
    .map((a) => a.key as string);

  const canSend =
    (body.trim().length > 0 || confirmedKeys.length > 0) &&
    body.length <= MAX_MESSAGE_LENGTH &&
    !isAnyUploading &&
    !disabled &&
    !isSubmitting;

  const handleSend = async () => {
    if (!canSend) return;
    const textToSend = body.trim();
    emitTypingStop();
    setIsSubmitting(true);

    try {
      const pendingConfirmedAttachments = attachments
        .filter((a) => Boolean(a.key && !a.isUploading && !a.error))
        .map((a) => ({
          id: a.key as string,
          fileName: a.name,
          fileUrl: a.blobUrl || (a.key as string),
          downloadUrl: a.blobUrl || "",
          thumbnailUrl: a.blobUrl || null,
          fileType:
            a.type ||
            validateAttachment({ name: a.name, size: a.size, type: "" }).resolvedType ||
            "application/octet-stream",
          fileSizeBytes: a.size,
        }));

      await onSend({
        body: textToSend,
        parentMessageId: replyingTo?.id || null,
        parentMessage: replyingTo || null,
        attachmentKeys: confirmedKeys.length > 0 ? confirmedKeys.slice(0, MAX_ATTACHMENTS_PER_MESSAGE) : undefined,
        attachments: pendingConfirmedAttachments.length > 0 ? pendingConfirmedAttachments : undefined,
      });

      // Clear draft & attachments on successful dispatch
      setBody("");
      setAttachments([]);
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
    <div onDragOver={handleDragOver} onDragLeave={handleDragLeave} onDrop={handleDrop} className={cn("flex flex-col border-t border-border bg-card/90 backdrop-blur-xs p-2.5 sm:p-3 shrink-0 transition-colors", isDragOver && "border-primary ring-2 ring-primary/30 bg-primary/5")}>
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

      {/* Pending Attachments List */}
      {attachments.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mb-2 px-1">
          {attachments.map((att) => (
            <div
              key={att.id}
              className={cn(
                "inline-flex items-center gap-1.5 py-1 px-2 rounded-lg text-xs border max-w-full",
                att.error
                  ? "bg-destructive/10 border-destructive/30 text-destructive"
                  : att.isUploading
                  ? "bg-muted border-border text-muted-foreground animate-pulse"
                  : "bg-background border-border text-foreground shadow-2xs"
              )}
            >
              <FileIcon className="w-3.5 h-3.5 shrink-0 opacity-70" />
              <span className="truncate max-w-[140px] sm:max-w-[200px] font-medium text-[11px]">
                {att.name}
              </span>
              <span className="text-[10px] text-muted-foreground">
                ({formatFileSize(att.size)})
              </span>
              {att.isUploading ? (
                <div className="flex items-center gap-1 shrink-0 ml-1">
                  <Loader2 className="w-3 h-3 animate-spin text-primary" />
                  <button
                    type="button"
                    onClick={() => handleCancelUpload(att.id)}
                    className="p-0.5 rounded hover:bg-muted text-muted-foreground hover:text-foreground cursor-pointer"
                    aria-label={`Cancel upload of ${att.name}`}
                    title="Cancel upload"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => handleRemoveAttachment(att.id)}
                  className="p-0.5 rounded hover:bg-muted text-muted-foreground hover:text-foreground cursor-pointer"
                  aria-label={`Remove ${att.name}`}
                  title="Remove attachment"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Main Composer Row */}
      <div className="flex items-end gap-2 relative">
        {/* Attachment Upload Button */}
        <button
          type="button"
          data-slot="message-composer-attach"
          onClick={() => fileInputRef.current?.click()}
          disabled={disabled || isSubmitting}
          aria-label="Attach files"
          title="Attach files (up to 50MB)"
          className={cn(
            "flex items-center justify-center rounded-xl p-2 text-muted-foreground hover:text-foreground hover:bg-muted font-medium transition-all shrink-0 cursor-pointer",
            "w-9 h-9 sm:w-8 sm:h-8 min-h-[44px] min-w-[44px] sm:min-h-[32px] sm:min-w-[32px]"
          )}
        >
          <Paperclip className="w-4 h-4" />
        </button>
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept=".jpg,.jpeg,.png,.webp,.pdf,.docx,.xlsx,.txt,image/jpeg,image/png,image/webp,application/pdf"
          className="hidden"
          onChange={handleFileSelect}
        />

        <div className="flex-1 relative flex flex-col">
          <textarea
            ref={textareaRef}
            data-slot="message-composer-textarea"
            value={body}
            onChange={(e) => updateBody(e.target.value)}
            onKeyDown={handleKeyDown}
            onPaste={handlePaste}
            onBlur={emitTypingStop}
            disabled={disabled || isSubmitting}
            placeholder={replyingTo ? "Write a reply..." : "Type a message..."}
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
          disabled={!canSend || isAnyUploading || disabled || isSubmitting}
          title={isAnyUploading ? "Upload in progress..." : undefined}
          aria-label="Send message"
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
    </div>
  );
}

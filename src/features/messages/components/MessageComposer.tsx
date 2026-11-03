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
import { Send, X, Lock, CornerDownLeft } from "lucide-react";
import { toast } from "sonner";
import { useAuthStore } from "@/stores/authStore";
import { useCan } from "@/features/auth/hooks/useCan";
import { ACCESS_COPY } from "@/features/auth/accessCopy";
import { getMessagesStorageKey } from "../keys";
import { Message } from "../types";
import { messagesRealtime } from "../realtime";
import { cn } from "@/lib/utils";

export interface MessageComposerProps {
  conversationId: string;
  onSend: (content: { body: string; parentMessageId?: string | null; parentMessage?: Message | null }) => Promise<void> | void;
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

  const canSend = body.trim().length > 0 && body.length <= MAX_MESSAGE_LENGTH && !isDisabled && !isSubmitting;

  const handleSend = async () => {
    if (!canSend) return;
    const textToSend = body.trim();
    emitTypingStop();
    setIsSubmitting(true);

    try {
      await onSend({
        body: textToSend,
        parentMessageId: replyingTo?.id || null,
        parentMessage: replyingTo || null,
      });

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
    <div className="flex flex-col border-t border-border bg-card/90 backdrop-blur-xs p-2.5 sm:p-3 shrink-0">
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
        <div className="flex-1 relative flex flex-col">
          <textarea
            ref={textareaRef}
            data-slot="message-composer-textarea"
            value={body}
            onChange={(e) => updateBody(e.target.value)}
            onKeyDown={handleKeyDown}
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

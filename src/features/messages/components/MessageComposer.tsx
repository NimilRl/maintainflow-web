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
import { Send, X, Lock, CornerDownLeft } from "lucide-react";
import { useAuthStore } from "@/stores/authStore";
import { getMessagesStorageKey } from "../keys";
import { Message } from "../types";
import { cn } from "@/lib/utils";

export interface MessageComposerProps {
  conversationId: string;
  onSend: (content: { body: string; parentMessageId?: string | null; parentMessage?: Message | null }) => Promise<void> | void;
  replyingTo?: Message | null;
  onCancelReply?: () => void;
  disabled?: boolean;
}

const MAX_MESSAGE_LENGTH = 10000;

interface UserWithPermissions {
  permissions?: string[];
  accountType?: string;
  role?: string;
  tenantId?: string;
  id?: string;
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
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Check RBAC permissions for messages.send
  const hasSendPermission = React.useMemo(() => {
    if (!user) return false;
    const typedUser = user as unknown as UserWithPermissions;
    if (Array.isArray(typedUser.permissions)) {
      return typedUser.permissions.includes("messages.send");
    }
    // Viewer account type lacks messages.send per backend schema
    return typedUser.accountType !== "Viewer" && typedUser.role !== "viewer";
  }, [user]);

  // Scoped draft storage key
  const draftKey = React.useMemo(() => {
    const tenantId = user?.tenantId || "default_tenant";
    const userId = user?.id || "default_user";
    return getMessagesStorageKey("draft", tenantId, userId, conversationId);
  }, [user?.tenantId, user?.id, conversationId]);

  // Read initial draft from localStorage without setState in effect
  const [body, setBody] = useState(() => {
    if (typeof window === "undefined") return "";
    try {
      const tenantId = user?.tenantId || "default_tenant";
      const userId = user?.id || "default_user";
      const key = getMessagesStorageKey("draft", tenantId, userId, conversationId);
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
    if (typeof window !== "undefined") {
      try {
        nextDraft = localStorage.getItem(draftKey) || "";
      } catch {
        nextDraft = "";
      }
    }
    setBody(nextDraft);
  }

  // Save draft to localStorage on text change
  const updateBody = useCallback(
    (newText: string) => {
      setBody(newText);
      if (typeof window === "undefined") return;
      try {
        if (newText.trim().length === 0) {
          localStorage.removeItem(draftKey);
        } else {
          localStorage.setItem(draftKey, newText);
        }
      } catch {
        // Storage quota safeguard
      }
    },
    [draftKey]
  );

  // Auto-grow textarea height
  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    textarea.style.height = "auto";
    const nextHeight = Math.min(textarea.scrollHeight, 160);
    textarea.style.height = `${Math.max(nextHeight, 38)}px`;
  }, [body]);

  const canSend = body.trim().length > 0 && body.length <= MAX_MESSAGE_LENGTH && !disabled && !isSubmitting;

  const handleSend = async () => {
    if (!canSend) return;
    const textToSend = body.trim();
    setIsSubmitting(true);

    try {
      await onSend({
        body: textToSend,
        parentMessageId: replyingTo?.id || null,
        parentMessage: replyingTo || null,
      });

      // Clear draft on successful optimistic dispatch
      setBody("");
      if (typeof window !== "undefined") {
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

  // If user lacks send permission, show locked banner
  if (!hasSendPermission) {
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
            value={body}
            onChange={(e) => updateBody(e.target.value)}
            onKeyDown={handleKeyDown}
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
    </div>
  );
}

/**
 * @file CommentComposer.tsx
 * @description Accessible auto-growing comment textarea with keyboard shortcut (Cmd/Ctrl+Enter),
 * per-work-order draft persistence across tab switches while page is open,
 * character limit counter, and emerald send button.
 * Strictly typed, zero 'any'.
 */
"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import { Send, Loader2, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useAddComment } from "../hooks/useAddComment";
import { cn } from "@/lib/utils";

export interface CommentComposerProps {
  workOrderId: string;
  disabled?: boolean;
  onSuccess?: () => void;
  className?: string;
}

const MAX_COMMENT_LENGTH = 5000;

// Module-level draft cache to preserve draft per WO while page is open
const commentDrafts = new Map<string, string>();

export function CommentComposer({
  workOrderId,
  disabled = false,
  onSuccess,
  className = "",
}: CommentComposerProps) {
  const { addComment, isAddingComment } = useAddComment(workOrderId);
  const [text, setText] = useState<string>(() => commentDrafts.get(workOrderId) || "");
  const [validationError, setValidationError] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const [prevWorkOrderId, setPrevWorkOrderId] = useState(workOrderId);
  if (workOrderId !== prevWorkOrderId) {
    setPrevWorkOrderId(workOrderId);
    setText(commentDrafts.get(workOrderId) || "");
    setValidationError(null);
  }

  // Adjust textarea height on text change
  const adjustHeight = useCallback(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    const nextHeight = Math.min(Math.max(el.scrollHeight, 68), 240);
    el.style.height = `${nextHeight}px`;
  }, []);

  useEffect(() => {
    adjustHeight();
  }, [text, adjustHeight]);

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const nextVal = e.target.value;
    setText(nextVal);
    commentDrafts.set(workOrderId, nextVal);

    if (nextVal.length > MAX_COMMENT_LENGTH) {
      setValidationError(`Comment exceeds maximum limit of ${MAX_COMMENT_LENGTH} characters.`);
    } else {
      setValidationError(null);
    }
  };

  const handleSend = async () => {
    const trimmed = text.trim();
    if (!trimmed) {
      setValidationError("Comment cannot be empty.");
      return;
    }

    if (trimmed.length > MAX_COMMENT_LENGTH) {
      setValidationError(`Comment cannot exceed ${MAX_COMMENT_LENGTH} characters.`);
      return;
    }

    setValidationError(null);

    try {
      await addComment({ body: trimmed });
      // Clear draft on success
      commentDrafts.delete(workOrderId);
      setText("");
      if (textareaRef.current) {
        textareaRef.current.style.height = "auto";
      }
      onSuccess?.();
    } catch {
      // Failed send: text stays in the box per requirements; toast surfaced by hook
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
      e.preventDefault();
      if (text.trim() && !isAddingComment && !disabled && text.length <= MAX_COMMENT_LENGTH) {
        handleSend();
      }
    }
  };

  const isOverLimit = text.length > MAX_COMMENT_LENGTH;
  const isNearLimit = text.length > MAX_COMMENT_LENGTH * 0.9;
  const canSend = Boolean(text.trim()) && !isAddingComment && !disabled && !isOverLimit;

  return (
    <div className={cn("space-y-2", className)}>
      <div className="relative rounded-lg border border-border/80 bg-card/60 transition-colors focus-within:border-ring focus-within:ring-1 focus-within:ring-ring">
        <label htmlFor={`comment-input-${workOrderId}`} className="sr-only">
          Add a comment
        </label>
        <Textarea
          id={`comment-input-${workOrderId}`}
          data-testid="comment-textarea"
          ref={textareaRef}
          value={text}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          disabled={disabled || isAddingComment}
          placeholder="Leave a comment or update… (Press ⌘+Enter to send)"
          rows={2}
          aria-invalid={Boolean(validationError)}
          aria-describedby={validationError ? `comment-error-${workOrderId}` : undefined}
          className="min-h-[68px] resize-none border-0 bg-transparent px-3 py-2.5 text-xs text-foreground placeholder:text-muted-foreground focus-visible:ring-0 shadow-none"
        />

        <div className="flex items-center justify-between border-t border-border/40 px-3 py-2 bg-muted/20 rounded-b-lg">
          <div className="flex items-center gap-2">
            <span
              data-testid="comment-char-counter"
              className={cn(
                "text-[10px] font-mono tabular-nums",
                isOverLimit
                  ? "text-destructive font-semibold"
                  : isNearLimit
                  ? "text-warning"
                  : "text-muted-foreground"
              )}
            >
              {text.length} / {MAX_COMMENT_LENGTH}
            </span>
            <span className="hidden sm:inline-block text-[10px] text-muted-foreground/60 select-none">
              • ⌘+Enter to send
            </span>
          </div>

          <Button
            type="button"
            variant="default"
            size="sm"
            onClick={handleSend}
            disabled={!canSend}
            aria-label="Send comment"
            data-testid="send-comment-btn"
            className="h-7 px-3 text-xs gap-1.5"
          >
            {isAddingComment ? (
              <>
                <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                <span>Sending…</span>
              </>
            ) : (
              <>
                <Send className="h-3 w-3" aria-hidden="true" />
                <span>Send</span>
              </>
            )}
          </Button>
        </div>
      </div>

      {validationError && (
        <div
          id={`comment-error-${workOrderId}`}
          role="alert"
          className="flex items-center gap-1.5 text-xs text-destructive pt-0.5"
        >
          <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{validationError}</span>
        </div>
      )}
    </div>
  );
}

export default CommentComposer;

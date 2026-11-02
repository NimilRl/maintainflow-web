/**
 * @file useMarkRead.ts
 * @description Monotonic debounced mark-read hook for MaintainFlow Messages (Milestone F-B).
 * Enforces:
 * - Thread visible (!isForbidden, conversation active)
 * - Tab focused (document.visibilityState === 'visible' && document.hasFocus())
 * - Scrolled near bottom (isNearBottom === true, threshold <= 100px)
 * - 500ms debounce
 * - Monotonic pointer validation: (createdAt ASC, id ASC)
 * - BroadcastChannel cross-tab notification
 * - Refetches /messages/unread-count from backend (never sums client-side)
 */
"use client";

import { useEffect, useRef, useCallback } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { messagesClient } from "../client";
import { messagesKeys } from "../keys";
import { postMessagesBroadcast } from "../broadcast";
import {
  Message,
  ApiPaginatedEnvelope,
  ConversationSummary,
} from "../types";

export interface MessageReadPointer {
  id: string;
  createdAt: string;
}

/**
 * Returns true if candidate message is strictly newer than current pointer
 * according to MaintainFlow's (createdAt ASC, id ASC) compound ordering.
 */
export function isMessageNewer(
  candidate: { id: string; createdAt: string },
  currentPointer: MessageReadPointer | null | undefined
): boolean {
  if (!currentPointer) return true;
  const candidateTime = new Date(candidate.createdAt).getTime();
  const pointerTime = new Date(currentPointer.createdAt).getTime();

  if (candidateTime > pointerTime) return true;
  if (candidateTime < pointerTime) return false;
  return candidate.id.localeCompare(currentPointer.id) > 0;
}

/**
 * Checks whether the browser tab is currently active and focused.
 */
export function isTabFocused(): boolean {
  if (typeof document === "undefined") return false;
  const isVisible = document.visibilityState === "visible";
  const hasFocus = typeof document.hasFocus === "function" ? document.hasFocus() : true;
  return isVisible && hasFocus;
}

export interface UseMarkReadOptions {
  conversationId: string | null | undefined;
  messages: Message[];
  isNearBottom: boolean;
  isForbidden?: boolean;
  currentUserId?: string | null;
  unreadCount?: number;
  lastReadMessageId?: string | null;
  lastReadAt?: string | null;
  debounceMs?: number;
  enabled?: boolean;
}

export function useMarkRead({
  conversationId,
  messages,
  isNearBottom,
  isForbidden = false,
  currentUserId = null,
  unreadCount,
  lastReadMessageId,
  lastReadAt,
  debounceMs = 500,
  enabled = true,
}: UseMarkReadOptions) {
  const queryClient = useQueryClient();

  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastMarkedPointerRef = useRef<MessageReadPointer | null>(null);
  const currentConvIdRef = useRef<string | null | undefined>(conversationId);

  // Clear debounce timer helper
  const clearTimer = useCallback(() => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
  }, []);

  // Reset pointer on conversation switch
  useEffect(() => {
    if (conversationId !== currentConvIdRef.current) {
      clearTimer();
      currentConvIdRef.current = conversationId;

      // If conversation has 0 unread messages, initialize pointer to latest message
      // to avoid unnecessary mark-read requests on already-read threads.
      const latestMsg = messages.length > 0 ? messages[messages.length - 1] : null;
      if (unreadCount === 0 && latestMsg) {
        lastMarkedPointerRef.current = {
          id: latestMsg.id,
          createdAt: latestMsg.createdAt,
        };
      } else if (lastReadMessageId && lastReadAt) {
        lastMarkedPointerRef.current = {
          id: lastReadMessageId,
          createdAt: lastReadAt,
        };
      } else {
        lastMarkedPointerRef.current = null;
      }
    }
  }, [conversationId, messages, unreadCount, lastReadMessageId, lastReadAt, clearTimer]);

  // Main evaluation logic
  const evaluateMarkRead = useCallback(() => {
    if (!enabled || !conversationId || isForbidden) {
      clearTimer();
      return;
    }

    if (!isNearBottom || !isTabFocused()) {
      clearTimer();
      return;
    }

    if (!messages || messages.length === 0) {
      clearTimer();
      return;
    }

    const latestMessage = messages[messages.length - 1];

    // Monotonic guard: candidate must be strictly newer than lastMarkedPointer
    if (!isMessageNewer(latestMessage, lastMarkedPointerRef.current)) {
      clearTimer();
      return;
    }

    // If timer is already running for this exact message, let it run
    if (debounceTimerRef.current) {
      return;
    }

    // Schedule mark-read after debounceMs
    debounceTimerRef.current = setTimeout(async () => {
      debounceTimerRef.current = null;

      // Re-verify conditions when debounce timer fires
      if (!isTabFocused() || !isNearBottom) {
        return;
      }

      if (!isMessageNewer(latestMessage, lastMarkedPointerRef.current)) {
        return;
      }

      try {
        await messagesClient.markRead(conversationId, latestMessage.id);

        // Update monotonic read pointer
        lastMarkedPointerRef.current = {
          id: latestMessage.id,
          createdAt: latestMessage.createdAt,
        };

        // 1. Optimistically clear unread count for this conversation in list cache
        queryClient.setQueriesData<ApiPaginatedEnvelope<ConversationSummary>>(
          { queryKey: messagesKeys.conversations() },
          (old) => {
            if (!old?.data || !Array.isArray(old.data)) return old;
            const nextData = old.data.map((c) =>
              c.id === conversationId ? { ...c, unreadCount: 0 } : c
            );
            return { ...old, data: nextData };
          }
        );

        // 2. Refetch unread-count from backend (never sum client-side!)
        queryClient.invalidateQueries({ queryKey: messagesKeys.unreadCount() });

        // 3. Post to BroadcastChannel for cross-tab synchronization
        postMessagesBroadcast({
          type: "MARK_READ",
          conversationId,
          messageId: latestMessage.id,
          userId: currentUserId,
          timestamp: new Date().toISOString(),
        });
      } catch (err) {
        console.warn("[useMarkRead] Failed to mark messages read:", err);
      }
    }, debounceMs);
  }, [
    enabled,
    conversationId,
    isForbidden,
    isNearBottom,
    messages,
    debounceMs,
    queryClient,
    currentUserId,
    clearTimer,
  ]);

  // Run evaluation when inputs change
  useEffect(() => {
    evaluateMarkRead();
  }, [evaluateMarkRead]);

  // Listen to tab visibility & window focus/blur
  useEffect(() => {
    if (typeof window === "undefined" || typeof document === "undefined") return;

    const handleFocusOrVisibilityChange = () => {
      evaluateMarkRead();
    };

    window.addEventListener("focus", handleFocusOrVisibilityChange);
    window.addEventListener("blur", handleFocusOrVisibilityChange);
    document.addEventListener("visibilitychange", handleFocusOrVisibilityChange);

    return () => {
      window.removeEventListener("focus", handleFocusOrVisibilityChange);
      window.removeEventListener("blur", handleFocusOrVisibilityChange);
      document.removeEventListener("visibilitychange", handleFocusOrVisibilityChange);
      clearTimer();
    };
  }, [evaluateMarkRead, clearTimer]);

  const getLastMarkedPointer = useCallback(() => lastMarkedPointerRef.current, []);

  return {
    getLastMarkedPointer,
    clearTimer,
  };
}

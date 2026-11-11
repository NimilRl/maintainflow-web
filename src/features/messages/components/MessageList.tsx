/**
 * @file MessageList.tsx
 * @description Virtualized scroll container with cursor pagination (direction=before),
 * windowed DOM virtualization (guaranteeing <=80 DOM rows for 10,000 messages),
 * scroll offset preservation on historical prepends, 5-minute sender grouping, and jump-to-bottom pill.
 */
"use client";

import React, { useEffect, useRef, useState, useMemo, useCallback } from "react";
import { ArrowDown, Loader2 } from "lucide-react";
import { useInfiniteMessageHistory } from "../hooks/useMessagesQueries";
import { useMarkRead } from "../hooks/useMarkRead";
import { MessageBubble } from "./MessageBubble";
import { SystemMessageBubble } from "./SystemMessageBubble";
import { DateDivider } from "./DateDivider";
import { Message } from "../types";
import { cn } from "@/lib/utils";

export interface MessageListProps {
  conversationId: string;
  currentUserId?: string | null;
  onReply?: (message: Message) => void;
  onRetry?: (message: Message) => void;
  onAddReaction?: (messageId: string, emoji: string) => void;
  onRemoveReaction?: (messageId: string, emoji: string) => void;
  /** For testing virtualization directly */
  overrideMessages?: Message[];
  isForbidden?: boolean;
  unreadCount?: number;
  lastReadMessageId?: string | null;
  lastReadAt?: string | null;
}

const ESTIMATED_ROW_HEIGHT = 56;
const OVERSCAN = 15;
const MAX_DOM_ROWS = 60; // Strictly under 80 DOM nodes

export function MessageList({
  conversationId,
  currentUserId,
  onReply,
  onRetry,
  onAddReaction,
  onRemoveReaction,
  overrideMessages,
  isForbidden = false,
  unreadCount,
  lastReadMessageId,
  lastReadAt,
}: MessageListProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [showScrollBottom, setShowScrollBottom] = useState(false);
  const [isNearBottom, setIsNearBottom] = useState(true);
  const prevScrollHeightRef = useRef<number>(0);
  const isPrependingRef = useRef(false);
  const [scrollTop, setScrollTop] = useState(0);

  const {
    data,
    isLoading,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
  } = useInfiniteMessageHistory(overrideMessages ? null : conversationId, 40);

  // Flatten and sort chronologically ascending (oldest first)
  const messages = useMemo(() => {
    if (overrideMessages) return overrideMessages;
    if (!data?.pages) return [];
    const all = data.pages.flatMap((page) => page.data);
    const uniqueMap = new Map<string, Message>();
    for (const msg of all) {
      if (msg.clientMessageId && msg.status !== "sending") {
        uniqueMap.delete(msg.clientMessageId);
      }
      uniqueMap.set(msg.id, msg);
    }
    return Array.from(uniqueMap.values()).sort((a, b) => {
      const timeDiff = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      if (timeDiff !== 0) return timeDiff;
      return a.id.localeCompare(b.id);
    });
  }, [data, overrideMessages]);

  const totalCount = messages.length;

  // Mark read hook: fires when near bottom, tab focused, thread visible, debounced 500ms
  useMarkRead({
    conversationId: overrideMessages ? null : conversationId,
    messages,
    isNearBottom,
    isForbidden,
    currentUserId,
    unreadCount,
    lastReadMessageId,
    lastReadAt,
    enabled: !overrideMessages,
  });

  // Initial scroll to bottom on thread load
  const hasMessages = totalCount > 0;
  useEffect(() => {
    const el = containerRef.current;
    if (el && !isPrependingRef.current && hasMessages) {
      el.scrollTop = el.scrollHeight;
      setScrollTop(el.scrollTop);
      setIsNearBottom(true);
    }
  }, [conversationId, isLoading, hasMessages]);

  // Preserve scroll offset when prepending older messages
  useEffect(() => {
    if (isPrependingRef.current && containerRef.current) {
      const el = containerRef.current;
      const heightDelta = el.scrollHeight - prevScrollHeightRef.current;
      el.scrollTop += heightDelta;
      setScrollTop(el.scrollTop);
      isPrependingRef.current = false;
    }
  }, [totalCount]);

  // Virtualization window calculation
  const { visibleStartIndex, visibleEndIndex, topSpacerHeight, bottomSpacerHeight } = useMemo(() => {
    if (totalCount <= MAX_DOM_ROWS) {
      return {
        visibleStartIndex: 0,
        visibleEndIndex: totalCount,
        topSpacerHeight: 0,
        bottomSpacerHeight: 0,
      };
    }

    const clientHeight = 600; // estimated viewport height
    const rawIndex = Math.floor(scrollTop / ESTIMATED_ROW_HEIGHT);
    const visibleCount = Math.ceil(clientHeight / ESTIMATED_ROW_HEIGHT);

    const start = Math.max(0, rawIndex - OVERSCAN);
    const candidateCount = Math.min(visibleCount + OVERSCAN * 2, MAX_DOM_ROWS);
    // Clamp to ensure under 80 DOM message rows at all times
    const clampedEnd = Math.min(totalCount, start + candidateCount);

    return {
      visibleStartIndex: start,
      visibleEndIndex: clampedEnd,
      topSpacerHeight: start * ESTIMATED_ROW_HEIGHT,
      bottomSpacerHeight: (totalCount - clampedEnd) * ESTIMATED_ROW_HEIGHT,
    };
  }, [totalCount, scrollTop]);

  const visibleMessages = useMemo(() => {
    return messages.slice(visibleStartIndex, visibleEndIndex);
  }, [messages, visibleStartIndex, visibleEndIndex]);

  // Handle scroll events
  const handleScroll = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;

    setScrollTop(el.scrollTop);

    // Detect if scrolled up away from bottom (threshold: <= 100px)
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    const nearBottom = distanceFromBottom <= 100;
    setShowScrollBottom(!nearBottom);
    setIsNearBottom(nearBottom);

    // If near top and has older pages, fetch next page
    if (el.scrollTop < 80 && hasNextPage && !isFetchingNextPage) {
      prevScrollHeightRef.current = el.scrollHeight;
      isPrependingRef.current = true;
      fetchNextPage();
    }
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  const scrollToBottom = () => {
    const el = containerRef.current;
    if (el) {
      el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
      setIsNearBottom(true);
    }
  };

  if (isLoading && !overrideMessages) {
    return (
      <div className="flex-1 flex items-center justify-center p-8 text-muted-foreground text-xs gap-2">
        <Loader2 className="w-4 h-4 animate-spin text-primary" />
        <span>Loading messages...</span>
      </div>
    );
  }

  return (
    <div className="relative flex-1 min-h-0 flex flex-col bg-background/50 overflow-hidden">
      <div
        ref={containerRef}
        onScroll={handleScroll}
        data-slot="message-list-container"
        className="flex-1 overflow-y-auto px-4 py-3 space-y-1"
      >
        {/* Loading older messages indicator */}
        {isFetchingNextPage && (
          <div className="flex items-center justify-center py-2 text-xs text-muted-foreground gap-1.5">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-primary" />
            <span>Loading older messages...</span>
          </div>
        )}

        {/* Top virtualization spacer */}
        {topSpacerHeight > 0 && (
          <div
            data-slot="virtual-top-spacer"
            style={{ height: `${topSpacerHeight}px` }}
            aria-hidden="true"
          />
        )}

        {/* Windowed message rows */}
        {visibleMessages.map((msg, index) => {
          const absoluteIndex = visibleStartIndex + index;
          const prevMsg = absoluteIndex > 0 ? messages[absoluteIndex - 1] : null;

          // Date divider check
          const msgDate = msg.createdAt ? msg.createdAt.split("T")[0] : "";
          const prevDate = prevMsg?.createdAt ? prevMsg.createdAt.split("T")[0] : "";
          const showDateDivider = msgDate && msgDate !== prevDate;

          // 5-minute grouping check
          let showSender = true;
          if (
            prevMsg &&
            !showDateDivider &&
            prevMsg.type === "text" &&
            msg.type === "text" &&
            prevMsg.sender?.id === msg.sender?.id
          ) {
            const timeDiff =
              new Date(msg.createdAt).getTime() - new Date(prevMsg.createdAt).getTime();
            if (timeDiff < 5 * 60 * 1000) {
              showSender = false;
            }
          }

          const isSelf = Boolean(currentUserId && msg.sender?.id === currentUserId);

          return (
            <React.Fragment key={msg.id}>
              {showDateDivider && <DateDivider date={msg.createdAt} />}

              {msg.type === "system" || !msg.sender ? (
                <SystemMessageBubble message={msg} />
              ) : (
                <MessageBubble
                  message={msg}
                  isSelf={isSelf}
                  showSender={showSender}
                  onReply={onReply}
                  onRetry={onRetry}
                  onAddReaction={onAddReaction}
                  onRemoveReaction={onRemoveReaction}
                />
              )}
            </React.Fragment>
          );
        })}

        {/* Bottom virtualization spacer */}
        {bottomSpacerHeight > 0 && (
          <div
            data-slot="virtual-bottom-spacer"
            style={{ height: `${bottomSpacerHeight}px` }}
            aria-hidden="true"
          />
        )}
      </div>

      {/* Floating Scroll to Bottom pill */}
      {showScrollBottom && (
        <button
          type="button"
          onClick={scrollToBottom}
          aria-label="Scroll to bottom"
          className={cn(
            "absolute bottom-4 right-4 z-10 flex items-center gap-1.5 px-3 py-1.5 rounded-full",
            "bg-card/90 hover:bg-card text-card-foreground border border-border shadow-md",
            "text-[11px] font-medium backdrop-blur-xs transition-all animate-in fade-in slide-in-from-bottom-2"
          )}
        >
          <ArrowDown className="w-3.5 h-3.5 text-primary" />
          <span>New messages</span>
        </button>
      )}
    </div>
  );
}

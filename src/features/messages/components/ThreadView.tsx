/**
 * @file ThreadView.tsx
 * @description Active thread pane composing ThreadHeader, virtualized MessageList,
 * and MessageComposer with optimistic send, reply-to quote tracking, and retry handlers.
 */
"use client";

import React, { useState } from "react";
import { MessageSquare } from "lucide-react";
import { useConversation } from "../hooks/useMessagesQueries";
import { useSendMessage } from "../hooks/useSendMessage";
import { ThreadHeader } from "./ThreadHeader";
import { MessageList } from "./MessageList";
import { MessageComposer } from "./MessageComposer";
import { Message } from "../types";
import { useAuthStore } from "@/stores/authStore";
import { cn } from "@/lib/utils";

export interface ThreadViewProps {
  conversationId: string | null;
  onBack?: () => void;
  showBackButton?: boolean;
  className?: string;
}

export function ThreadView({
  conversationId,
  onBack,
  showBackButton = false,
  className,
}: ThreadViewProps) {
  const { data: convData, error } = useConversation(conversationId);
  const currentUserId = useAuthStore((s) => s.userId);
  const [replyingTo, setReplyingTo] = useState<Message | null>(null);

  const { send, retry, isSending } = useSendMessage(conversationId || "");

  if (!conversationId) {
    return (
      <div
        className={cn(
          "flex-1 flex flex-col items-center justify-center p-8 text-center bg-card/30 select-none",
          className
        )}
      >
        <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center mb-3 text-muted-foreground border border-border">
          <MessageSquare className="w-6 h-6 opacity-60" />
        </div>
        <h3 className="font-semibold text-sm text-foreground">No conversation selected</h3>
        <p className="text-xs text-muted-foreground mt-1 max-w-xs leading-relaxed">
          Choose a direct message, channel, or entity discussion from the list to view history.
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div
        className={cn(
          "flex-1 flex flex-col items-center justify-center p-8 text-center select-none",
          className
        )}
      >
        <p className="text-xs text-destructive font-medium">Failed to load conversation.</p>
      </div>
    );
  }

  const conversation = convData?.data ?? null;

  const handleSend = async (content: {
    body: string;
    parentMessageId?: string | null;
    parentMessage?: Message | null;
  }) => {
    await send({
      body: content.body,
      parentMessageId: content.parentMessageId,
      parentMessage: content.parentMessage,
    });
    setReplyingTo(null);
  };

  const handleRetry = async (failedMsg: Message) => {
    await retry(failedMsg);
  };

  return (
    <div className={cn("flex flex-col h-full bg-background overflow-hidden", className)}>
      <ThreadHeader
        conversation={conversation}
        onBack={onBack}
        showBackButton={showBackButton}
      />

      <MessageList
        conversationId={conversationId}
        currentUserId={currentUserId}
        onReply={(msg) => setReplyingTo(msg)}
        onRetry={handleRetry}
      />

      <MessageComposer
        conversationId={conversationId}
        onSend={handleSend}
        replyingTo={replyingTo}
        onCancelReply={() => setReplyingTo(null)}
        disabled={isSending}
      />
    </div>
  );
}

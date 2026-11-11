/**
 * @file ThreadView.tsx
 * @description Active thread pane composing ThreadHeader, virtualized MessageList,
 * and MessageComposer with optimistic send, reply-to quote tracking, and retry handlers.
 */
"use client";

import React, { useState, useEffect } from "react";
import { MessageSquare, Lock } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useConversation } from "../hooks/useMessagesQueries";
import { useSendMessage } from "../hooks/useSendMessage";
import { setActiveConversationId, messagesClient } from "../client";
import { messagesKeys } from "../keys";
import { applyMessageReactionToCache } from "../hooks/useMessagesRealtime";
import { ThreadHeader } from "./ThreadHeader";
import { MessageList } from "./MessageList";
import { MessageComposer } from "./MessageComposer";
import { TypingIndicator } from "./TypingIndicator";
import { Message, MessageAttachment, TypingUserState, UserPresenceMap } from "../types";
import { useAuthStore } from "@/stores/authStore";
import { cn } from "@/lib/utils";

export interface ThreadViewProps {
  conversationId: string | null;
  onBack?: () => void;
  showBackButton?: boolean;
  className?: string;
  typingUsers?: TypingUserState[];
  presenceMap?: UserPresenceMap;
  isForbidden?: boolean;
}

export function ThreadView({
  conversationId,
  onBack,
  showBackButton = false,
  className,
  typingUsers = [],
  presenceMap,
  isForbidden = false,
}: ThreadViewProps) {
  const queryClient = useQueryClient();
  const { data: convData, error } = useConversation(conversationId);
  const currentUserId = useAuthStore((s) => s.userId);
  const [replyingTo, setReplyingTo] = useState<Message | null>(null);

  const { send, retry, isSending } = useSendMessage(conversationId || "");

  useEffect(() => {
    setActiveConversationId(conversationId);
    return () => {
      setActiveConversationId(null);
    };
  }, [conversationId]);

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

  if (isForbidden) {
    return (
      <div
        className={cn(
          "flex-1 flex flex-col items-center justify-center p-8 text-center select-none bg-card/20",
          className
        )}
      >
        <div className="w-12 h-12 rounded-full bg-destructive/10 flex items-center justify-center mb-3 text-destructive border border-destructive/20">
          <Lock className="w-6 h-6" />
        </div>
        <h3 className="font-semibold text-sm text-foreground">Access Restricted</h3>
        <p className="text-xs text-muted-foreground mt-1 max-w-xs leading-relaxed">
          You do not have permission to view or participate in this conversation room.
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
  const currentParticipant = conversation?.participants?.find(
    (p) => p.userId === currentUserId
  );

  const handleSend = async (content: {
    body: string;
    parentMessageId?: string | null;
    parentMessage?: Message | null;
    attachmentKeys?: string[];
    attachments?: MessageAttachment[];
  }) => {
    await send({
      body: content.body,
      parentMessageId: content.parentMessageId,
      parentMessage: content.parentMessage,
      attachmentKeys: content.attachmentKeys,
      attachments: content.attachments,
    });
    setReplyingTo(null);
  };

  const handleAddReaction = async (messageId: string, emoji: string) => {
    if (!conversationId) return;
    applyMessageReactionToCache(
      queryClient,
      {
        conversationId,
        messageId,
        userId: currentUserId || "me",
        reaction: emoji,
        action: "add",
      },
      currentUserId
    );

    try {
      await messagesClient.addReaction(conversationId, messageId, emoji);
    } catch (err: unknown) {
      const isNotFound =
        err instanceof Error &&
        (err.message.includes("404") ||
          err.message.includes("NOT_FOUND") ||
          err.message.includes("Cannot PUT"));
      if (isNotFound) {
        toast.error("Reactions endpoint is pending backend deployment (404 Not Found)");
      } else {
        toast.error("Failed to add reaction");
      }
      queryClient.invalidateQueries({ queryKey: messagesKeys.messages(conversationId) });
    }
  };

  const handleRemoveReaction = async (messageId: string, emoji: string) => {
    if (!conversationId) return;
    applyMessageReactionToCache(
      queryClient,
      {
        conversationId,
        messageId,
        userId: currentUserId || "me",
        reaction: emoji,
        action: "remove",
      },
      currentUserId
    );

    try {
      await messagesClient.removeReaction(conversationId, messageId, emoji);
    } catch (err: unknown) {
      const isNotFound =
        err instanceof Error &&
        (err.message.includes("404") ||
          err.message.includes("NOT_FOUND") ||
          err.message.includes("Cannot DELETE"));
      if (isNotFound) {
        toast.error("Reactions endpoint is pending backend deployment (404 Not Found)");
      } else {
        toast.error("Failed to remove reaction");
      }
      queryClient.invalidateQueries({ queryKey: messagesKeys.messages(conversationId) });
    }
  };

  const handleRetry = async (failedMsg: Message) => {
    await retry(failedMsg);
  };

  return (
    <div className={cn("flex flex-col h-full bg-background overflow-hidden relative", className)}>
      <ThreadHeader
        conversation={conversation}
        onBack={onBack}
        showBackButton={showBackButton}
        presenceMap={presenceMap}
        currentUserId={currentUserId}
      />

      <MessageList
        conversationId={conversationId}
        currentUserId={currentUserId}
        onReply={(msg) => setReplyingTo(msg)}
        onRetry={handleRetry}
        onAddReaction={handleAddReaction}
        onRemoveReaction={handleRemoveReaction}
        isForbidden={isForbidden}
        lastReadMessageId={currentParticipant?.lastReadMessageId}
        lastReadAt={currentParticipant?.lastReadAt}
      />

      {/* Ephemeral Typing Indicator Banner */}
      <TypingIndicator
        typingUsers={typingUsers}
        currentUserId={currentUserId}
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

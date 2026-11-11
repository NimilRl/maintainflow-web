/**
 * @file ThreadHeader.tsx
 * @description Header bar for active conversation thread.
 * Displays title, type tag, member count, presence indicator, and mobile back button.
 */
"use client";

import React from "react";
import { ArrowLeft, Users, FileText, User as UserIcon } from "lucide-react";
import { ConversationDetail, UserPresenceMap } from "../types";
import { cn } from "@/lib/utils";

export interface ThreadHeaderProps {
  conversation: ConversationDetail | null;
  onBack?: () => void;
  showBackButton?: boolean;
  presenceMap?: UserPresenceMap;
  currentUserId?: string | null;
}

export function ThreadHeader({
  conversation,
  onBack,
  showBackButton = false,
  presenceMap,
  currentUserId,
}: ThreadHeaderProps) {
  const isDirect = conversation?.type === "direct";
  const otherParticipant = isDirect
    ? conversation?.participants.find((p) => (p.userId || p.user?.id) !== currentUserId)
    : null;
  const otherId = otherParticipant?.userId || otherParticipant?.user?.id;
  const isOnline = otherId
    ? presenceMap?.[otherId]?.status === "online"
    : false;

  const directTitle = otherParticipant
    ? `${otherParticipant.firstName || otherParticipant.user?.firstName || ""} ${otherParticipant.lastName || otherParticipant.user?.lastName || ""}`.trim() ||
      otherParticipant.user?.email ||
      "Direct Message"
    : conversation?.title || "Direct Message";

  const groupParticipantNames =
    conversation?.type === "group" && Array.isArray(conversation.participants)
      ? conversation.participants
          .filter((p) => (p.userId || p.user?.id) !== currentUserId)
          .map((p) => (p.firstName || p.user?.firstName || "").trim())
          .filter(Boolean)
          .join(", ")
      : "";

  const displayTitle = isDirect
    ? directTitle
    : conversation?.type === "group"
    ? conversation.title || groupParticipantNames || "Group Conversation"
    : conversation?.title || "Conversation";

  const onlineMembersCount = React.useMemo(() => {
    if (!conversation) return 0;
    if (isDirect) return isOnline ? 1 : 0;
    return conversation.participants.filter((p) => {
      const uid = p.userId || p.user?.id;
      return uid ? presenceMap?.[uid]?.status === "online" : false;
    }).length;
  }, [conversation, isDirect, isOnline, presenceMap]);

  if (!conversation) {
    return (
      <div className="h-14 border-b border-border flex items-center px-4 bg-card/50">
        <span className="text-xs text-muted-foreground">Select a conversation</span>
      </div>
    );
  }

  const getTypeChip = () => {
    switch (conversation.type) {
      case "entity":
        return (
          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-primary/10 text-primary border border-primary/20">
            <FileText className="w-3 h-3" />
            {conversation.entityType?.replace("_", " ") || "Thread"}
          </span>
        );
      case "group":
        return (
          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium bg-muted text-muted-foreground border border-border">
            <Users className="w-3 h-3" />
            Group
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium bg-muted text-muted-foreground border border-border">
            <UserIcon className="w-3 h-3" />
            Direct
          </span>
        );
    }
  };

  const participantNames = conversation.participants
    .map((p) => (p.firstName ? `${p.firstName} ${p.lastName ?? ""}`.trim() : `User ${p.userId.slice(0, 4)}`))
    .join(", ");

  return (
    <div className="h-14 border-b border-border flex items-center justify-between px-4 bg-card/80 backdrop-blur-xs shrink-0">
      <div className="flex items-center gap-2.5 min-w-0">
        {showBackButton && (
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to conversations"
            className="p-1.5 -ml-1.5 rounded-md hover:bg-muted text-muted-foreground hover:text-foreground transition-colors shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
        )}

        <div className="relative shrink-0">
          <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center font-semibold text-xs border border-border">
            {conversation.type === "entity" ? (
              <FileText className="w-4 h-4 text-primary" />
            ) : conversation.type === "group" ? (
              <Users className="w-4 h-4 text-muted-foreground" />
            ) : (
              <UserIcon className="w-4 h-4 text-muted-foreground" />
            )}
          </div>
          {isDirect && (
            <span
              data-slot="presence-dot"
              aria-label={isOnline ? "Online" : "Offline"}
              className={cn(
                "absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-card",
                isOnline ? "bg-emerald-500" : "bg-muted-foreground/40"
              )}
            />
          )}
        </div>

        <div className="min-w-0 flex flex-col">
          <div className="flex items-center gap-2">
            <h2
              data-slot="thread-header-title"
              className="font-semibold text-xs sm:text-sm truncate text-foreground"
            >
              {displayTitle}
            </h2>
            {getTypeChip()}
          </div>
          <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground truncate">
            {isDirect ? (
              <span className={cn(isOnline ? "text-emerald-600 dark:text-emerald-400 font-medium" : "")}>
                {isOnline ? "Online" : "Offline"}
              </span>
            ) : (
              <span title={participantNames}>
                {conversation.participants.length} member{conversation.participants.length === 1 ? "" : "s"}
                {onlineMembersCount > 0 && ` • ${onlineMembersCount} online`}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

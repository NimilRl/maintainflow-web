/**
 * @file ConversationItem.tsx
 * @description Single conversation row in the conversation sidebar list.
 * Displays avatar, title, entity tag, relative time, last message snippet, and unread badge.
 */
"use client";

import React from "react";
import { isToday, isYesterday, format, parseISO } from "date-fns";
import { Users, FileText, User as UserIcon, BellOff } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/stores/authStore";
import { ConversationSummary } from "../types";

export interface ConversationItemProps {
  conversation: ConversationSummary;
  isActive: boolean;
  onSelect: () => void;
  isOnline?: boolean;
}

function formatConversationTime(dateStr?: string | null): string {
  if (!dateStr) return "";
  try {
    const d = parseISO(dateStr);
    if (isNaN(d.getTime())) return "";
    if (isToday(d)) {
      return format(d, "h:mm a");
    }
    if (isYesterday(d)) {
      return "Yesterday";
    }
    return format(d, "MMM d");
  } catch {
    return "";
  }
}

export function ConversationItem({
  conversation,
  isActive,
  onSelect,
  isOnline,
}: ConversationItemProps) {
  const timeText = formatConversationTime(
    conversation.lastMessage?.createdAt || conversation.updatedAt
  );

  const getIcon = () => {
    switch (conversation.type) {
      case "entity":
        return <FileText className="w-4 h-4 text-primary" />;
      case "group":
        return <Users className="w-4 h-4 text-muted-foreground" />;
      default:
        return <UserIcon className="w-4 h-4 text-muted-foreground" />;
    }
  };

  const lastSnippet = conversation.lastMessage
    ? conversation.lastMessage.type === "system"
      ? `• ${conversation.lastMessage.body}`
      : conversation.lastMessage.body
    : "No messages yet";

  const currentUserId = useAuthStore((s) => s.userId || s.user?.id);
  const otherParticipant =
    conversation.type === "direct" && Array.isArray(conversation.participants)
      ? conversation.participants.find(
          (p) => (p.userId || p.user?.id) !== currentUserId
        )
      : null;

  const otherName = otherParticipant
    ? `${otherParticipant.firstName || otherParticipant.user?.firstName || ""} ${otherParticipant.lastName || otherParticipant.user?.lastName || ""}`.trim() ||
      otherParticipant.user?.email
    : null;

  const groupParticipantNames =
    conversation.type === "group" && Array.isArray(conversation.participants)
      ? conversation.participants
          .filter((p) => (p.userId || p.user?.id) !== currentUserId)
          .map((p) => (p.firstName || p.user?.firstName || "").trim())
          .filter(Boolean)
          .join(", ")
      : "";

  const displayTitle =
    conversation.type === "direct"
      ? otherName || conversation.title || "Direct Message"
      : conversation.type === "group"
      ? conversation.title || groupParticipantNames || "Group Conversation"
      : conversation.title || "Conversation";

  return (
    <button
      type="button"
      data-slot="conversation-item"
      onClick={onSelect}
      data-conversation-id={conversation.id}
      data-active={isActive ? "true" : undefined}
      className={cn(
        "w-full text-left flex items-start gap-3 p-3 rounded-lg transition-colors border select-none",
        isActive
          ? "bg-accent text-accent-foreground border-border shadow-xs"
          : "bg-card hover:bg-muted/60 text-card-foreground border-transparent"
      )}
    >
      {/* Avatar / Icon tile */}
      <div className="relative shrink-0 mt-0.5">
        <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center font-medium text-xs text-foreground/80 border border-border">
          {getIcon()}
        </div>
        {conversation.type === "direct" && isOnline !== undefined && (
          <span
            data-slot="conversation-presence-dot"
            aria-label={isOnline ? "Online" : "Offline"}
            className={cn(
              "absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-card",
              isOnline ? "bg-emerald-500" : "bg-muted-foreground/30"
            )}
          />
        )}
        {conversation.type === "entity" && (
          <span className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-primary/20 border border-primary flex items-center justify-center text-[8px] font-bold text-primary">
            E
          </span>
        )}
      </div>

      {/* Main content */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-1">
          <span className="font-semibold text-xs truncate text-foreground">
            {displayTitle}
          </span>
          <div className="flex items-center gap-1 shrink-0">
            {conversation.isMuted && (
              <BellOff
                className="w-3 h-3 text-muted-foreground"
                aria-label="Muted conversation"
                data-slot="conversation-muted-icon"
              />
            )}
            <span className="text-[10px] text-muted-foreground font-medium">
              {timeText}
            </span>
          </div>
        </div>

        {/* Snippet + Unread Pill */}
        <div className="flex items-center justify-between gap-2 mt-1">
          <p
            className={cn(
              "text-[11px] truncate flex-1 leading-snug",
              conversation.unreadCount > 0
                ? "font-medium text-foreground"
                : "text-muted-foreground",
              conversation.lastMessage?.type === "system" && "italic"
            )}
          >
            {lastSnippet}
          </p>

          {conversation.unreadCount > 0 && (
            <span
              data-slot="conversation-unread-badge"
              data-muted={conversation.isMuted ? "true" : undefined}
              className={cn(
                "inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 text-[10px] font-bold rounded-full leading-none shrink-0",
                conversation.isMuted
                  ? "bg-muted text-muted-foreground border border-border"
                  : "bg-primary text-primary-foreground"
              )}
            >
              {conversation.unreadCount > 99 ? "99+" : conversation.unreadCount}
            </span>
          )}
        </div>
      </div>
    </button>
  );
}

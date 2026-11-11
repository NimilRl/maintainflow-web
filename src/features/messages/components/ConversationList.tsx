/**
 * @file ConversationList.tsx
 * @description Sidebar conversation list with search, category filter pills,
 * loading skeletons, empty states, and error retry.
 */
"use client";

import React, { useState, useMemo } from "react";
import { Search, X, MessageSquare, AlertCircle, SquarePen, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useConversations } from "../hooks/useMessagesQueries";
import { ConversationItem } from "./ConversationItem";
import { ConversationItemSkeleton } from "./ConversationItemSkeleton";
import { useAuthStore } from "@/stores/authStore";
import { cn } from "@/lib/utils";
import { ConversationType, UserPresenceMap } from "../types";

export interface ConversationListProps {
  activeConversationId?: string | null;
  onSelectConversation: (id: string) => void;
  onNewMessage?: (initialMode?: "direct" | "group") => void;
  className?: string;
  presenceMap?: UserPresenceMap;
}

type FilterType = "all" | ConversationType;

export function ConversationList({
  activeConversationId,
  onSelectConversation,
  onNewMessage,
  className,
  presenceMap,
}: ConversationListProps) {
  const currentUserId = useAuthStore((s) => s.userId || s.user?.id);
  const [filterType, setFilterType] = useState<FilterType>("all");
  const [searchQuery, setSearchQuery] = useState("");

  const { data, isLoading, error, refetch } = useConversations({
    type: filterType === "all" ? undefined : filterType,
  });

  const filteredConversations = useMemo(() => {
    const list = data?.data ?? [];
    let result = list;
    if (filterType !== "all") {
      result = result.filter((c) => c.type === filterType);
    }
    if (!searchQuery.trim()) return result;
    const q = searchQuery.toLowerCase();
    return result.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.lastMessage?.body?.toLowerCase().includes(q)
    );
  }, [data?.data, filterType, searchQuery]);

  return (
    <div className={cn("flex flex-col h-full bg-card/50 overflow-hidden", className)}>
      {/* Search Header */}
      <div className="p-3 border-b border-border space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold tracking-tight text-foreground select-none">
            Messages
          </h2>
          <Button
            size="sm"
            variant="default"
            onClick={() => onNewMessage?.("direct")}
            className="h-8 min-h-[44px] min-w-[44px] sm:min-w-0 sm:min-h-0 px-2.5 sm:px-3 text-xs font-medium gap-1.5 cursor-pointer rounded-lg shadow-xs"
            aria-label="New message"
            data-testid="new-message-button"
          >
            <SquarePen className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">New message</span>
          </Button>
        </div>

        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search conversations..."
            className="w-full pl-8 pr-8 py-1.5 text-xs rounded-md bg-background border border-border text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary text-[16px] sm:text-xs"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
          {(["all", "direct", "group", "entity"] as const).map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => setFilterType(type)}
              className={cn(
                "px-2.5 py-1 text-[11px] font-medium rounded-full capitalize transition-colors shrink-0",
                filterType === type
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "bg-muted text-muted-foreground hover:text-foreground hover:bg-muted/80"
              )}
            >
              {type === "entity" ? "Threads" : type}
            </button>
          ))}
        </div>
      </div>

      {/* List Container */}
      <div className="flex-1 overflow-y-auto p-2 space-y-1">
        {isLoading && (
          <div className="space-y-1">
            <ConversationItemSkeleton />
            <ConversationItemSkeleton />
            <ConversationItemSkeleton />
            <ConversationItemSkeleton />
          </div>
        )}

        {!isLoading && error && (
          <div className="p-4 rounded-lg border border-destructive/20 bg-destructive/5 text-destructive text-xs space-y-2 text-center my-4">
            <AlertCircle className="w-5 h-5 mx-auto" />
            <p className="font-medium">Failed to load conversations</p>
            <button
              type="button"
              onClick={() => refetch()}
              className="px-3 py-1 bg-destructive text-destructive-foreground rounded-md text-[11px] font-medium hover:bg-destructive/90"
            >
              Retry
            </button>
          </div>
        )}

        {!isLoading && !error && filteredConversations.length === 0 && (
          searchQuery ? (
            <div className="p-6 text-center border border-dashed border-border rounded-lg m-2 text-muted-foreground my-8 space-y-2">
              <Search className="w-6 h-6 mx-auto opacity-40" />
              <p className="text-xs font-medium text-foreground">No conversations found</p>
              <p className="text-[11px] text-muted-foreground/80">Try a different search term</p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setSearchQuery("")}
                className="text-xs mt-2 cursor-pointer min-h-[36px]"
              >
                Clear search
              </Button>
            </div>
          ) : filterType === "direct" ? (
            <div className="p-6 text-center border border-dashed border-border rounded-lg m-2 my-8 space-y-3 bg-muted/20">
              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center mx-auto text-primary">
                <MessageSquare className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="space-y-1">
                <p className="text-xs font-semibold text-foreground">No direct messages</p>
                <p className="text-[11px] text-muted-foreground leading-relaxed">
                  Connect directly with teammates across your facilities.
                </p>
              </div>
              <Button
                size="sm"
                variant="default"
                onClick={() => onNewMessage?.("direct")}
                className="text-xs gap-1.5 h-8 min-h-[44px] sm:min-h-[32px] px-3 font-medium cursor-pointer"
                data-testid="empty-start-conversation-btn"
              >
                <SquarePen className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Start a conversation</span>
              </Button>
            </div>
          ) : filterType === "group" ? (
            <div className="p-6 text-center border border-dashed border-border rounded-lg m-2 my-8 space-y-3 bg-muted/20">
              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center mx-auto text-primary">
                <Users className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="space-y-1">
                <p className="text-xs font-semibold text-foreground">No group channels</p>
                <p className="text-[11px] text-muted-foreground leading-relaxed">
                  Collaborate with teams on shifts, maintenance, or projects.
                </p>
              </div>
              <Button
                size="sm"
                variant="default"
                onClick={() => onNewMessage?.("group")}
                className="text-xs gap-1.5 h-8 min-h-[44px] sm:min-h-[32px] px-3 font-medium cursor-pointer"
                data-testid="empty-create-group-btn"
              >
                <Users className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Create a group</span>
              </Button>
            </div>
          ) : (
            <div className="p-6 text-center border border-dashed border-border rounded-lg m-2 my-8 space-y-3 bg-muted/20">
              <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center mx-auto text-muted-foreground">
                <MessageSquare className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="space-y-1">
                <p className="text-xs font-medium text-foreground">No conversations yet</p>
                <p className="text-[11px] text-muted-foreground leading-relaxed">
                  Your active direct messages and group channels will appear here.
                </p>
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={() => onNewMessage?.("direct")}
                className="text-xs gap-1.5 h-8 min-h-[44px] sm:min-h-[32px] px-3 font-medium cursor-pointer"
              >
                <SquarePen className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>New message</span>
              </Button>
            </div>
          )
        )}

        {!isLoading &&
          !error &&
          filteredConversations.map((conv) => {
            const other = conv.participants?.find(
              (p) => (p.userId || p.user?.id) !== currentUserId
            );
            const otherId = other?.userId || other?.user?.id;
            const isDirectOnline =
              conv.type === "direct" && otherId
                ? presenceMap?.[otherId]?.status === "online"
                : undefined;

            return (
              <ConversationItem
                key={conv.id}
                conversation={conv}
                isActive={conv.id === activeConversationId}
                onSelect={() => onSelectConversation(conv.id)}
                isOnline={isDirectOnline}
              />
            );
          })}
      </div>
    </div>
  );
}

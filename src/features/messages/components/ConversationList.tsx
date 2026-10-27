/**
 * @file ConversationList.tsx
 * @description Sidebar conversation list with search, category filter pills,
 * loading skeletons, empty states, and error retry.
 */
"use client";

import React, { useState, useMemo } from "react";
import { Search, X, MessageSquare, AlertCircle } from "lucide-react";
import { useConversations } from "../hooks/useMessagesQueries";
import { ConversationItem } from "./ConversationItem";
import { ConversationItemSkeleton } from "./ConversationItemSkeleton";
import { cn } from "@/lib/utils";
import { ConversationType } from "../types";

export interface ConversationListProps {
  activeConversationId?: string | null;
  onSelectConversation: (id: string) => void;
  className?: string;
}

type FilterType = "all" | ConversationType;

export function ConversationList({
  activeConversationId,
  onSelectConversation,
  className,
}: ConversationListProps) {
  const [filterType, setFilterType] = useState<FilterType>("all");
  const [searchQuery, setSearchQuery] = useState("");

  const { data, isLoading, error, refetch } = useConversations({
    type: filterType === "all" ? undefined : filterType,
  });

  const filteredConversations = useMemo(() => {
    const list = data?.data ?? [];
    if (!searchQuery.trim()) return list;
    const q = searchQuery.toLowerCase();
    return list.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.lastMessage?.body?.toLowerCase().includes(q)
    );
  }, [data?.data, searchQuery]);

  return (
    <div className={cn("flex flex-col h-full bg-card/50 overflow-hidden", className)}>
      {/* Search Header */}
      <div className="p-3 border-b border-border space-y-2.5">
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search conversations..."
            className="w-full pl-8 pr-8 py-1.5 text-xs rounded-md bg-background border border-border text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary"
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
          <div className="p-6 text-center border border-dashed border-border rounded-lg m-2 text-muted-foreground my-8 space-y-2">
            <MessageSquare className="w-6 h-6 mx-auto opacity-40" />
            <p className="text-xs font-medium">No conversations found</p>
            <p className="text-[11px] text-muted-foreground/80">
              {searchQuery ? "Try a different search term" : "Your active threads will appear here"}
            </p>
          </div>
        )}

        {!isLoading &&
          !error &&
          filteredConversations.map((conv) => (
            <ConversationItem
              key={conv.id}
              conversation={conv}
              isActive={conv.id === activeConversationId}
              onSelect={() => onSelectConversation(conv.id)}
            />
          ))}
      </div>
    </div>
  );
}

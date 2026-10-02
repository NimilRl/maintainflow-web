/**
 * @file ActivityTimeline.tsx
 * @description Chronological activity and comments feed for a work order.
 * Merges comments and history events newest first, supports All/Comments/Activity filters,
 * preserves line breaks on comments, wraps long text without horizontal scrolling,
 * and handles 4 states (skeleton, empty, error with retry, success).
 * Strictly typed, zero 'any'.
 */
"use client";

import React, { useMemo } from "react";
import {
  RotateCw,
  PlusCircle,
  Clock,
  Activity,
  UserCheck,
  FileEdit,
  AlertCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { UserAvatar } from "@/features/users/components/UserAvatar";
import { formatRelativeTime } from "@/lib/utils/formatters";
import type {
  WorkOrderComment,
  WorkOrderHistoryItem,
  TimelineFilter,
  TimelineItem,
} from "../types";
import { cn } from "@/lib/utils";

export interface ActivityTimelineProps {
  comments: WorkOrderComment[];
  history: WorkOrderHistoryItem[];
  isLoading?: boolean;
  isError?: boolean;
  error?: unknown;
  onRetry?: () => void;
  filter?: TimelineFilter;
  className?: string;
}

function formatStatusName(status?: unknown): string {
  if (!status) return "";
  const s = String(status).toLowerCase();
  switch (s) {
    case "open":
      return "Open";
    case "in_progress":
      return "In Progress";
    case "on_hold":
      return "On Hold";
    case "complete":
      return "Complete";
    case "cancelled":
      return "Cancelled";
    default:
      return s.replace(/_/g, " ");
  }
}

function getActivityDescription(item: WorkOrderHistoryItem): string {
  const actor = item.user
    ? `${item.user.firstName || ""} ${item.user.lastName || ""}`.trim() || "User"
    : "System";

  switch (item.action) {
    case "STATUS_CHANGE": {
      const oldStatus = formatStatusName(item.oldValues?.status);
      const newStatus = formatStatusName(item.newValues?.status);
      if (oldStatus && newStatus) {
        return `${actor} changed status from ${oldStatus} to ${newStatus}`;
      }
      if (newStatus) {
        return `${actor} changed status to ${newStatus}`;
      }
      return `${actor} updated work order status`;
    }
    case "CREATE":
      return `${actor} created this work order`;
    case "ASSIGN":
      return `${actor} assigned this work order`;
    case "UNASSIGN":
      return `${actor} unassigned this work order`;
    case "UPDATE":
      return `${actor} updated work order details`;
    case "START_TIMER":
      return `${actor} started work timer`;
    case "STOP_TIMER":
      return `${actor} stopped work timer`;
    default:
      return `${actor} performed ${item.action.toLowerCase().replace(/_/g, " ")}`;
  }
}

function getActivityIcon(action: string) {
  switch (action) {
    case "STATUS_CHANGE":
      return RotateCw;
    case "CREATE":
      return PlusCircle;
    case "ASSIGN":
    case "UNASSIGN":
      return UserCheck;
    case "UPDATE":
      return FileEdit;
    default:
      return Activity;
  }
}

export function ActivityTimeline({
  comments,
  history,
  isLoading = false,
  isError = false,
  error,
  onRetry,
  filter = "all",
  className = "",
}: ActivityTimelineProps) {
  // Merge and sort newest first
  const items: TimelineItem[] = useMemo(() => {
    const list: TimelineItem[] = [];

    if (filter === "all" || filter === "comments") {
      comments.forEach((c) => {
        list.push({
          type: "comment",
          id: `comment-${c.id}`,
          createdAt: c.createdAt,
          comment: c,
        });
      });
    }

    if (filter === "all" || filter === "activity") {
      history.forEach((h) => {
        // Exclude ADD_COMMENT from history to prevent duplication of comment cards
        if (h.action === "ADD_COMMENT") return;
        list.push({
          type: "activity",
          id: `history-${h.id}`,
          createdAt: h.createdAt,
          history: h,
        });
      });
    }

    return list.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }, [comments, history, filter]);

  // 1. Loading State
  if (isLoading) {
    return (
      <div className="space-y-4 py-3" aria-label="Loading activity feed…">
        <div className="flex gap-3 items-start">
          <Skeleton className="w-7 h-7 rounded-full shrink-0" />
          <div className="space-y-1.5 flex-1">
            <Skeleton className="h-3.5 w-32" />
            <Skeleton className="h-10 w-full rounded-md" />
          </div>
        </div>
        <div className="flex gap-3 items-start">
          <Skeleton className="w-7 h-7 rounded-full shrink-0" />
          <div className="space-y-1.5 flex-1">
            <Skeleton className="h-3.5 w-40" />
            <Skeleton className="h-8 w-3/4 rounded-md" />
          </div>
        </div>
      </div>
    );
  }

  // 2. Error State
  if (isError) {
    return (
      <div className="flex flex-col items-center justify-center p-6 text-center rounded-lg border border-destructive/20 bg-destructive/5 space-y-2">
        <AlertCircle className="w-5 h-5 text-destructive" aria-hidden="true" />
        <p className="text-xs font-medium text-destructive">
          {error instanceof Error ? error.message : "Failed to load activity feed"}
        </p>
        {onRetry && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onRetry}
            className="h-7 text-xs gap-1 mt-1"
          >
            <RotateCw className="w-3 h-3" aria-hidden="true" />
            Retry
          </Button>
        )}
      </div>
    );
  }

  // 3. Empty State
  if (items.length === 0) {
    return (
      <div className="py-8 text-center" data-testid="timeline-empty-state">
        <Clock className="w-6 h-6 mx-auto text-muted-foreground/50 mb-1.5" aria-hidden="true" />
        <p className="text-xs text-muted-foreground">
          {filter === "comments"
            ? "No comments yet. Start the conversation."
            : filter === "activity"
            ? "No history events recorded yet."
            : "No activity yet. Start the conversation."}
        </p>
      </div>
    );
  }

  // 4. Success State (Timeline)
  return (
    <div
      role="feed"
      aria-live="polite"
      data-testid="activity-timeline-feed"
      className={cn("space-y-3 pt-1", className)}
    >
      {items.map((item) => {
        if (item.type === "comment") {
          const c = item.comment;
          const author = c.user;
          const authorName = author
            ? `${author.firstName || ""} ${author.lastName || ""}`.trim() || "Teammate"
            : "Teammate";
          const isOptimistic = c.id.startsWith("temp-") || c.id.startsWith("optimistic-");

          return (
            <article
              key={item.id}
              data-slot="comment-card"
              className={cn(
                "group relative flex items-start gap-2.5 p-3 rounded-lg border border-border/60 bg-card transition-colors",
                isOptimistic && "opacity-70 border-dashed"
              )}
            >
              <UserAvatar
                firstName={author?.firstName}
                lastName={author?.lastName}
                avatarUrl={author?.avatarUrl}
                size="sm"
                className="mt-0.5 shrink-0"
              />

              <div className="flex-1 min-w-0 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-foreground truncate">
                    {authorName}
                  </span>
                  <time
                    dateTime={c.createdAt}
                    title={new Date(c.createdAt).toLocaleString()}
                    className="font-mono tabular-nums text-[10px] text-muted-foreground shrink-0"
                  >
                    {isOptimistic ? "Sending…" : formatRelativeTime(c.createdAt)}
                  </time>
                </div>

                <div className="text-xs text-foreground/90 whitespace-pre-wrap break-words [overflow-wrap:anywhere] leading-relaxed">
                  {c.body}
                </div>
              </div>
            </article>
          );
        }

        // Activity event row
        const h = item.history;
        const Icon = getActivityIcon(h.action);
        const description = getActivityDescription(h);

        return (
          <div
            key={item.id}
            data-slot="activity-row"
            className="flex items-center gap-2.5 py-1.5 px-2 text-xs text-muted-foreground rounded hover:bg-muted/30 transition-colors"
          >
            <div className="w-5 h-5 rounded-full bg-muted flex items-center justify-center shrink-0 text-muted-foreground">
              <Icon className="w-3 h-3" aria-hidden="true" />
            </div>
            <span className="truncate flex-1 text-xs text-foreground/80">
              {description}
            </span>
            <time
              dateTime={h.createdAt}
              title={new Date(h.createdAt).toLocaleString()}
              className="font-mono tabular-nums text-[10px] text-muted-foreground/70 shrink-0"
            >
              {formatRelativeTime(h.createdAt)}
            </time>
          </div>
        );
      })}
    </div>
  );
}

export default ActivityTimeline;

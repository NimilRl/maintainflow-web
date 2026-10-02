/**
 * @file CommentsSection.tsx
 * @description Composed card component containing:
 * - Card header with MessageSquare icon, "Activity & Comments" title, and total count badge.
 * - Filter tabs (All | Comments | Activity) with respective count badges.
 * - Auto-growing CommentComposer with draft persistence and keyboard shortcut.
 * - Unified ActivityTimeline merging comments and system history chronologically.
 * Strictly typed, zero 'any'.
 */
"use client";

import React, { useState } from "react";
import { MessageSquare, MessageCircle, Activity, Layers } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useWorkOrderComments } from "../hooks/useWorkOrderComments";
import { useWorkOrderHistory } from "../hooks/useWorkOrderHistory";
import { CommentComposer } from "./CommentComposer";
import { ActivityTimeline } from "./ActivityTimeline";
import type { TimelineFilter } from "../types";
import { cn } from "@/lib/utils";

export interface CommentsSectionProps {
  workOrderId: string;
  readOnly?: boolean;
  className?: string;
}

export function CommentsSection({
  workOrderId,
  readOnly = false,
  className = "",
}: CommentsSectionProps) {
  const [filter, setFilter] = useState<TimelineFilter>("all");

  const {
    comments,
    isLoading: isCommentsLoading,
    isError: isCommentsError,
    error: commentsError,
    refetch: refetchComments,
  } = useWorkOrderComments(workOrderId);

  const {
    history,
    isLoading: isHistoryLoading,
    isError: isHistoryError,
    error: historyError,
    refetch: refetchHistory,
  } = useWorkOrderHistory(workOrderId);

  const commentsCount = comments.length;
  const activityCount = history.filter((h) => h.action !== "ADD_COMMENT").length;
  const totalCount = commentsCount + activityCount;

  const isLoading = isCommentsLoading || isHistoryLoading;
  const isError = isCommentsError || isHistoryError;
  const error = commentsError || historyError;

  const handleRetry = () => {
    refetchComments();
    refetchHistory();
  };

  const tabs: Array<{
    id: TimelineFilter;
    label: string;
    count: number;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: "all", label: "All", count: totalCount, icon: Layers },
    { id: "comments", label: "Comments", count: commentsCount, icon: MessageCircle },
    { id: "activity", label: "Activity", count: activityCount, icon: Activity },
  ];

  return (
    <Card className={cn("overflow-hidden", className)} data-testid="comments-section">
      <CardHeader className="pb-3 border-b bg-card/50">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <MessageSquare className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
              <span>Activity & Comments</span>
            </CardTitle>
            <Badge variant="secondary" className="font-mono tabular-nums text-xs px-1.5 py-0">
              {totalCount}
            </Badge>
          </div>

          {/* Filter tabs */}
          <div
            role="tablist"
            aria-label="Activity and comments filter"
            className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-muted/60 text-xs font-medium border border-border/40"
          >
            {tabs.map((tab) => {
              const isActive = filter === tab.id;
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  data-testid={`timeline-tab-${tab.id}`}
                  onClick={() => setFilter(tab.id)}
                  className={cn(
                    "flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-all",
                    isActive
                      ? "bg-background text-foreground shadow-sm font-semibold"
                      : "text-muted-foreground hover:text-foreground hover:bg-background/40"
                  )}
                >
                  <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{tab.label}</span>
                  <span
                    className={cn(
                      "font-mono tabular-nums text-[10px] px-1 py-0.2 rounded-full",
                      isActive
                        ? "bg-primary/10 text-primary font-semibold"
                        : "bg-muted text-muted-foreground"
                    )}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </CardHeader>

      <CardContent className="pt-4 space-y-4">
        {/* Comment Composer — hidden or disabled if readOnly */}
        <div data-testid="comment-composer-container">
          <CommentComposer
            key={workOrderId}
            workOrderId={workOrderId}
            disabled={readOnly}
          />
        </div>

        {/* Chronological Activity & Comments Feed */}
        <div className="pt-1 border-t border-border/50">
          <ActivityTimeline
            comments={comments}
            history={history}
            isLoading={isLoading}
            isError={isError}
            error={error}
            onRetry={handleRetry}
            filter={filter}
          />
        </div>
      </CardContent>
    </Card>
  );
}

export default CommentsSection;

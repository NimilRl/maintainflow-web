/**
 * @file ActivityCommentsSection.tsx
 * @description Section K: Unified chronological audit log and team collaboration feed.
 * Tracks status changes, assignments, labor/downtime events, technician comments, and composer.
 */
"use client";

import React, { useState } from "react";
import { format, parseISO } from "date-fns";
import {
  MessageSquare,
  Send,
  History,
  Clock,
  UserCheck,
  AlertCircle,
  FileCheck,
  CheckCircle2,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import type { PrototypeWorkOrder } from "../../types";
import { usePrototypeStore } from "../../store/prototypeStore";

export interface ActivityCommentsSectionProps {
  workOrder: PrototypeWorkOrder;
}

export function ActivityCommentsSection({ workOrder }: ActivityCommentsSectionProps) {
  const { addComment } = usePrototypeStore();
  const [commentInput, setCommentInput] = useState("");
  const [activeTab, setActiveTab] = useState<"all" | "comments" | "audit">("all");

  const handleSendComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentInput.trim()) return;

    addComment(workOrder.id, commentInput.trim(), "Marcus Vance", "Lead Technician");
    setCommentInput("");
  };

  // Merge comments and activity events into a single unified timeline
  const timelineItems = [
    ...workOrder.comments.map((c) => ({
      id: c.id,
      kind: "comment" as const,
      timestamp: c.createdAt,
      author: c.authorName,
      role: c.authorRole,
      content: c.message,
    })),
    ...workOrder.activityHistory.map((a) => ({
      id: a.id,
      kind: "audit" as const,
      timestamp: a.timestamp,
      author: a.performedBy,
      role: "System Audit",
      content: a.description,
    })),
  ].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

  const filteredTimeline = timelineItems.filter((item) => {
    if (activeTab === "comments") return item.kind === "comment";
    if (activeTab === "audit") return item.kind === "audit";
    return true;
  });

  return (
    <Card className="border border-border bg-card">
      <CardHeader className="p-4 pb-2 border-b border-border/60">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-semibold flex items-center gap-2 text-foreground">
            <MessageSquare className="w-4 h-4 text-primary" />
            <span>Section K: Activity Log & Team Collaboration</span>
          </CardTitle>

          <div className="flex items-center gap-1 bg-muted p-0.5 rounded text-[11px]">
            <button
              type="button"
              onClick={() => setActiveTab("all")}
              className={`px-2 py-0.5 rounded font-medium transition-colors cursor-pointer ${
                activeTab === "all" ? "bg-card text-foreground shadow-xs" : "text-muted-foreground"
              }`}
            >
              All ({timelineItems.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("comments")}
              className={`px-2 py-0.5 rounded font-medium transition-colors cursor-pointer ${
                activeTab === "comments" ? "bg-card text-foreground shadow-xs" : "text-muted-foreground"
              }`}
            >
              Comments ({workOrder.comments.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("audit")}
              className={`px-2 py-0.5 rounded font-medium transition-colors cursor-pointer ${
                activeTab === "audit" ? "bg-card text-foreground shadow-xs" : "text-muted-foreground"
              }`}
            >
              Audit Trail ({workOrder.activityHistory.length})
            </button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-4 space-y-4">
        {/* Comment Composer */}
        <form onSubmit={handleSendComment} className="flex gap-2">
          <Input
            value={commentInput}
            onChange={(e) => setCommentInput(e.target.value)}
            placeholder="Post a technician update, observation, or question..."
            className="text-xs bg-muted/20 border-border h-9"
          />
          <Button
            type="submit"
            disabled={!commentInput.trim()}
            className="h-9 px-3.5 bg-primary text-primary-foreground text-xs font-semibold cursor-pointer shrink-0"
          >
            <Send className="w-3.5 h-3.5 mr-1" />
            Send
          </Button>
        </form>

        {/* Timeline Items */}
        <div className="space-y-3 pt-1">
          {filteredTimeline.length === 0 ? (
            <div className="p-4 text-center text-xs text-muted-foreground italic">
              No activity records found.
            </div>
          ) : (
            filteredTimeline.map((item) => {
              const isComment = item.kind === "comment";
              return (
                <div
                  key={item.id}
                  className="flex items-start gap-2.5 text-xs p-2.5 rounded-lg border border-border/80 bg-muted/20"
                >
                  <Avatar className="w-6 h-6 text-[10px] mt-0.5 shrink-0 bg-primary/20 text-primary">
                    <AvatarFallback>{item.author[0]}</AvatarFallback>
                  </Avatar>

                  <div className="flex-1 min-w-0 space-y-0.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-foreground truncate">
                        {item.author}{" "}
                        <span className="font-normal text-muted-foreground text-[10px]">
                          ({item.role})
                        </span>
                      </span>
                      <span className="text-[10px] font-mono text-muted-foreground shrink-0">
                        {format(parseISO(item.timestamp), "MMM dd, HH:mm")}
                      </span>
                    </div>

                    <p
                      className={`text-xs leading-relaxed ${
                        isComment ? "text-foreground font-medium" : "text-muted-foreground"
                      }`}
                    >
                      {item.content}
                    </p>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </CardContent>
    </Card>
  );
}


"use client";

import React from "react";
import { Bell, Check, CheckCheck } from "lucide-react";
import { format } from "date-fns";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { useNotifications } from "../hooks/useNotifications";
import { cn } from "@/lib/utils";

export function NotificationBell() {
  const {
    notifications,
    unreadCount,
    unreadBadge,
    isLoading,
    markRead,
  } = useNotifications({ pageSize: 20 });

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className="relative inline-flex h-8 w-8 items-center justify-center rounded-md hover:bg-muted/70 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        aria-label={`Notifications${unreadCount > 0 ? ` (${unreadBadge} unread)` : ""}`}
      >
        <Bell className="h-4 w-4" />

        {unreadCount > 0 && (
          <span
            className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-danger px-1 text-[10px] font-bold text-white leading-none tabular-nums"
            aria-hidden="true"
          >
            {unreadBadge}
          </span>
        )}
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align="end"
        className="w-80 shadow-floating border-border p-0"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-border">
          <p className="p-0 text-sm font-semibold">
            Notifications
          </p>

          {unreadCount > 0 && (
            <span className="text-xs text-muted-foreground">
              {unreadBadge} unread
            </span>
          )}
        </div>

        {/* Notification list */}
        <ScrollArea className="max-h-[420px]">
          {isLoading ? (
            <div className="space-y-2 p-3">
              {[1, 2, 3].map((n) => (
                <Skeleton
                  key={n}
                  className="h-14 w-full rounded-md"
                />
              ))}
            </div>
          ) : notifications.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-center px-4">
              <CheckCheck className="h-8 w-8 text-muted-foreground/40 mb-2" />

              <p className="text-sm font-medium text-muted-foreground">
                All caught up
              </p>

              <p className="text-xs text-muted-foreground/60 mt-1">
                No notifications to show
              </p>
            </div>
          ) : (
            <div className="divide-y divide-border/50">
              {notifications.map((n) => (
                <div
                  key={n.id}
                  className={cn(
                    "flex items-start gap-3 px-4 py-3 hover:bg-muted/40 transition-colors cursor-default",
                    !n.isRead && "bg-info/5"
                  )}
                >
                  {/* Unread indicator */}
                  <div className="mt-1.5 shrink-0">
                    {!n.isRead ? (
                      <span
                        className="block h-2 w-2 rounded-full bg-info"
                        aria-label="Unread"
                      />
                    ) : (
                      <span className="block h-2 w-2" />
                    )}
                  </div>

                  {/* Notification details */}
                  <div className="flex-1 min-w-0 space-y-0.5">
                    <p
                      className={cn(
                        "text-xs leading-snug",
                        !n.isRead && "font-semibold"
                      )}
                    >
                      {n.title}
                    </p>

                    {n.body && (
                      <p className="text-[11px] text-muted-foreground line-clamp-2">
                        {n.body}
                      </p>
                    )}

                    <p className="text-[10px] text-muted-foreground font-mono tabular-nums">
                      {format(
                        new Date(n.createdAt),
                        "MMM d, h:mm a"
                      )}
                    </p>
                  </div>

                  {/* Mark as read */}
                  {!n.isRead && (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6 shrink-0 mt-0.5"
                      aria-label="Mark as read"
                      onClick={(e) => {
                        e.stopPropagation();
                        markRead(n.id);
                      }}
                    >
                      <Check className="h-3.5 w-3.5" />
                    </Button>
                  )}
                </div>
              ))}
            </div>
          )}
        </ScrollArea>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export default NotificationBell;
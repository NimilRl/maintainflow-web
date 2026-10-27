/**
 * @file AccountSettingsTab.tsx
 * @description User personal preferences, notification matrix (in-app vs email), and session logout.
 */
"use client";

import React, { useState } from "react";
import Link from "next/link";
import { User, Bell, Key, LogOut } from "lucide-react";
import { toast } from "sonner";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAuthStore } from "@/stores/authStore";
import type { NotificationMatrixItem } from "../types";

const INITIAL_NOTIFICATIONS: NotificationMatrixItem[] = [
  {
    id: "wo_assigned",
    category: "Work Orders",
    label: "Work order assigned to me or my team",
    email: true,
    inApp: true,
  },
  {
    id: "wo_overdue",
    category: "Work Orders",
    label: "Work order becomes overdue",
    email: true,
    inApp: true,
  },
  {
    id: "comment_mention",
    category: "Comments",
    label: "Teammate mentions me in a work order comment",
    email: true,
    inApp: true,
  },
  {
    id: "request_approval",
    category: "Requests",
    label: "New work request requires management approval",
    email: false,
    inApp: true,
  },
  {
    id: "procedure_updated",
    category: "Procedures",
    label: "Standard procedure published or revised",
    email: false,
    inApp: true,
  },
];

export function AccountSettingsTab() {
  const { user, logout } = useAuthStore();
  const [notifications, setNotifications] = useState<NotificationMatrixItem[]>(INITIAL_NOTIFICATIONS);

  const userInitial = user?.firstName ? user.firstName[0].toUpperCase() : "U";
  const userFullName = user?.firstName ? `${user.firstName} ${user.lastName ?? ""}`.trim() : "Current User";

  const toggleChannel = (id: string, channel: "email" | "inApp") => {
    setNotifications((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, [channel]: !item[channel] } : item
      )
    );
    toast.success("Notification preferences updated");
  };

  return (
    <div className="space-y-6">
      {/* Profile Overview Card */}
      <div className="rounded-2xl border border-border bg-card p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Avatar size="lg" className="w-14 h-14 bg-primary/10 text-primary border border-primary/20 shrink-0">
            <AvatarFallback className="text-lg font-bold text-primary">
              {userInitial}
            </AvatarFallback>
          </Avatar>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-base font-semibold text-foreground">{userFullName}</h3>
              <Badge variant="outline" className="text-[10px] capitalize font-medium">
                {user?.role || "Member"}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5 font-mono">
              {user?.email || "user@maintainflow.com"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <Link
            href="/security"
            className="inline-flex items-center justify-center border border-border bg-card hover:bg-muted text-foreground h-9 gap-1.5 text-xs rounded-full px-4 font-medium transition-colors"
          >
            <Key className="w-3.5 h-3.5" />
            Change password
          </Link>
          <Button
            variant="ghost"
            size="sm"
            onClick={logout}
            className="h-9 gap-1.5 text-xs text-destructive hover:text-destructive cursor-pointer rounded-full px-4"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign out
          </Button>
        </div>
      </div>

      {/* Notification Settings Matrix */}
      <div className="rounded-2xl border border-border bg-card p-6 shadow-xs space-y-4">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-lg bg-primary/10 text-primary border border-primary/20">
            <Bell className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-foreground">Notification Preferences</h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              Choose which alerts you receive through in-app notification badges versus email summaries.
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-border/70 overflow-hidden divide-y divide-border/60">
          <div className="grid grid-cols-[1fr_90px_90px] items-center px-4 py-2.5 bg-muted/30 text-xs font-semibold text-muted-foreground">
            <span>Event &amp; Trigger</span>
            <span className="text-center">In-App</span>
            <span className="text-center">Email</span>
          </div>

          {notifications.map((item) => (
            <div
              key={item.id}
              className="grid grid-cols-[1fr_90px_90px] items-center px-4 py-3 hover:bg-muted/20 transition-colors"
            >
              <div>
                <span className="text-[10px] uppercase font-semibold text-muted-foreground/80 block">
                  {item.category}
                </span>
                <span className="text-xs font-medium text-foreground">{item.label}</span>
              </div>

              <div className="flex justify-center">
                <Button
                  type="button"
                  variant={item.inApp ? "default" : "outline"}
                  size="sm"
                  onClick={() => toggleChannel(item.id, "inApp")}
                  className="h-7 px-2.5 text-[11px] rounded-full font-medium"
                >
                  {item.inApp ? "On" : "Off"}
                </Button>
              </div>

              <div className="flex justify-center">
                <Button
                  type="button"
                  variant={item.email ? "default" : "outline"}
                  size="sm"
                  onClick={() => toggleChannel(item.id, "email")}
                  className="h-7 px-2.5 text-[11px] rounded-full font-medium"
                >
                  {item.email ? "On" : "Off"}
                </Button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default AccountSettingsTab;

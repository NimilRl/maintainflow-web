/**
 * @file Sidebar.tsx
 * @description Main application sidebar adhering to MAINTAINX_FLOW §3 and Calm Precision.
 * Features smooth collapse transition, dedicated scroll container, and sticky bottom footer
 * ensuring the Settings link never clips or overlaps content.
 */
"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ClipboardList,
  Inbox,
  MessageSquare,
  BarChart3,
  Zap,
  Gauge,
  Boxes,
  Package,
  CalendarCheck,
  Tag,
  MapPin,
  Users,
  Building2,
  PanelLeftClose,
  PanelLeft,
  Settings,
} from "lucide-react";
import { useUiStore } from "@/stores/uiStore";
import { NavSection } from "./NavSection";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";

const WORK_ITEMS = [
  { label: "Work Orders", href: "/work-orders", icon: ClipboardList },
  { label: "Requests", href: "/requests", icon: Inbox },
  { label: "Messages", href: "/messages", icon: MessageSquare },
];

const OPTIMIZE_ITEMS = [
  { label: "Reporting", href: "/reporting", icon: BarChart3 },
  { label: "Automations", href: "/automations", icon: Zap },
  { label: "Meters", href: "/meters", icon: Gauge },
];

const MANAGE_ITEMS = [
  { label: "Assets", href: "/assets", icon: Boxes },
  { label: "Parts Inventory", href: "/parts", icon: Package },
  { label: "Maintenance Plans", href: "/plans", icon: CalendarCheck },
  { label: "Categories", href: "/categories", icon: Tag },
  { label: "Locations", href: "/locations", icon: MapPin },
  { label: "Teams / Users", href: "/users", icon: Users },
  { label: "Vendors", href: "/vendors", icon: Building2 },
];

export function Sidebar() {
  const { sidebarCollapsed, toggleSidebar } = useUiStore();
  const pathname = usePathname();
  const isSettingsActive = pathname === "/settings" || pathname.startsWith("/settings/");

  return (
    <aside
      className={cn(
        "relative flex flex-col h-screen border-r border-sidebar-border bg-sidebar text-sidebar-foreground select-none z-30 transition-[width] duration-200 ease-out",
        sidebarCollapsed ? "w-16" : "w-60"
      )}
    >
      {/* Header / Brand */}
      <div className="flex items-center justify-between h-14 px-3 border-b border-sidebar-border shrink-0">
        {!sidebarCollapsed ? (
          <Link href="/work-orders" className="flex items-center gap-2.5 font-bold">
            <div className="flex items-center justify-center w-7 h-7 rounded-md bg-primary text-primary-foreground font-black text-xs shadow-xs">
              M
            </div>
            <span className="text-sm font-semibold tracking-tight text-sidebar-foreground">
              MaintainFlow
            </span>
          </Link>
        ) : (
          <div className="flex items-center justify-center w-7 h-7 mx-auto rounded-md bg-primary text-primary-foreground font-black text-xs shadow-xs">
            M
          </div>
        )}
        <Button
          variant="ghost"
          size="icon"
          onClick={toggleSidebar}
          className="h-7 w-7 text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-hover cursor-pointer"
          aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {sidebarCollapsed ? (
            <PanelLeft className="w-3.5 h-3.5" />
          ) : (
            <PanelLeftClose className="w-3.5 h-3.5" />
          )}
        </Button>
      </div>

      {/* Navigation Sections in dedicated ScrollArea (never clips) */}
      <div className="flex-1 min-h-0 overflow-hidden">
        <ScrollArea className="h-full px-2 py-2.5">
          <NavSection title="Work" items={WORK_ITEMS} collapsed={sidebarCollapsed} />
          <NavSection title="Optimize" items={OPTIMIZE_ITEMS} collapsed={sidebarCollapsed} />
          <NavSection title="Manage" items={MANAGE_ITEMS} collapsed={sidebarCollapsed} />
        </ScrollArea>
      </div>

      {/* Sticky Bottom Footer: Settings (Guaranteed no overlap / clipping) */}
      <div className="shrink-0 p-2.5 border-t border-sidebar-border bg-sidebar">
        <Link
          href="/settings"
          className={cn(
            "group relative flex items-center gap-2.5 px-3 py-2 text-xs font-medium rounded-md transition-all",
            sidebarCollapsed && "justify-center px-0",
            isSettingsActive
              ? "bg-sidebar-accent text-sidebar-accent-foreground font-semibold"
              : "text-sidebar-foreground/70 hover:bg-sidebar-hover hover:text-sidebar-foreground"
          )}
          title="Settings"
        >
          {isSettingsActive && (
            <span className="absolute left-0 top-1.5 bottom-1.5 w-0.5 rounded-r bg-primary" />
          )}
          <Settings
            className={cn(
              "w-4 h-4 transition-colors",
              isSettingsActive ? "text-sidebar-accent-foreground" : "text-sidebar-foreground/70 group-hover:text-sidebar-foreground"
            )}
          />
          {!sidebarCollapsed && <span>Settings</span>}
        </Link>
      </div>
    </aside>
  );
}

export default Sidebar;

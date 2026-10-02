/**
 * @file Sidebar.tsx
 * @description Main application sidebar adhering to design.md §3 & §4 (Warm Paper + Section Colors).
 * Renders sections from navConfig in order: Work, Equipment, Supply, Insights.
 * Admin section is pinned to the bottom, collapsed by default, with open/closed state in uiStore.
 * Role-aware cosmetic visibility applied per design.md §4.
 */
"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  PanelLeftClose,
  PanelLeft,
  ChevronDown,
  Shield,
} from "lucide-react";
import { useUiStore } from "@/stores/uiStore";
import { useAuthStore } from "@/stores/authStore";
import {
  getNavItemsForSection,
  SECTION_LABELS,
  type NavSectionKey,
} from "./navConfig";
import { NavSection } from "./NavSection";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";

const MAIN_SECTIONS: NavSectionKey[] = ["work", "equipment", "supply", "insights"];

export function Sidebar() {
  const { sidebarCollapsed, toggleSidebar, adminCollapsed, toggleAdminCollapsed } =
    useUiStore();
  const { user } = useAuthStore();
  const pathname = usePathname();

  const userRole = user?.role;
  const adminItems = getNavItemsForSection("admin", userRole);
  const isCurrentRouteAdmin =
    pathname.startsWith("/users") ||
    pathname.startsWith("/categories") ||
    pathname.startsWith("/settings");

  // If user navigated directly to an admin route, show the section
  const isAdminOpen = !adminCollapsed || isCurrentRouteAdmin;

  return (
    <aside
      className={cn(
        "relative flex flex-col h-screen border-r border-sidebar-border bg-sidebar text-sidebar-foreground select-none z-30 transition-[width] duration-200 ease-out",
        sidebarCollapsed ? "w-16" : "w-60"
      )}
    >
      {/* Brand Header */}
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

      {/* Main Navigation in ScrollArea (Work, Equipment, Supply, Insights) */}
      <div className="flex-1 min-h-0 overflow-hidden">
        <ScrollArea className="h-full px-2 py-2">
          {MAIN_SECTIONS.map((sectionKey) => {
            const items = getNavItemsForSection(sectionKey, userRole);
            if (items.length === 0) return null;
            return (
              <NavSection
                key={sectionKey}
                sectionKey={sectionKey}
                title={SECTION_LABELS[sectionKey]}
                items={items}
                collapsed={sidebarCollapsed}
              />
            );
          })}
        </ScrollArea>
      </div>

      {/* Sticky Bottom Section: Admin (collapsible, pinned to bottom) */}
      {adminItems.length > 0 && (
        <div className="shrink-0 p-2 border-t border-sidebar-border bg-sidebar">
          {!sidebarCollapsed ? (
            <div>
              <button
                type="button"
                onClick={toggleAdminCollapsed}
                className="flex items-center justify-between w-full px-2.5 py-1 text-[11px] font-semibold tracking-wider transition-colors cursor-pointer select-none rounded hover:bg-sidebar-hover"
                style={{ color: "var(--section-admin-fg)" }}
                aria-expanded={isAdminOpen}
              >
                <span>Admin</span>
                <ChevronDown
                  className={cn(
                    "w-3.5 h-3.5 transition-transform duration-200",
                    !isAdminOpen && "-rotate-90"
                  )}
                />
              </button>

              {isAdminOpen && (
                <div className="mt-1 space-y-0.5">
                  {adminItems.map((item) => {
                    const Icon = item.icon;
                    const isActive =
                      pathname === item.href ||
                      (item.href !== "/" && pathname.startsWith(`${item.href}/`));

                    return (
                      <Link
                        key={item.id}
                        href={item.href}
                        data-nav-item={item.id}
                        data-active={isActive ? "true" : undefined}
                        className={cn(
                          "group flex items-center gap-2.5 px-2.5 py-1.5 text-xs rounded-md transition-colors",
                          isActive
                            ? "font-semibold"
                            : "font-medium text-sidebar-foreground/80 hover:text-sidebar-foreground hover:bg-sidebar-hover"
                        )}
                        style={
                          isActive
                            ? {
                                backgroundColor: "var(--section-admin-tint)",
                                color: "var(--section-admin-fg)",
                              }
                            : undefined
                        }
                      >
                        <div
                          data-slot="nav-icon-tile"
                          className="w-5 h-5 rounded flex items-center justify-center shrink-0 transition-colors"
                          style={{
                            backgroundColor: isActive
                              ? "var(--section-admin-solid)"
                              : "var(--section-admin-tint)",
                          }}
                        >
                          <Icon
                            className="w-3.5 h-3.5"
                            style={{
                              color: isActive
                                ? "var(--section-admin-on)"
                                : "var(--section-admin-fg)",
                            }}
                          />
                        </div>
                        <span className="truncate">{item.label}</span>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          ) : (
            <div>
              <button
                type="button"
                onClick={toggleAdminCollapsed}
                title={isAdminOpen ? "Collapse Admin" : "Expand Admin"}
                className="flex items-center justify-center w-10 h-10 mx-auto rounded-md text-sidebar-foreground/70 hover:bg-sidebar-hover hover:text-sidebar-foreground transition-colors cursor-pointer"
              >
                <Shield className="w-4 h-4" style={{ color: "var(--section-admin-fg)" }} />
              </button>

              {isAdminOpen && (
                <div className="mt-1 space-y-1">
                  {adminItems.map((item) => {
                    const Icon = item.icon;
                    const isActive =
                      pathname === item.href ||
                      (item.href !== "/" && pathname.startsWith(`${item.href}/`));

                    return (
                      <Link
                        key={item.id}
                        href={item.href}
                        title={item.label}
                        data-nav-item={item.id}
                        data-active={isActive ? "true" : undefined}
                        className="flex items-center justify-center w-10 h-10 mx-auto rounded-md transition-colors"
                        style={
                          isActive
                            ? { backgroundColor: "var(--section-admin-tint)" }
                            : undefined
                        }
                      >
                        <div
                          data-slot="nav-icon-tile"
                          className="w-5 h-5 rounded flex items-center justify-center shrink-0 transition-colors"
                          style={{
                            backgroundColor: isActive
                              ? "var(--section-admin-solid)"
                              : "var(--section-admin-tint)",
                          }}
                        >
                          <Icon
                            className="w-3.5 h-3.5"
                            style={{
                              color: isActive
                                ? "var(--section-admin-on)"
                                : "var(--section-admin-fg)",
                            }}
                          />
                        </div>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </aside>
  );
}

export default Sidebar;

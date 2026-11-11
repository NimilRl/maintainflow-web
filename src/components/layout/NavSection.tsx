/**
 * @file NavSection.tsx
 * @description Collapsible navigation section styled with Warm Paper + Section Colors.
 * Uses 20px icon tiles: section tint when inactive, solid section color when active.
 * Roadmap items with status: 'soon' render as non-link, muted items with a 'Soon' chip and tooltip.
 * Section group headers are rendered in sentence case in the section's foreground color.
 * Follows design.md §3, §4 and rules.md §1.
 */
"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import type { NavItemConfig, NavSectionKey } from "./navConfig";
import { useMessagesUnreadCount } from "@/features/messages/hooks/useMessagesQueries";

function MessagesNavBadge({ collapsed }: { collapsed?: boolean }) {
  const { unreadCount } = useMessagesUnreadCount();

  if (!unreadCount || unreadCount <= 0) return null;

  if (collapsed) {
    return (
      <span
        data-slot="messages-unread-dot"
        className="absolute top-1 right-1 w-2 h-2 rounded-full bg-primary ring-2 ring-sidebar"
      />
    );
  }

  return (
    <span
      data-slot="messages-unread-badge"
      className="ml-auto inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 text-[10px] font-bold rounded-full bg-primary text-primary-foreground leading-none shrink-0"
    >
      {unreadCount > 99 ? "99+" : unreadCount}
    </span>
  );
}

export interface NavItemRowProps {
  item: NavItemConfig;
  sectionKey: NavSectionKey;
  collapsed?: boolean;
  inDrawer?: boolean;
  onNavigate?: () => void;
}

export function NavItemRow({
  item,
  sectionKey,
  collapsed = false,
  inDrawer = false,
  onNavigate,
}: NavItemRowProps) {
  const pathname = usePathname();
  const Icon = item.icon;

  // ─── 'soon' roadmap items: non-link, muted, aria-disabled, with 'Soon' chip ─
  if (item.status === "soon") {
    if (collapsed) {
      return (
        <div
          data-nav-item={item.id}
          data-status="soon"
          aria-disabled="true"
          tabIndex={-1}
          title={`${item.label} (Coming soon)`}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
          }}
          className="relative flex items-center justify-center w-10 h-10 mx-auto rounded-md select-none cursor-default"
        >
          <div
            data-slot="nav-icon-tile"
            className="w-5 h-5 rounded flex items-center justify-center shrink-0 transition-colors"
            style={{
              backgroundColor: `var(--section-${sectionKey}-tint)`,
            }}
          >
            <Icon className="w-3.5 h-3.5 text-muted-foreground" />
          </div>
        </div>
      );
    }

    return (
      <div
        data-nav-item={item.id}
        data-status="soon"
        data-drawer-item={inDrawer ? "true" : undefined}
        aria-disabled="true"
        tabIndex={-1}
        title="Coming soon"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
        }}
        className={cn(
          "group flex items-center gap-2 rounded-md select-none text-muted-foreground cursor-default",
          inDrawer ? "min-h-[44px] px-3 py-2 text-sm" : "px-2 py-1.5 text-xs"
        )}
      >
        <div
          data-slot="nav-icon-tile"
          className="w-5 h-5 rounded flex items-center justify-center shrink-0 transition-colors"
          style={{
            backgroundColor: `var(--section-${sectionKey}-tint)`,
          }}
        >
          <Icon className="w-3.5 h-3.5 text-muted-foreground" />
        </div>
        <span className="truncate text-muted-foreground">{item.label}</span>
        <span
          data-slot="soon-chip"
          className="ml-auto text-[11px] font-medium px-1.5 py-0.5 rounded leading-none select-none bg-card text-muted-foreground border border-border shrink-0"
        >
          Soon
        </span>
      </div>
    );
  }

  // ─── 'live' items: active/inactive clickable links ────────────────────────
  const isActive =
    pathname === item.href ||
    (item.href !== "/" && pathname.startsWith(`${item.href}/`));

  if (collapsed) {
    return (
      <Link
        href={item.href}
        title={item.label}
        data-nav-item={item.id}
        data-status="live"
        data-active={isActive ? "true" : undefined}
        className="relative flex items-center justify-center w-10 h-10 mx-auto rounded-md transition-colors"
        style={
          isActive
            ? { backgroundColor: `var(--section-${sectionKey}-tint)` }
            : undefined
        }
      >
        <div
          data-slot="nav-icon-tile"
          className="w-5 h-5 rounded flex items-center justify-center shrink-0 transition-colors"
          style={{
            backgroundColor: isActive
              ? `var(--section-${sectionKey}-solid)`
              : `var(--section-${sectionKey}-tint)`,
          }}
        >
          <Icon
            className="w-3.5 h-3.5"
            style={{
              color: isActive
                ? `var(--section-${sectionKey}-on)`
                : `var(--section-${sectionKey}-fg)`,
            }}
          />
        </div>
        {item.id === "messages" && <MessagesNavBadge collapsed />}
        {item.id === "work-orders-preview" && (
          <span
            data-slot="demo-nav-dot"
            className="absolute top-1 right-1 w-2 h-2 rounded-full bg-amber-500 ring-2 ring-sidebar"
          />
        )}
      </Link>
    );
  }

  return (
    <Link
      href={item.href}
      data-nav-item={item.id}
      data-status="live"
      data-active={isActive ? "true" : undefined}
      data-drawer-item={inDrawer ? "true" : undefined}
      onClick={() => onNavigate?.()}
      className={cn(
        "group flex items-center gap-2.5 rounded-md transition-colors",
        inDrawer ? "min-h-[44px] px-3 py-2 text-sm" : "px-2 py-1.5 text-xs",
        isActive
          ? "font-semibold"
          : "font-medium text-sidebar-foreground/80 hover:text-sidebar-foreground hover:bg-sidebar-hover"
      )}
      style={
        isActive
          ? {
              backgroundColor: `var(--section-${sectionKey}-tint)`,
              color: `var(--section-${sectionKey}-fg)`,
            }
          : undefined
      }
    >
      <div
        data-slot="nav-icon-tile"
        className="w-5 h-5 rounded flex items-center justify-center shrink-0 transition-colors"
        style={{
          backgroundColor: isActive
            ? `var(--section-${sectionKey}-solid)`
            : `var(--section-${sectionKey}-tint)`,
        }}
      >
        <Icon
          className="w-3.5 h-3.5"
          style={{
            color: isActive
              ? `var(--section-${sectionKey}-on)`
              : `var(--section-${sectionKey}-fg)`,
          }}
        />
      </div>
      <span className="truncate">{item.label}</span>
      {item.id === "messages" && <MessagesNavBadge />}
      {item.id === "work-orders-preview" && (
        <span
          data-slot="demo-nav-badge"
          className="ml-auto text-[10px] font-bold px-1.5 py-0.5 rounded leading-none select-none bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30 shrink-0"
        >
          DEMO
        </span>
      )}
    </Link>
  );
}

export interface NavSectionProps {
  sectionKey: NavSectionKey;
  title: string;
  items: NavItemConfig[];
  collapsed?: boolean;
  inDrawer?: boolean;
  onNavigate?: () => void;
}

export function NavSection({
  sectionKey,
  title,
  items,
  collapsed = false,
  inDrawer = false,
  onNavigate,
}: NavSectionProps) {
  if (items.length === 0) return null;

  if (collapsed) {
    return (
      <div className="py-1.5 space-y-1">
        {items.map((item) => (
          <NavItemRow
            key={item.id}
            item={item}
            sectionKey={sectionKey}
            collapsed={true}
          />
        ))}
      </div>
    );
  }

  return (
    <div className={inDrawer ? "py-2.5" : "py-2"}>
      {title && (
        <div
          className={cn(
            "font-semibold tracking-wider select-none",
            inDrawer ? "px-3 py-1.5 text-xs" : "px-2.5 py-1 text-[11px]"
          )}
          style={{ color: `var(--section-${sectionKey}-fg)` }}
        >
          {title}
        </div>
      )}

      <div className={cn("mt-1", inDrawer ? "space-y-1" : "space-y-0.5")}>
        {items.map((item) => (
          <NavItemRow
            key={item.id}
            item={item}
            sectionKey={sectionKey}
            collapsed={false}
            inDrawer={inDrawer}
            onNavigate={onNavigate}
          />
        ))}
      </div>
    </div>
  );
}

export default NavSection;

/**
 * @file Topbar.tsx
 * @description Persistent top application bar adhering to Calm Precision aesthetics.
 * Responsive design: Hamburger + Logo on <1024px; full facility and theme switcher on >=1024px.
 * On <1024px, facility switcher, compact theme dropdown, dark mode, and help move into avatar menu.
 */
"use client";

import React from "react";
import Link from "next/link";
import { Building, ChevronDown, Menu, Settings } from "lucide-react";
import { useSiteStore, type Site } from "@/stores/siteStore";
import { unwrapArray } from "@/lib/api/unwrap";
import { useAuthStore } from "@/stores/authStore";
import { ThemeToggle } from "./ThemeToggle";
import { NotificationBell } from "@/features/notifications/components/NotificationBell";
import { GlobalSearch } from "@/features/search/components/GlobalSearch";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useUiStore } from "@/stores/uiStore";
import { ThemeSwitcher } from "../theme-switcher";

export function Topbar() {
  const { activeSiteId, sites, setActiveSiteId } = useSiteStore();
  const { user, logout } = useAuthStore();
  const { mobileNavOpen, toggleMobileNav, toggleShortcutsModal } = useUiStore();

  const safeSites = unwrapArray<Site>(sites);
  const activeSite = safeSites.find((s) => s.id === activeSiteId) || {
    id: "default",
    name: "Main Facility",
  };

  const userInitial = user?.firstName ? user.firstName[0].toUpperCase() : "A";
  const userDisplayName = user ? `${user.firstName} ${user.lastName}` : "Chief Auditor";

  return (
    <header className="flex items-center h-14 px-3 sm:px-5 border-b border-border bg-background shrink-0 select-none z-20 gap-2">
      {/* Left: Mobile Hamburger & Logo (<1024px) / Desktop Facility Selector (>=1024px) — shrink-0 so it never gives up space */}
      <div className="flex items-center gap-2.5 shrink-0">
        <button
          type="button"
          data-hamburger-trigger="true"
          onClick={toggleMobileNav}
          className="inline-flex lg:hidden items-center justify-center h-10 w-10 min-h-[44px] min-w-[44px] rounded-md text-foreground/80 hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
          aria-label="Open navigation menu"
          aria-expanded={mobileNavOpen}
        >
          <Menu className="w-5 h-5" />
        </button>

        {/* Brand logo on mobile */}
        <Link href="/work-orders" className="flex items-center gap-2 font-bold lg:hidden">
          <div className="flex items-center justify-center w-7 h-7 rounded-md bg-primary text-primary-foreground font-black text-xs shadow-xs">
            M
          </div>
          <span className="text-sm font-semibold tracking-tight text-foreground hidden sm:inline truncate max-w-[120px]">
            MaintainFlow
          </span>
        </Link>

        {/* Facility Selector: Desktop only */}
        <div className="hidden lg:flex items-center gap-2">
          <DropdownMenu>
            <DropdownMenuTrigger
              className="inline-flex items-center gap-2 h-8 px-2.5 text-xs font-medium rounded-md border border-border bg-card hover:bg-accent hover:text-foreground transition-colors cursor-pointer select-none"
              title={activeSite.name}
            >
              <Building className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
              <span className="max-w-[140px] truncate">{activeSite.name}</span>
              <ChevronDown className="w-3 h-3 text-muted-foreground opacity-70 shrink-0" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-56 shadow-floating border-border">
              <DropdownMenuGroup>
                <DropdownMenuLabel className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                  Facility Scope (Site)
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                {safeSites.length === 0 ? (
                  <DropdownMenuItem disabled className="text-xs">
                    Main Facility (Default)
                  </DropdownMenuItem>
                ) : (
                  safeSites.map((site) => (
                    <DropdownMenuItem
                      key={site.id}
                      onClick={() => setActiveSiteId(site.id)}
                      className={`text-xs cursor-pointer ${
                        site.id === activeSiteId ? "bg-accent font-semibold text-primary" : ""
                      }`}
                    >
                      {site.name}
                    </DropdownMenuItem>
                  ))
                )}
              </DropdownMenuGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Center: Theme Switcher — flex-1 with min-w-0 so it compresses and never overlaps neighbors */}
      <div className="flex-1 min-w-0 flex justify-center items-center overflow-hidden">
        {/* Full pill group: >=1280px (xl) — shrink+min-w-0 ensures it compresses inside the flex-1 wrapper */}
        <ThemeSwitcher variant="full" className="hidden xl:flex shrink min-w-0 overflow-hidden" />
        {/* Compact icon-dropdown: 1024–1279px (lg to xl) */}
        <ThemeSwitcher variant="topbar-compact" className="hidden lg:flex xl:hidden shrink-0" />
      </div>

      {/* Right Actions — shrink-0 so it never gives up space */}
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        <GlobalSearch />

        <div className="hidden lg:flex items-center gap-2">
          <ThemeToggle />
          <button
            type="button"
            onClick={toggleShortcutsModal}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground transition-colors cursor-pointer text-xs font-semibold select-none shadow-xs"
            title="Keyboard shortcuts (?)"
            aria-label="Keyboard shortcuts"
          >
            ?
          </button>
          <div className="h-4 w-px bg-border/80 mx-1" aria-hidden="true" />
        </div>

        <NotificationBell />

        {/* User Profile Menu */}
        <DropdownMenu>
          <DropdownMenuTrigger className="inline-flex items-center gap-1.5 sm:gap-2 h-9 pl-1 pr-2 rounded-full hover:bg-muted/70 text-foreground transition-colors cursor-pointer select-none">
            <Avatar size="sm" className="bg-primary/10 text-primary border border-primary/20 shrink-0">
              <AvatarFallback className="text-[11px] font-semibold text-primary">
                {userInitial}
              </AvatarFallback>
            </Avatar>
            <span className="text-xs font-medium text-foreground max-w-[80px] sm:max-w-[120px] md:max-w-[140px] truncate">
              {userDisplayName}
            </span>
            <ChevronDown className="w-3 h-3 text-muted-foreground opacity-70 shrink-0" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56 shadow-floating border-border/80">
            <DropdownMenuGroup>
              <DropdownMenuLabel className="space-y-0.5">
                <p className="text-xs font-semibold text-foreground truncate">{userDisplayName}</p>
                <p className="text-[10px] text-muted-foreground font-mono truncate">
                  {user?.email || "admin@demo.com"}
                </p>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem disabled className="text-xs text-muted-foreground">
                Role:{" "}
                <span className="capitalize ml-1 text-foreground font-medium">
                  {user?.role || "admin"}
                </span>
              </DropdownMenuItem>

              {/* Mobile-only settings & quick controls (<1024px) */}
              <div className="lg:hidden">
                <DropdownMenuSeparator />
                <DropdownMenuLabel className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
                  Facility ({activeSite.name})
                </DropdownMenuLabel>
                {safeSites.map((site) => (
                  <DropdownMenuItem
                    key={site.id}
                    onClick={() => setActiveSiteId(site.id)}
                    className={`text-xs cursor-pointer ${
                      site.id === activeSiteId ? "bg-accent font-semibold text-primary" : ""
                    }`}
                  >
                    <Building className="w-3 h-3 mr-2 text-muted-foreground" />
                    <span className="truncate">{site.name}</span>
                  </DropdownMenuItem>
                ))}
                <DropdownMenuSeparator />
                <div className="p-1.5">
                  <ThemeSwitcher variant="compact" />
                </div>
                <DropdownMenuItem
                  onClick={toggleShortcutsModal}
                  className="text-xs cursor-pointer font-medium"
                >
                  Keyboard Shortcuts (?)
                </DropdownMenuItem>
              </div>

              <DropdownMenuSeparator />
              <DropdownMenuItem className="text-xs font-medium p-0">
                <Link
                  href="/settings"
                  className="flex items-center gap-2 w-full px-2 py-1.5 cursor-pointer"
                >
                  <Settings className="w-3.5 h-3.5 text-muted-foreground" />
                  Settings
                </Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={logout}
                className="text-xs text-destructive focus:text-destructive cursor-pointer font-medium"
              >
                Log out
              </DropdownMenuItem>
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}

export default Topbar;

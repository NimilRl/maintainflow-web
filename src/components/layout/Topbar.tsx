/**
 * @file Topbar.tsx
 * @description Persistent top application bar adhering to Calm Precision aesthetics.
 * Features styled facility (Site) switcher pill, ThemeToggle for instant dark/light mode switching,
 * and user profile menu with Avatar component.
 */
"use client";

import React from "react";
import { Building, ChevronDown, Menu } from "lucide-react";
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

export interface TopbarProps {
  /** Opens the off-canvas navigation drawer (menu button shows below md only). */
  onOpenNav?: () => void;
}

export function Topbar({ onOpenNav }: TopbarProps = {}) {
  const { activeSiteId, sites, setActiveSiteId } = useSiteStore();
  const { user, logout } = useAuthStore();

  const safeSites = unwrapArray<Site>(sites);
  const activeSite = safeSites.find((s) => s.id === activeSiteId) || {
    id: "default",
    name: "Main Facility",
  };

  const userInitial = user?.firstName ? user.firstName[0].toUpperCase() : "A";
  const userDisplayName = user ? `${user.firstName} ${user.lastName}` : "Admin User";

  return (
    <header className="flex items-center justify-between h-14 px-5 border-b border-border bg-background shrink-0">
      {/* Facility (Site) Switcher, with the mobile menu button before it */}
      <div className="flex items-center gap-2">
        {onOpenNav && (
          <button
            type="button"
            onClick={onOpenNav}
            aria-label="Open navigation"
            className="inline-flex size-11 items-center justify-center rounded-md text-foreground hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:hidden"
          >
            <Menu className="size-5" aria-hidden="true" />
          </button>
        )}
        <DropdownMenu>
          <DropdownMenuTrigger className="inline-flex items-center gap-2 h-8 px-2.5 text-xs font-medium rounded-md border border-border bg-card hover:bg-accent hover:text-foreground transition-colors cursor-pointer select-none">
            <Building className="w-3.5 h-3.5 text-muted-foreground" />
            <span className="max-w-[140px] truncate">{activeSite.name}</span>
            <ChevronDown className="w-3 h-3 text-muted-foreground opacity-70" />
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
                    className={`text-xs ${site.id === activeSiteId ? "bg-accent font-semibold text-primary" : ""}`}
                  >
                    {site.name}
                  </DropdownMenuItem>
                ))
              )}
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Right Actions: Theme Toggle, Notifications & User Menu */}
      <div className="flex items-center gap-2">
        <GlobalSearch />
        <ThemeToggle />
        <NotificationBell />

        <div className="h-4 w-px bg-border/80 mx-1" aria-hidden="true" />

        <DropdownMenu>
          <DropdownMenuTrigger className="inline-flex items-center gap-2 h-8 pl-1 pr-2 rounded-full hover:bg-muted/70 text-foreground transition-colors cursor-pointer select-none">
            <Avatar size="sm" className="bg-primary/10 text-primary border border-primary/20">
              <AvatarFallback className="text-[11px] font-semibold text-primary">
                {userInitial}
              </AvatarFallback>
            </Avatar>
            <span className="text-xs font-medium text-foreground max-w-[120px] truncate">
              {userDisplayName}
            </span>
            <ChevronDown className="w-3 h-3 text-muted-foreground opacity-70" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48 shadow-floating border-border/80">
            <DropdownMenuGroup>
              <DropdownMenuLabel className="space-y-0.5">
                <p className="text-xs font-semibold text-foreground">{userDisplayName}</p>
                <p className="text-[10px] text-muted-foreground font-mono">
                  {user?.email || "admin@demo.com"}
                </p>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem disabled className="text-xs text-muted-foreground">
                Role: <span className="capitalize ml-1 text-foreground font-medium">{user?.role || "admin"}</span>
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

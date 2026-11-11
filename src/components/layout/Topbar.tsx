/**
 * @file Topbar.tsx
 * @description Persistent top application bar adhering to Calm Precision aesthetics.
 * Responsive design: Hamburger + Logo on <1024px; full facility and theme switcher on >=1024px.
 * On <1024px, facility switcher, compact theme dropdown, dark mode, and help move into avatar menu.
 */
"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Building, ChevronDown, Menu, Settings, Plus } from "lucide-react";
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
import { CreateFacilityDialog } from "@/features/sites";
import { canManageSettings } from "@/lib/permissions";

export function Topbar() {
  const { activeSiteId, sites, setActiveSiteId } = useSiteStore();
  const { user, logout } = useAuthStore();
  const { mobileNavOpen, toggleMobileNav, toggleShortcutsModal } = useUiStore();
  const [createFacilityOpen, setCreateFacilityOpen] = useState(false);

  const canAddFacility =
    !user ||
    user.role === "admin" ||
    user.role === "owner" ||
    canManageSettings({ role: user?.role ?? ("viewer" as never) });

  const safeSites = unwrapArray<Site>(sites);
  const activeSite = safeSites.find((s) => s.id === activeSiteId) || {
    id: "default",
    name: "Main Facility",
  };

  const userInitial = user?.firstName ? user.firstName[0].toUpperCase() : "A";
  const userDisplayName = user ? `${user.firstName} ${user.lastName}` : "Chief Auditor";

  return (
    <header className="flex items-center justify-between h-14 px-3 sm:px-5 border-b border-border bg-background shrink-0 select-none z-20">
      {/* Left: Mobile Hamburger & Logo (<1024px) / Desktop Facility Selector (>=1024px) */}
      <div className="flex items-center gap-2.5 min-w-0">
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
                      className={`text-xs cursor-pointer ${site.id === activeSiteId ? "bg-accent font-semibold text-primary" : ""
                        }`}
                    >
                      {site.name}
                    </DropdownMenuItem>
                  ))
                )}
                {canAddFacility && (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      onClick={() => setCreateFacilityOpen(true)}
                      className="text-xs cursor-pointer font-medium text-primary focus:text-primary gap-1.5"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add New Facility</span>
                    </DropdownMenuItem>
                  </>
                )}
              </DropdownMenuGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Center: Desktop Theme Switcher pill group (>=1024px) */}
      <ThemeSwitcher variant="auto" />

      {/* Right Actions */}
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
                    className={`text-xs cursor-pointer ${site.id === activeSiteId ? "bg-accent font-semibold text-primary" : ""
                      }`}
                  >
                    <Building className="w-3 h-3 mr-2 text-muted-foreground" />
                    <span className="truncate">{site.name}</span>
                  </DropdownMenuItem>
                ))}
                {canAddFacility && (
                  <DropdownMenuItem
                    onClick={() => setCreateFacilityOpen(true)}
                    className="text-xs cursor-pointer font-medium text-primary focus:text-primary gap-1.5"
                  >
                    <Plus className="w-3.5 h-3.5 mr-0.5" />
                    <span>Add New Facility</span>
                  </DropdownMenuItem>
                )}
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

      <CreateFacilityDialog
        open={createFacilityOpen}
        onOpenChange={setCreateFacilityOpen}
      />
    </header>
  );
}

export default Topbar;

/**
 * @file MobileNavDrawer.tsx
 * @description Accessible off-canvas navigation drawer for mobile and tablet viewports (<1024px).
 * Features slide-in animation, backdrop, focus trap, Esc-to-close, body scroll lock,
 * route-change auto-close, safe-area insets, and 44px tap targets.
 */
"use client";

import React, { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { X, ChevronDown } from "lucide-react";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import { useUiStore } from "@/stores/uiStore";
import { useAuthStore } from "@/stores/authStore";
import { useEffectivePermissions } from "@/features/auth/hooks/useCan";
import {
  getNavItemsForSection,
  SECTION_LABELS,
  type NavSectionKey,
} from "./navConfig";
import { NavSection, NavItemRow } from "./NavSection";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";

const MAIN_SECTIONS: NavSectionKey[] = ["work", "equipment", "supply", "insights"];

export function MobileNavDrawer() {
  const { mobileNavOpen, setMobileNavOpen, adminCollapsed, toggleAdminCollapsed } =
    useUiStore();
  const { user } = useAuthStore();
  const pathname = usePathname();
  const shouldReduceMotion = useReducedMotion();
  const drawerRef = useRef<HTMLDivElement>(null);

  const userRole = user?.role;
  const { keys: permissions } = useEffectivePermissions();
  const adminItems = getNavItemsForSection("admin", userRole, permissions);
  const isCurrentRouteAdmin =
    pathname.startsWith("/users") ||
    pathname.startsWith("/categories") ||
    pathname.startsWith("/settings");
  const isAdminOpen = !adminCollapsed || isCurrentRouteAdmin;

  // Auto-close on route change
  useEffect(() => {
    if (mobileNavOpen) {
      setMobileNavOpen(false);
    }
  }, [pathname]); // eslint-disable-line react-hooks/exhaustive-deps

  // Body scroll lock and focus trap
  useEffect(() => {
    if (!mobileNavOpen) return;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const previouslyFocused = document.activeElement as HTMLElement | null;
    const closeBtn = drawerRef.current?.querySelector<HTMLButtonElement>('[data-drawer-close="true"]');
    closeBtn?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMobileNavOpen(false);
        return;
      }
      if (e.key === "Tab" && drawerRef.current) {
        const focusable = drawerRef.current.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener("keydown", handleKeyDown);
      previouslyFocused?.focus?.();
    };
  }, [mobileNavOpen, setMobileNavOpen]);

  return (
    <AnimatePresence>
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          {/* Backdrop overlay */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={() => setMobileNavOpen(false)}
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            aria-hidden="true"
          />

          {/* Drawer content */}
          <motion.aside
            ref={drawerRef}
            role="dialog"
            aria-modal="true"
            aria-label="Navigation drawer"
            initial={shouldReduceMotion ? { opacity: 0 } : { x: "-100%" }}
            animate={shouldReduceMotion ? { opacity: 1 } : { x: 0 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { x: "-100%" }}
            transition={{ duration: 0.22, ease: "easeOut" }}
            className="fixed top-0 bottom-0 left-0 w-[290px] max-w-[85vw] bg-sidebar text-sidebar-foreground border-r border-sidebar-border flex flex-col shadow-2xl safe-pl safe-pb safe-pt z-50 select-none"
          >
            {/* Drawer Header */}
            <div className="flex items-center justify-between h-14 px-4 border-b border-sidebar-border shrink-0">
              <Link
                href="/work-orders"
                onClick={() => setMobileNavOpen(false)}
                className="flex items-center gap-2.5 font-bold"
              >
                <div className="flex items-center justify-center w-8 h-8 rounded-md bg-primary text-primary-foreground font-black text-sm shadow-xs">
                  M
                </div>
                <span className="text-base font-semibold tracking-tight text-sidebar-foreground">
                  MaintainFlow
                </span>
              </Link>
              <Button
                variant="ghost"
                size="icon"
                data-drawer-close="true"
                onClick={() => setMobileNavOpen(false)}
                className="h-10 w-10 min-h-[44px] min-w-[44px] text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-hover cursor-pointer"
                aria-label="Close navigation menu"
              >
                <X className="w-5 h-5" />
              </Button>
            </div>

            {/* Scrollable Navigation */}
            <div className="flex-1 min-h-0 overflow-hidden">
              <ScrollArea className="h-full px-3 py-2">
                {MAIN_SECTIONS.map((sectionKey) => {
                  const items = getNavItemsForSection(sectionKey, userRole, permissions);
                  if (items.length === 0) return null;
                  return (
                    <NavSection
                      key={sectionKey}
                      sectionKey={sectionKey}
                      title={SECTION_LABELS[sectionKey]}
                      items={items}
                      inDrawer={true}
                      onNavigate={() => setMobileNavOpen(false)}
                    />
                  );
                })}
              </ScrollArea>
            </div>

            {/* Collapsible Admin Section */}
            {adminItems.length > 0 && (
              <div className="shrink-0 p-3 border-t border-sidebar-border bg-sidebar safe-pb">
                <button
                  type="button"
                  onClick={toggleAdminCollapsed}
                  className="flex items-center justify-between w-full px-3 py-2 text-xs font-semibold tracking-wider transition-colors cursor-pointer select-none rounded hover:bg-sidebar-hover min-h-[44px]"
                  style={{ color: "var(--section-admin-fg)" }}
                  aria-expanded={isAdminOpen}
                >
                  <span>Admin</span>
                  <ChevronDown
                    className={cn(
                      "w-4 h-4 transition-transform duration-200",
                      !isAdminOpen && "-rotate-90"
                    )}
                  />
                </button>
                {isAdminOpen && (
                  <div className="mt-1 space-y-1">
                    {adminItems.map((item) => (
                      <NavItemRow
                        key={item.id}
                        item={item}
                        sectionKey="admin"
                        inDrawer={true}
                        onNavigate={() => setMobileNavOpen(false)}
                      />
                    ))}
                  </div>
                )}
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}

export default MobileNavDrawer;

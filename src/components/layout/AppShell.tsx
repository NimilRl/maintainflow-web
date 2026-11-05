/**
 * @file AppShell.tsx
 * @description Persistent application frame wrapping all authenticated routes.
 * Composes the Sidebar, Topbar, and scrollable content area with subtle route transition.
 * Follows rules.md §1: Parent composes, children do the work.
 */
"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { motion, useReducedMotion } from "motion/react";
import { Sidebar } from "./Sidebar";
import { MobileNavDrawer } from "./MobileNavDrawer";
import { Topbar } from "./Topbar";
import { KeyboardShortcutsDialog } from "./KeyboardShortcutsDialog";
import { getSectionForPath } from "./navConfig";
import { RouteAccessGate } from "./RouteAccessGate";

export interface AppShellProps {
  children: React.ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  const shouldReduceMotion = useReducedMotion();
  const pathname = usePathname();
  const section = getSectionForPath(pathname);

  return (
    <div className="flex h-[100dvh] min-h-[100dvh] w-full overflow-hidden bg-background text-foreground">
      <MobileNavDrawer />
      <Sidebar />
      <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
        <Topbar />
        <motion.main
          key={pathname}
          data-section={section}
          initial={shouldReduceMotion ? false : { opacity: 0, y: 3 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.18, ease: "easeOut" }}
          className="flex-1 overflow-y-auto px-4 pt-4 pb-6 sm:px-6 sm:pt-6 sm:pb-8 lg:px-8 lg:pt-8 lg:pb-10 safe-pb bg-background"
        >
          <RouteAccessGate>{children}</RouteAccessGate>
        </motion.main>
      </div>
      <KeyboardShortcutsDialog />
    </div>
  );
}

export default AppShell;

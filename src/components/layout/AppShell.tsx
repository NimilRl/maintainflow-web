/**
 * @file AppShell.tsx
 * @description Persistent application frame wrapping all authenticated routes.
 * Composes the Sidebar, Topbar, and scrollable content area with subtle route transition.
 * Follows rules.md §1: Parent composes, children do the work.
 */
"use client";

import React, { useState } from "react";
import { usePathname } from "next/navigation";
import { motion, useReducedMotion } from "motion/react";
import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";
import { MobileNavDrawer } from "./MobileNavDrawer";
import { getSectionForPath } from "./navConfig";

export interface AppShellProps {
  children: React.ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  const shouldReduceMotion = useReducedMotion();
  const pathname = usePathname();
  const section = getSectionForPath(pathname);
  const [navOpen, setNavOpen] = useState(false);

  return (
    <div className="flex h-screen w-full overflow-hidden bg-background text-foreground">
      {/* Desktop sidebar from md up; below md it lives in the off-canvas drawer */}
      <Sidebar className="hidden md:flex" />
      <MobileNavDrawer open={navOpen} onOpenChange={setNavOpen} />
      <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
        <Topbar onOpenNav={() => setNavOpen(true)} />
        <motion.main
          key={pathname}
          data-section={section}
          initial={shouldReduceMotion ? false : { opacity: 0, y: 3 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.18, ease: "easeOut" }}
          className="flex-1 overflow-y-auto p-6 bg-background"
        >
          {children}
        </motion.main>
      </div>
    </div>
  );
}

export default AppShell;

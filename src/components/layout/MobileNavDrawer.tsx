/**
 * @file MobileNavDrawer.tsx
 * @description Off-canvas navigation below the md breakpoint. Reuses the Sidebar inside the
 * existing Sheet primitive (no new library). Closes when a link inside it is followed.
 * At md and above it is never opened (the Topbar menu button is md:hidden).
 */
"use client";

import React from "react";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { Sidebar } from "./Sidebar";

export interface MobileNavDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function MobileNavDrawer({ open, onOpenChange }: MobileNavDrawerProps) {
  // Close after navigation: any click that lands on a link inside the drawer.
  const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest("a[href]")) onOpenChange(false);
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="left" className="w-72 max-w-[85vw] gap-0 bg-sidebar p-0 md:hidden" onClick={handleClick}>
        <SheetTitle className="sr-only">Navigation</SheetTitle>
        <Sidebar inDrawer />
      </SheetContent>
    </Sheet>
  );
}

export default MobileNavDrawer;

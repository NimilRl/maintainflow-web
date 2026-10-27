/**
 * @file PageShell.tsx
 * @description Standardized full-width, left-aligned container for all application pages.
 * Ensures identical x-position across all views with global 1600px max-width on ultra-wide screens.
 */
"use client";

import React from "react";
import { cn } from "@/lib/utils";

export interface PageShellProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  className?: string;
}

export function PageShell({ children, className, ...props }: PageShellProps) {
  return (
    <div
      className={cn("w-full max-w-[1600px] flex flex-col gap-4 text-foreground", className)}
      {...props}
    >
      {children}
    </div>
  );
}

export default PageShell;

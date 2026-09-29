/**
 * @file MasterDetailLayout.tsx
 * @description Standard 2-pane master-detail layout per MAINTAINX_FLOW §5.
 * Used across Assets, Parts, Categories, Locations, Vendors, and Procedures.
 */
import React from "react";
import { cn } from "@/lib/utils";

export interface MasterDetailLayoutProps {
  master: React.ReactNode;
  detail: React.ReactNode;
  masterWidth?: string;
  className?: string;
}

export function MasterDetailLayout({
  master,
  detail,
  masterWidth = "w-96",
  className = "",
}: MasterDetailLayoutProps) {
  return (
    <div className={cn("flex h-full w-full overflow-hidden rounded-lg border border-border bg-card", className)}>
      {/* Master List Pane */}
      <div className={cn("flex flex-col border-r border-border shrink-0 overflow-y-auto", masterWidth)}>
        {master}
      </div>

      {/* Detail Pane */}
      <div className="flex-1 overflow-y-auto bg-background/50">
        {detail}
      </div>
    </div>
  );
}

export default MasterDetailLayout;

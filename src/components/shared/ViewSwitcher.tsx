/**
 * @file ViewSwitcher.tsx
 * @description View switcher segmented control for toggling between Table, Calendar, and Workload views.
 * Bound to uiStore per MAINTAINX_FLOW §5.
 */
"use client";

import React from "react";
import { Table, Calendar, LayoutGrid } from "lucide-react";
import { useUiStore, ViewMode } from "@/stores/uiStore";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface ViewSwitcherProps {
  className?: string;
}

export function ViewSwitcher({ className = "" }: ViewSwitcherProps) {
  const { activeViewMode, setViewMode } = useUiStore();

  const views: { mode: ViewMode; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { mode: "table", label: "Table", icon: Table },
    { mode: "calendar", label: "Calendar", icon: Calendar },
    { mode: "workload", label: "Workload", icon: LayoutGrid },
  ];

  return (
    <div className={cn("inline-flex items-center rounded-lg border border-border bg-muted/40 p-1", className)}>
      {views.map(({ mode, label, icon: Icon }) => (
        <Button
          key={mode}
          variant="ghost"
          size="sm"
          onClick={() => setViewMode(mode)}
          className={cn(
            "h-7 px-2.5 text-xs font-medium rounded-md transition-all gap-1.5",
            activeViewMode === mode
              ? "bg-card text-foreground shadow-xs"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          <Icon className="w-3.5 h-3.5" />
          <span>{label}</span>
        </Button>
      ))}
    </div>
  );
}

export default ViewSwitcher;

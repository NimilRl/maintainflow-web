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

export interface ViewSwitcherOption<T extends string = string> {
  mode: T;
  label: string;
  icon?: React.ComponentType<{ className?: string }>;
}

export interface ViewSwitcherProps<T extends string = ViewMode> {
  className?: string;
  views?: ViewSwitcherOption<T>[];
  activeView?: T;
  onViewChange?: (mode: T) => void;
}

export function ViewSwitcher<T extends string = ViewMode>({
  className = "",
  views,
  activeView,
  onViewChange,
}: ViewSwitcherProps<T>) {
  const { activeViewMode, setViewMode } = useUiStore();

  const defaultViews: ViewSwitcherOption<ViewMode>[] = [
    { mode: "table", label: "Table", icon: Table },
    { mode: "calendar", label: "Calendar", icon: Calendar },
    { mode: "workload", label: "Workload", icon: LayoutGrid },
  ];

  const resolvedViews = (views || defaultViews) as ViewSwitcherOption<T>[];
  const currentActive = (activeView !== undefined ? activeView : activeViewMode) as T;

  const handleClick = (mode: T) => {
    if (onViewChange) {
      onViewChange(mode);
    } else {
      setViewMode(mode as unknown as ViewMode);
    }
  };

  return (
    <div className={cn("inline-flex items-center rounded-lg border border-border bg-muted/40 p-1", className)}>
      {resolvedViews.map(({ mode, label, icon: Icon }) => (
        <Button
          key={mode}
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => handleClick(mode)}
          className={cn(
            "h-7 px-2.5 text-xs font-medium rounded-md transition-all gap-1.5 cursor-pointer",
            currentActive === mode
              ? "bg-card text-foreground shadow-xs"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          {Icon && <Icon className="w-3.5 h-3.5" />}
          <span>{label}</span>
        </Button>
      ))}
    </div>
  );
}

export default ViewSwitcher;

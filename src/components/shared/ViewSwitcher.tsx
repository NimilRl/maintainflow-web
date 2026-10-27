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
  /** Custom option list; defaults to Table / Calendar / Workload. */
  views?: ViewSwitcherOption<T>[];
  /** Controlled active mode (falls back to the uiStore mode). `value` is the same prop, older name. */
  activeView?: T;
  value?: T;
  /** Replaces the default store update. */
  onViewChange?: (mode: T) => void;
  /** Called after the uiStore mode was updated (only used with the default store behaviour). */
  onChange?: (mode: T) => void;
}

export function ViewSwitcher<T extends string = ViewMode>({
  className = "",
  views,
  activeView,
  value,
  onViewChange,
  onChange,
}: ViewSwitcherProps<T>) {
  const { activeViewMode, setViewMode } = useUiStore();

  const defaultViews: ViewSwitcherOption<ViewMode>[] = [
    { mode: "table", label: "Table", icon: Table },
    { mode: "calendar", label: "Calendar", icon: Calendar },
    { mode: "workload", label: "Workload", icon: LayoutGrid },
  ];

  const resolvedViews = (views || defaultViews) as ViewSwitcherOption<T>[];
  const currentActive = (activeView ?? value ?? activeViewMode) as T;

  const handleClick = (mode: T) => {
    if (onViewChange) {
      onViewChange(mode);
      return;
    }
    setViewMode(mode as unknown as ViewMode);
    onChange?.(mode);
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
              ? "bg-card text-foreground shadow-xs font-semibold"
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

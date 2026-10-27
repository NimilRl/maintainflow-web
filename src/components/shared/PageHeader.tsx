/**
 * @file PageHeader.tsx
 * @description Standardized page header component for all MaintainFlow screens.
 * Features 24px/600 title, 13px muted subtitle, and right-aligned primary action pill button.
 * Collapses primary action to an icon-only button under 640px.
 */
"use client";

import React from "react";
import { Plus, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface PrimaryActionConfig {
  label: string;
  onClick: () => void;
  icon?: LucideIcon;
  disabled?: boolean;
  testId?: string;
}

export interface PageHeaderProps {
  title: string;
  subtitle?: string;
  primaryAction?: PrimaryActionConfig;
  breadcrumbs?: React.ReactNode;
  actions?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
}

export function PageHeader({
  title,
  subtitle,
  primaryAction,
  breadcrumbs,
  actions,
  children,
  className,
}: PageHeaderProps) {
  const Icon = primaryAction?.icon ?? Plus;

  return (
    <header className={cn("flex flex-col gap-3", className)}>
      {breadcrumbs && <div className="mb-0.5">{breadcrumbs}</div>}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        {/* Left: Title and subtitle */}
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            {title}
          </h1>
          {subtitle && (
            <p className="text-[13px] text-muted-foreground mt-1">
              {subtitle}
            </p>
          )}
        </div>

        {/* Right: Secondary actions / View switcher + Primary action */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {actions}
          {children}

          {primaryAction && (
            <Button
              type="button"
              variant="default"
              size="sm"
              disabled={primaryAction.disabled}
              onClick={primaryAction.onClick}
              data-testid={primaryAction.testId}
              aria-label={primaryAction.label}
              className="h-9 px-3 sm:px-4 rounded-full font-medium gap-1.5 shadow-xs cursor-pointer transition-colors focus-visible:ring-2 focus-visible:ring-ring shrink-0"
            >
              <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">{primaryAction.label}</span>
            </Button>
          )}
        </div>
      </div>
    </header>
  );
}

export default PageHeader;

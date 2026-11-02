/**
 * @file UserSiteBadges.tsx
 * @description Renders compact accessible facility/role badges for a user's site access assignments.
 * Displays '<Site>: <Role>' per site per prompt requirements.
 * Adheres strictly to design tokens, dark mode, and zero color-only status indicators.
 */

"use client";

import React from "react";
import { Building2 } from "lucide-react";
import type { MinimalSiteAccessItem } from "../permissionsPeopleRules";

export interface UserSiteBadgesProps {
  siteAccess?: readonly MinimalSiteAccessItem[] | null;
  className?: string;
  maxDisplay?: number;
}

export function UserSiteBadges({
  siteAccess,
  className = "",
  maxDisplay = 4,
}: UserSiteBadgesProps) {
  if (!siteAccess || siteAccess.length === 0) {
    return (
      <span className="text-xs text-muted-foreground italic">
        No facility access
      </span>
    );
  }

  const visibleAccess = siteAccess.slice(0, maxDisplay);
  const remainingCount = siteAccess.length - maxDisplay;

  return (
    <div className={`flex flex-wrap items-center gap-1.5 ${className}`}>
      {visibleAccess.map((access, idx) => {
        const siteName = access.site?.name || `Site ${access.siteId.slice(0, 6)}`;
        const roleName = access.role?.name || "Assigned";
        const isSystem = access.role?.isSystemRole;

        return (
          <span
            key={access.siteId || idx}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-muted/80 text-foreground border border-border/80 max-w-[220px] truncate"
            title={`${siteName}: ${roleName}${isSystem ? " (System role)" : ""}`}
          >
            <Building2 className="w-3 h-3 text-muted-foreground shrink-0" aria-hidden="true" />
            <span className="font-semibold truncate">{siteName}:</span>
            <span className="text-muted-foreground truncate">{roleName}</span>
          </span>
        );
      })}

      {remainingCount > 0 && (
        <span
          className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-mono text-muted-foreground bg-muted border border-border/60"
          title={`${remainingCount} more facilities`}
        >
          +{remainingCount} more
        </span>
      )}
    </div>
  );
}

export default UserSiteBadges;

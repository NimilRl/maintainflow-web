/**
 * @file UserAvatar.tsx
 * @description Accessible user avatar circle displaying initials or image per design.md.
 * Provides fallback to 2-letter uppercase initials with Calm Precision token styling.
 */
"use client";

import React from "react";
import { cn } from "@/lib/utils";

export interface UserAvatarProps {
  firstName?: string | null;
  lastName?: string | null;
  email?: string | null;
  avatarUrl?: string | null;
  size?: "sm" | "md" | "lg";
  className?: string;
}

const SIZE_CLASSES = {
  sm: "w-6 h-6 text-[10px]",
  md: "w-8 h-8 text-xs",
  lg: "w-10 h-10 text-sm",
};

export function getInitials(
  firstName?: string | null,
  lastName?: string | null,
  email?: string | null
): string {
  const f = firstName?.trim() || "";
  const l = lastName?.trim() || "";

  if (f && l) {
    return `${f.charAt(0)}${l.charAt(0)}`.toUpperCase();
  }

  if (f) {
    return f.slice(0, 2).toUpperCase();
  }

  if (l) {
    return l.slice(0, 2).toUpperCase();
  }

  if (email) {
    const handle = email.split("@")[0].replace(/[^a-zA-Z0-9]/g, "");
    return handle.slice(0, 2).toUpperCase();
  }

  return "U";
}

export function UserAvatar({
  firstName,
  lastName,
  email,
  avatarUrl,
  size = "md",
  className = "",
}: UserAvatarProps) {
  const [imageError, setImageError] = React.useState(false);
  const initials = getInitials(firstName, lastName, email);

  if (avatarUrl && !imageError) {
    return (
      <div
        className={cn(
          "relative rounded-full overflow-hidden shrink-0 border border-border/80 bg-muted",
          SIZE_CLASSES[size],
          className
        )}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={avatarUrl}
          alt={`${firstName || ""} ${lastName || ""}`.trim() || "User avatar"}
          className="w-full h-full object-cover"
          onError={() => setImageError(true)}
        />
      </div>
    );
  }

  return (
    <div
      className={cn(
        "rounded-full flex items-center justify-center font-medium font-mono shrink-0 select-none",
        "bg-primary/10 text-primary border border-primary/20",
        SIZE_CLASSES[size],
        className
      )}
      aria-label={`${firstName || ""} ${lastName || ""}`.trim() || initials}
    >
      <span>{initials}</span>
    </div>
  );
}

export default UserAvatar;

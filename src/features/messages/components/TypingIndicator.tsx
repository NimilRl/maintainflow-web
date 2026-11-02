/**
 * @file TypingIndicator.tsx
 * @description Ephemeral typing indicator displaying who is actively typing.
 * Auto-expires in 5s. Smooth animated dots, design tokens only.
 */
"use client";

import React from "react";
import { TypingUserState } from "../types";
import { cn } from "@/lib/utils";

export interface TypingIndicatorProps {
  typingUsers: TypingUserState[];
  currentUserId?: string | null;
  className?: string;
}

export function TypingIndicator({
  typingUsers,
  currentUserId,
  className,
}: TypingIndicatorProps) {
  // Exclude current user from typing indicator
  const othersTyping = typingUsers.filter((u) => u.userId !== currentUserId);

  if (othersTyping.length === 0) {
    return null;
  }

  const getTypingLabel = () => {
    if (othersTyping.length === 1) {
      return `${othersTyping[0].userName} is typing`;
    }
    if (othersTyping.length === 2) {
      return `${othersTyping[0].userName} and ${othersTyping[1].userName} are typing`;
    }
    return "Several people are typing";
  };

  return (
    <div
      aria-live="polite"
      data-slot="typing-indicator"
      className={cn(
        "flex items-center gap-2 px-4 py-1 text-xs text-muted-foreground select-none animate-in fade-in duration-200",
        className
      )}
    >
      <div className="flex items-center gap-1">
        <span className="w-1.5 h-1.5 rounded-full bg-primary/70 animate-bounce [animation-delay:-0.3s]" />
        <span className="w-1.5 h-1.5 rounded-full bg-primary/70 animate-bounce [animation-delay:-0.15s]" />
        <span className="w-1.5 h-1.5 rounded-full bg-primary/70 animate-bounce" />
      </div>
      <span className="truncate italic font-normal text-[11px]">{getTypingLabel()}...</span>
    </div>
  );
}

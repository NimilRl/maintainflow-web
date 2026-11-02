/**
 * @file SystemMessageBubble.tsx
 * @description Centered bubble for automated system event messages (sender: null).
 */
"use client";

import React from "react";
import { format, parseISO } from "date-fns";
import { Message } from "../types";

export interface SystemMessageBubbleProps {
  message: Message;
}

export function SystemMessageBubble({ message }: SystemMessageBubbleProps) {
  let timeStr = "";
  try {
    const d = parseISO(message.createdAt);
    if (!isNaN(d.getTime())) {
      timeStr = format(d, "h:mm a");
    }
  } catch {
    timeStr = "";
  }

  return (
    <div
      data-slot="message-bubble"
      className="flex flex-col items-center justify-center my-2.5 px-4 text-center"
    >
      <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-muted/40 border border-dashed border-border text-muted-foreground text-[11px] leading-relaxed max-w-md">
        <span>{message.body}</span>
        {timeStr && <span className="text-[9px] opacity-70 shrink-0">• {timeStr}</span>}
      </div>
    </div>
  );
}

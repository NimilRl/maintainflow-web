/**
 * @file MessagesGate.tsx
 * @description Renders its children only when the Messages flag is on; otherwise the "coming soon" state.
 * The children (and so all Messages queries) are never mounted while the flag is off.
 */
"use client";

import React from "react";
import { isMessagesEnabled } from "../flag";
import { MessagesComingSoon } from "./MessagesComingSoon";

export function MessagesGate({ children }: { children: React.ReactNode }) {
  return isMessagesEnabled() ? <>{children}</> : <MessagesComingSoon />;
}

export default MessagesGate;

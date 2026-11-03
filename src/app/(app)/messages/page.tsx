/**
 * @file page.tsx
 * @description Main Messages inbox route (/messages). Behind NEXT_PUBLIC_MESSAGES_ENABLED (default off).
 */
"use client";

import React from "react";
import { MessagesShell } from "@/features/messages";
import { MessagesGate } from "@/features/messages/components/MessagesGate";
import { MessagesAccessGate } from "@/features/messages/components/MessagesAccessGate";

export default function MessagesPage() {
  return (
    <MessagesGate>
      <MessagesAccessGate>
        <MessagesShell />
      </MessagesAccessGate>
    </MessagesGate>
  );
}

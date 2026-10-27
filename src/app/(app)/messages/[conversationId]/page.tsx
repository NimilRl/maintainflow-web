/**
 * @file page.tsx
 * @description Single conversation thread route (/messages/[conversationId]). Behind NEXT_PUBLIC_MESSAGES_ENABLED.
 */
"use client";

import React, { use } from "react";
import { MessagesShell } from "@/features/messages";
import { MessagesGate } from "@/features/messages/components/MessagesGate";

export interface ConversationPageProps {
  params: Promise<{
    conversationId: string;
  }>;
}

export default function ConversationPage({ params }: ConversationPageProps) {
  const resolvedParams = use(params);
  return (
    <MessagesGate>
      <MessagesShell initialConversationId={resolvedParams.conversationId} />
    </MessagesGate>
  );
}

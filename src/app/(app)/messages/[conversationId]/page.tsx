/**
 * @file page.tsx
 * @description Single conversation thread route (/messages/[conversationId]). Behind NEXT_PUBLIC_MESSAGES_ENABLED.
 */
"use client";

import React, { use } from "react";
import { MessagesShell } from "@/features/messages";
import { MessagesGate } from "@/features/messages/components/MessagesGate";
import { MessagesAccessGate } from "@/features/messages/components/MessagesAccessGate";

export interface ConversationPageProps {
  params: Promise<{
    conversationId: string;
  }>;
}

export default function ConversationPage({ params }: ConversationPageProps) {
  const resolvedParams = use(params);
  return (
    <MessagesGate>
      <MessagesAccessGate>
        <MessagesShell initialConversationId={resolvedParams.conversationId} />
      </MessagesAccessGate>
    </MessagesGate>
  );
}

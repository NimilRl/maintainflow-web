/**
 * @file page.tsx
 * @description Single conversation thread route (/messages/[conversationId]).
 */
"use client";

import React, { use } from "react";
import { MessagesShell } from "@/features/messages";

export interface ConversationPageProps {
  params: Promise<{
    conversationId: string;
  }>;
}

export default function ConversationPage({ params }: ConversationPageProps) {
  const resolvedParams = use(params);
  return <MessagesShell initialConversationId={resolvedParams.conversationId} />;
}

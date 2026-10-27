/**
 * @file MessagesComingSoon.tsx
 * @description Calm placeholder shown on the Messages routes while NEXT_PUBLIC_MESSAGES_ENABLED is off.
 * It renders no data hooks, so nothing calls /conversations or /messages.
 */
import React from "react";
import { MessageSquare } from "lucide-react";
import { PageShell } from "@/components/shared";
import { EmptyState } from "@/components/states/EmptyState";

export function MessagesComingSoon() {
  return (
    <PageShell>
      <EmptyState
        icon={MessageSquare}
        title="Messages is coming soon"
        description="Chat with your team and discuss work orders in one place. We will turn it on as soon as it is ready."
      />
    </PageShell>
  );
}

export default MessagesComingSoon;

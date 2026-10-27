/**
 * @file MessagesShell.tsx
 * @description Responsive two-pane Messages inbox layout adhering strictly to F2 requirements:
 * - >=1024px: Two-pane layout with 340px list and flexible active thread.
 * - 768px-1023px: Compact two-pane layout with 280px list.
 * - <768px: Route-based stack navigation (list on /messages, thread on /messages/[id] with back button).
 */
"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { PageShell } from "@/components/shared/PageShell";
import { ConversationList } from "./ConversationList";
import { ThreadView } from "./ThreadView";
import { cn } from "@/lib/utils";

export interface MessagesShellProps {
  initialConversationId?: string | null;
}

export function MessagesShell({ initialConversationId = null }: MessagesShellProps) {
  const router = useRouter();
  const activeId = initialConversationId;

  const handleSelectConversation = (id: string) => {
    router.push(`/messages/${id}`);
  };

  const handleBackToList = () => {
    router.push("/messages");
  };

  return (
    <PageShell className="h-[calc(100dvh-6.5rem)] sm:h-[calc(100dvh-7.5rem)] lg:h-[calc(100dvh-8rem)] min-h-[500px]">
      <div className="w-full h-full flex rounded-xl border border-border bg-card overflow-hidden shadow-xs">
        {/* Conversation List Pane */}
        <aside
          data-slot="messages-pane-list"
          className={cn(
            "h-full flex-col border-r border-border bg-card/60 transition-all",
            // Under 768px: Full width if no thread selected, hidden if thread active
            activeId ? "hidden md:flex" : "flex w-full",
            // Tablet: Compact 280px
            "md:w-[280px] md:shrink-0",
            // Desktop >=1024px: 340px
            "lg:w-[340px]"
          )}
        >
          <ConversationList
            activeConversationId={activeId}
            onSelectConversation={handleSelectConversation}
          />
        </aside>

        {/* Thread View Pane */}
        <main
          data-slot="messages-pane-thread"
          className={cn(
            "h-full flex-1 flex flex-col bg-background transition-all",
            // Under 768px: Full width if thread active, hidden if list active
            activeId ? "flex w-full" : "hidden md:flex"
          )}
        >
          <ThreadView
            conversationId={activeId}
            onBack={handleBackToList}
            showBackButton={Boolean(activeId)}
          />
        </main>
      </div>
    </PageShell>
  );
}

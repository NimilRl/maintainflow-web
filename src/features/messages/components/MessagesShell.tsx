/**
 * @file MessagesShell.tsx
 * @description Responsive two-pane Messages inbox layout adhering strictly to F2 & F7 requirements:
 * - >=1024px: Two-pane layout with 340px list and flexible active thread.
 * - 768px-1023px: Compact two-pane layout with 280px list.
 * - <768px: Route-based stack navigation (list on /messages, thread on /messages/[id] with back button).
 * - F7: New message dialog (direct & group), empty-state triggers, and People page direct message routing.
 */
"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { PageShell } from "@/components/shared/PageShell";
import { ConversationList } from "./ConversationList";
import { ThreadView } from "./ThreadView";
import { ConnectionStatusBanner } from "./ConnectionStatusBanner";
import { NewMessageDialog } from "./NewMessageDialog";
import { useMessagesRealtime } from "../hooks/useMessagesRealtime";
import { toast } from "sonner";
import { messagesClient } from "../client";
import { messagesKeys } from "../keys";
import { cn } from "@/lib/utils";

export interface MessagesShellProps {
  initialConversationId?: string | null;
}

export function MessagesShell({ initialConversationId = null }: MessagesShellProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const activeId = initialConversationId;

  const [dialogOpen, setDialogOpen] = useState(false);
  const [dialogInitialMode, setDialogInitialMode] = useState<"direct" | "group">("direct");
  const isNavigatingRecipientRef = useRef(false);

  // Realtime Socket.IO integration
  const realtime = useMessagesRealtime({ activeConversationId: activeId });

  // Handle direct recipient from searchParams (e.g. from People page action)
  const recipientUserId = searchParams.get("recipientUserId");

  useEffect(() => {
    if (!recipientUserId || isNavigatingRecipientRef.current) return;
    isNavigatingRecipientRef.current = true;

    (async () => {
      try {
        const res = await messagesClient.createConversation({
          type: "direct",
          recipientId: recipientUserId,
        });
        if (res?.data?.id) {
          queryClient.invalidateQueries({ queryKey: messagesKeys.conversations() });
          router.replace(`/messages/${res.data.id}`);
        }
      } catch (err: unknown) {
        console.error("Failed to navigate to direct conversation:", err);
        const errMsg = err instanceof Error ? err.message : "Failed to start conversation";
        toast.error(errMsg);
      } finally {
        isNavigatingRecipientRef.current = false;
      }
    })();
  }, [recipientUserId, queryClient, router]);

  const handleSelectConversation = (id: string) => {
    router.push(`/messages/${id}`);
  };

  const handleBackToList = () => {
    router.push("/messages");
  };

  const handleOpenNewMessage = (initialMode: "direct" | "group" = "direct") => {
    setDialogInitialMode(initialMode);
    setDialogOpen(true);
  };

  return (
    <PageShell className="h-[calc(100dvh-6.5rem)] sm:h-[calc(100dvh-7.5rem)] lg:h-[calc(100dvh-8rem)] min-h-[500px]">
      <div className="w-full h-full flex flex-col rounded-xl border border-border bg-card overflow-hidden shadow-xs">
        {/* Subtle Reconnecting / Offline Banner */}
        <ConnectionStatusBanner status={realtime.status} />

        <div className="w-full flex-1 flex overflow-hidden">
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
              onNewMessage={handleOpenNewMessage}
              presenceMap={realtime.presenceMap}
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
              typingUsers={realtime.typingUsers}
              presenceMap={realtime.presenceMap}
              isForbidden={realtime.isForbidden}
            />
          </main>
        </div>
      </div>

      {/* New Message / Create Group Modal */}
      <NewMessageDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        initialMode={dialogInitialMode}
        onSelectConversation={handleSelectConversation}
      />
    </PageShell>
  );
}


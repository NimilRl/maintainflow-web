/**
 * @file broadcast.ts
 * @description Cross-tab synchronization via BroadcastChannel for MaintainFlow Messages (Milestone F-B).
 * Syncs mark-read events and unread badge refetches across multiple browser tabs.
 */

export interface MarkReadBroadcastPayload {
  type: "MARK_READ";
  conversationId: string;
  messageId: string;
  userId?: string | null;
  tenantId?: string | null;
  timestamp: string;
}

export interface UnreadSyncBroadcastPayload {
  type: "UNREAD_SYNC";
  conversationId?: string;
  userId?: string | null;
  tenantId?: string | null;
  timestamp: string;
}

export type MessagesBroadcastMessage =
  | MarkReadBroadcastPayload
  | UnreadSyncBroadcastPayload;

export const MESSAGES_BROADCAST_CHANNEL_NAME = "maintainflow:messages";

let channelInstance: BroadcastChannel | null = null;

function getBroadcastChannel(): BroadcastChannel | null {
  if (typeof window === "undefined" || typeof BroadcastChannel === "undefined") {
    return null;
  }
  if (!channelInstance) {
    try {
      channelInstance = new BroadcastChannel(MESSAGES_BROADCAST_CHANNEL_NAME);
    } catch {
      return null;
    }
  }
  return channelInstance;
}

/**
 * Broadcast an event to other browser tabs.
 */
export function postMessagesBroadcast(message: MessagesBroadcastMessage): void {
  const channel = getBroadcastChannel();
  if (!channel) return;
  try {
    channel.postMessage(message);
  } catch (err) {
    console.warn("[MessagesBroadcast] Failed to post message:", err);
  }
}

/**
 * Subscribe to cross-tab broadcast events.
 * Returns an unsubscribe cleanup function.
 */
export function subscribeMessagesBroadcast(
  listener: (message: MessagesBroadcastMessage) => void
): () => void {
  const channel = getBroadcastChannel();
  if (!channel) return () => {};

  const handleMessage = (event: MessageEvent<MessagesBroadcastMessage>) => {
    if (!event.data || typeof event.data !== "object") return;
    listener(event.data);
  };

  channel.addEventListener("message", handleMessage);

  return () => {
    channel.removeEventListener("message", handleMessage);
  };
}

/**
 * Testing helper to reset or close the channel instance.
 */
export function _resetBroadcastChannel(): void {
  if (channelInstance) {
    try {
      channelInstance.close();
    } catch {}
    channelInstance = null;
  }
}


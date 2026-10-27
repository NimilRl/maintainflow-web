/**
 * @file index.ts
 * @description Public barrel exports for MaintainFlow Messages feature (Milestones F1, F2, F3).
 */

export * from "./types";
export * from "./keys";
export * from "./client";
export * from "./mockAdapter";

// Hooks
export * from "./hooks/useMessagesQueries";
export * from "./hooks/useSendMessage";

// Components
export * from "./components/MessagesShell";
export * from "./components/ConversationList";
export * from "./components/ConversationItem";
export * from "./components/ConversationItemSkeleton";
export * from "./components/ThreadView";
export * from "./components/ThreadHeader";
export * from "./components/MessageList";
export * from "./components/MessageBubble";
export * from "./components/MessageComposer";
export * from "./components/SystemMessageBubble";
export * from "./components/DateDivider";

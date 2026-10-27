/**
 * @file useMessagesQueries.ts
 * @description TanStack Query hooks for MaintainFlow Messages (Milestones F2 & F3).
 * Supports conversation lists, single conversation details, unread counts, and paginated message history.
 */

import { useQuery, useInfiniteQuery } from "@tanstack/react-query";
import { messagesKeys } from "../keys";
import { messagesClient } from "../client";
import {
  ConversationSummary,
  ConversationDetail,
  Message,
  ApiPaginatedEnvelope,
  ApiResponseEnvelope,
  UnreadCountsResponse,
} from "../types";

/**
 * Hook to retrieve overall unread message badge count.
 */
export function useMessagesUnreadCount() {
  const query = useQuery<ApiResponseEnvelope<UnreadCountsResponse>, Error, number>({
    queryKey: messagesKeys.unreadCount(),
    queryFn: () => messagesClient.getUnreadCount(),
    select: (res) => res.data?.totalUnread ?? 0,
    staleTime: 15_000,
    refetchInterval: 30_000,
  });

  return {
    unreadCount: query.data ?? 0,
    isLoading: query.isLoading,
    error: query.error,
    refetch: query.refetch,
  };
}

/**
 * Hook to retrieve conversations list with optional type and site filtering.
 */
export function useConversations(params?: {
  type?: string;
  siteId?: string;
  limit?: number;
  cursor?: string;
}) {
  return useQuery<ApiPaginatedEnvelope<ConversationSummary>, Error>({
    queryKey: messagesKeys.conversationList(params),
    queryFn: () => messagesClient.getConversations(params),
    staleTime: 10_000,
  });
}

/**
 * Hook to retrieve single conversation detail with enriched participant roster.
 */
export function useConversation(conversationId: string | null | undefined) {
  return useQuery<ApiResponseEnvelope<ConversationDetail>, Error>({
    queryKey: conversationId ? messagesKeys.conversation(conversationId) : ["messages", "noop"],
    queryFn: () => messagesClient.getConversation(conversationId!),
    enabled: Boolean(conversationId),
    staleTime: 30_000,
  });
}

/**
 * Hook to retrieve message history with cursor-based pagination (scrolling up = direction: before).
 */
export function useInfiniteMessageHistory(
  conversationId: string | null | undefined,
  limit: number = 30
) {
  return useInfiniteQuery<ApiPaginatedEnvelope<Message>, Error>({
    queryKey: conversationId ? messagesKeys.messages(conversationId) : ["messages", "noop"],
    queryFn: ({ pageParam }) =>
      messagesClient.getMessages(conversationId!, {
        limit,
        direction: "before",
        cursor: pageParam as string | undefined,
      }),
    initialPageParam: undefined,
    getNextPageParam: (lastPage) =>
      lastPage.meta?.hasNextPage ? lastPage.meta.nextCursor ?? undefined : undefined,
    enabled: Boolean(conversationId),
    staleTime: 10_000,
  });
}

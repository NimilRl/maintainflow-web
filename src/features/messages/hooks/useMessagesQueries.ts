/**
 * @file useMessagesQueries.ts
 * @description TanStack Query hooks for MaintainFlow Messages (Milestones F2 & F3).
 * Supports conversation lists, single conversation details, unread counts, and paginated message history.
 */

import { useEffect } from "react";
import { useQuery, useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import { useAuthStore } from "@/stores/authStore";
import { messagesKeys } from "../keys";
import { messagesClient } from "../client";
import { messagesRealtime } from "../realtime";
import { subscribeMessagesBroadcast } from "../broadcast";
import { applyUnreadUpdatedToCache } from "./useMessagesRealtime";
import {
  ConversationSummary,
  ConversationDetail,
  Message,
  ApiPaginatedEnvelope,
  ApiResponseEnvelope,
  UnreadCountsResponse,
  DirectoryUser,
} from "../types";

/**
 * Returns dynamic safety polling interval: 60s while connected, 15s while disconnected.
 * Returns false when tab is in background (visibilityState === "hidden") to guarantee zero background polling.
 */
export function getMessagesPollingInterval(): number | false {
  if (typeof document !== "undefined" && document.visibilityState === "hidden") {
    return false;
  }
  return messagesRealtime.getStatus() === "connected" ? 60_000 : 15_000;
}

/**
 * Hook to retrieve overall unread message badge count.
 * Catches 403 silently to hide the badge when user lacks messages permission on the active site/role.
 */
export function useMessagesUnreadCount() {
  const queryClient = useQueryClient();
  const { isAuthenticated, accessToken } = useAuthStore();

  useEffect(() => {
    if (!isAuthenticated || !accessToken) return;
    messagesRealtime.connect();

    const unsubUnread = messagesRealtime.onUnreadUpdated((payload) => {
      applyUnreadUpdatedToCache(queryClient, payload);
    });

    const unsubBroadcast = subscribeMessagesBroadcast((event) => {
      if (event.type === "MARK_READ" || event.type === "UNREAD_SYNC") {
        queryClient.invalidateQueries({ queryKey: messagesKeys.unreadCount() });
      }
    });

    return () => {
      unsubUnread();
      unsubBroadcast();
    };
  }, [isAuthenticated, accessToken, queryClient]);

  const query = useQuery<ApiResponseEnvelope<UnreadCountsResponse>, Error, number>({
    queryKey: messagesKeys.unreadCount(),
    queryFn: async () => {
      try {
        return await messagesClient.getUnreadCount();
      } catch (err: unknown) {
        if ((err as { status?: number })?.status === 403) {
          // Handle 403 silently: user does not have messaging permission on this site/role
          return {
            data: { total: 0, conversations: [] },
            request_id: "forbidden_silent",
          };
        }
        throw err;
      }
    },
    select: (res) => res.data?.total ?? 0,
    staleTime: 10_000,
    refetchInterval: () => getMessagesPollingInterval(),
    refetchIntervalInBackground: false,
    retry: (failureCount, error: unknown) => {
      if ((error as { status?: number })?.status === 403) return false;
      return failureCount < 3;
    },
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
    refetchInterval: () => getMessagesPollingInterval(),
    refetchIntervalInBackground: false,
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

/**
 * Hook to retrieve directory users with cursor pagination and debounced search.
 */
export function useInfiniteDirectory(params: {
  search?: string;
  siteId?: string;
  limit?: number;
  enabled?: boolean;
} = {}) {
  return useInfiniteQuery<ApiPaginatedEnvelope<DirectoryUser>, Error>({
    queryKey: messagesKeys.directory({
      search: params.search,
      siteId: params.siteId,
      limit: params.limit,
    }),
    queryFn: ({ pageParam }) =>
      messagesClient.getDirectory({
        search: params.search,
        siteId: params.siteId,
        limit: params.limit ?? 20,
        cursor: pageParam as string | undefined,
      }),
    initialPageParam: undefined,
    getNextPageParam: (lastPage) =>
      lastPage.meta?.hasNextPage ? lastPage.meta.nextCursor ?? undefined : undefined,
    enabled: params.enabled !== false,
    staleTime: 30_000,
  });
}


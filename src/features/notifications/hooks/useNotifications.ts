"use client";

import { useQueryClient } from "@tanstack/react-query";
import {
  useNotificationsControllerMarkRead,
  getNotificationsControllerGetNotificationsQueryKey,
  notificationsControllerGetNotifications,
} from "@/lib/api/generated/notifications/notifications";
import { useQuery } from "@tanstack/react-query";
import { handleApiError } from "@/lib/api/handleApiError";
import { normaliseList } from "@/lib/api/unwrap";
import { formatBadgeCount, readMetaTotal, type HonestCount } from "@/lib/api/counts";
import { deriveUnreadCount } from "../notificationRules";

export interface Notification {
  id: string;
  type: string;
  title: string;
  body?: string;
  isRead: boolean;
  createdAt: string;
  entityType?: string;
  entityId?: string;
}

export function useNotifications(params?: { page?: number; pageSize?: number }) {
  const queryClient = useQueryClient();
  const pageSize = params?.pageSize ?? 20;
  const listParams = { page: params?.page ?? 1, pageSize };
  const listKey = getNotificationsControllerGetNotificationsQueryKey(listParams);
  // Prefix key: invalidates the list AND the unread-count query below.
  const rootKey = getNotificationsControllerGetNotificationsQueryKey();

  const query = useQuery({
    queryKey: listKey,
    queryFn: () => notificationsControllerGetNotifications(listParams),
  });

  // Exact unread count from the server: one row requested, the number comes from meta.total.
  const unreadParams = { unreadOnly: true, pageSize: 1 };
  const unreadQuery = useQuery({
    queryKey: getNotificationsControllerGetNotificationsQueryKey(unreadParams),
    queryFn: () => notificationsControllerGetNotifications(unreadParams),
  });

  const notifList = normaliseList<Notification>(query.data, {
    page: listParams.page,
    pageSize,
  });

  const unread: HonestCount = deriveUnreadCount(
    unreadQuery.data,
    notifList.items,
    pageSize,
    readMetaTotal(query.data)
  );

  const invalidate = () => queryClient.invalidateQueries({ queryKey: rootKey });

  const markReadMutation = useNotificationsControllerMarkRead({
    mutation: {
      onSuccess: async () => {
        await invalidate();
      },
      onError: (err: unknown) => handleApiError(err),
    },
  });

  return {
    notifications: notifList.items,
    unreadCount: unread.value,
    /** True when unreadCount is a lower bound (server count unavailable and the list page is capped). */
    unreadIsLowerBound: unread.kind === "atLeast",
    /** Badge text: exact up to 99, otherwise "99+" / "20+" for lower bounds. */
    unreadBadge: formatBadgeCount(unread),
    total: notifList.total,
    page: notifList.page,
    pageSize: notifList.pageSize,
    hasNextPage: notifList.hasNextPage,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,

    markRead: (id: string) => markReadMutation.mutate({ id }),
    isMarkingRead: markReadMutation.isPending,
  };
}

export default useNotifications;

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
  const listKey = getNotificationsControllerGetNotificationsQueryKey();

  const query = useQuery({
    queryKey: listKey,
    queryFn: () => notificationsControllerGetNotifications(),
  });

  const notifList = normaliseList<Notification>(query.data, {
    page: params?.page,
    pageSize: params?.pageSize,
  });

  const unreadCount = notifList.items.filter((n) => !n.isRead).length;

  const invalidate = () => queryClient.invalidateQueries({ queryKey: listKey });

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
    unreadCount,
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

/**
 * @file useSendMessage.ts
 * @description Optimistic message send mutation hook adhering strictly to F4 requirements:
 * - Generates clientMessageId (UUID)
 * - Inserts optimistic item (status: "sending") sorted after confirmed messages
 * - Posts to real backend API with clientMessageId
 * - Replaces optimistic item by clientMessageId on 201 or 200 without duplicate bubble
 * - Handles failure with "failed" state and allows retry reusing SAME clientMessageId
 * - Handles 429 (retry-after), 403 (no access), VALIDATION_ERROR, and offline
 */
"use client";

import { useEffect } from "react";
import { useMutation, useQueryClient, type InfiniteData } from "@tanstack/react-query";
import {
  messagesKeys,
  getPersistedFailedMessages,
  savePersistedFailedMessage,
  removePersistedFailedMessage,
} from "../keys";
import { messagesClient } from "../client";
import { Message, MessageAttachment, SendMessagePayload, ApiPaginatedEnvelope, ConversationSummary } from "../types";
import { useAuthStore } from "@/stores/authStore";

export interface SendMessageOptions {
  conversationId: string;
  body: string;
  clientMessageId?: string;
  parentMessageId?: string | null;
  /** Confirmed upload keys (sent to the server). Kept on the optimistic/failed message so retry resends them. */
  attachmentKeys?: string[];
  /** Local display info for the optimistic bubble (blob: previews). */
  attachments?: MessageAttachment[];
  parentMessage?: {
    id: string;
    body: string;
    sender?: { id: string; firstName: string; lastName: string } | null;
  } | null;
}

export function useSendMessage(conversationId: string) {
  const queryClient = useQueryClient();
  const { user } = useAuthStore();

  // Restore any persisted failed sends from localStorage on reload
  useEffect(() => {
    if (!user?.tenantId || !user?.id || !conversationId) return;
    const failedMessages = getPersistedFailedMessages<Message>(user.tenantId, user.id, conversationId);
    if (failedMessages.length === 0) return;

    const queryKey = messagesKeys.messages(conversationId);
    queryClient.setQueryData<InfiniteData<ApiPaginatedEnvelope<Message>>>(queryKey, (old) => {
      if (!old?.pages || old.pages.length === 0) return old;
      const existingIds = new Set(
        old.pages.flatMap((p) => p.data.map((m) => m.clientMessageId || m.id))
      );
      const toAdd = failedMessages.filter((m) => !existingIds.has(m.clientMessageId || m.id));
      if (toAdd.length === 0) return old;

      const firstPage = old.pages[0];
      return {
        ...old,
        pages: [{ ...firstPage, data: [...toAdd, ...firstPage.data] }, ...old.pages.slice(1)],
      };
    });
  }, [conversationId, queryClient, user?.id, user?.tenantId]);

  const mutation = useMutation<
    Message,
    Error,
    SendMessageOptions,
    { previousData?: unknown; optimisticMessageId: string }
  >({
    mutationFn: async (vars) => {
      // Offline safeguard
      if (typeof window !== "undefined" && !navigator.onLine) {
        throw new Error("You are offline. Message queued as failed.");
      }

      const payload: SendMessagePayload = {
        clientMessageId: vars.clientMessageId || crypto.randomUUID(),
        body: vars.body,
        parentMessageId: vars.parentMessageId || null,
        ...(vars.attachmentKeys && vars.attachmentKeys.length > 0 ? { attachmentKeys: vars.attachmentKeys } : {}),
      };

      const res = await messagesClient.sendMessage(vars.conversationId, payload);
      return res.data;
    },

    onMutate: async (vars) => {
      const queryKey = messagesKeys.messages(vars.conversationId);
      await queryClient.cancelQueries({ queryKey });

      const previousData = queryClient.getQueryData(queryKey);
      const clientMessageId = vars.clientMessageId || crypto.randomUUID();
      vars.clientMessageId = clientMessageId;

      const currentUserSender = user
        ? {
            id: user.id,
            firstName: user.firstName || "You",
            lastName: user.lastName || "",
            avatarUrl: user.avatarUrl || null,
          }
        : { id: "me", firstName: "You", lastName: "", avatarUrl: null };

      const optimisticMsg: Message = {
        id: clientMessageId,
        conversationId: vars.conversationId,
        clientMessageId,
        parentMessageId: vars.parentMessageId || null,
        parentMessage: vars.parentMessage || null,
        type: "text",
        body: vars.body,
        sender: currentUserSender,
        attachments: vars.attachments ?? [],
        attachmentKeys: vars.attachmentKeys,
        mentions: [],
        reactions: [],
        isEdited: false,
        editedAt: null,
        isDeleted: false,
        deletedAt: null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        status: "sending",
      };

      // Optimistically insert into TanStack Query infinite query cache
      queryClient.setQueryData<InfiniteData<ApiPaginatedEnvelope<Message>>>(queryKey, (old) => {
        if (!old || !old.pages || old.pages.length === 0) {
          return {
            pages: [
              {
                data: [optimisticMsg],
                meta: { limit: 50, hasNextPage: false, hasPreviousPage: false, nextCursor: null, previousCursor: null },
                request_id: "optimistic",
              },
            ],
            pageParams: [undefined],
          };
        }

        const newPages = old.pages.map((page: ApiPaginatedEnvelope<Message>, pageIndex: number) => {
          // If message with this clientMessageId already exists (e.g. retry), update in-place
          const existingIndex = page.data.findIndex((m) => m.clientMessageId === clientMessageId);
          if (existingIndex >= 0) {
            const nextData = [...page.data];
            nextData[existingIndex] = { ...optimisticMsg, status: "sending", errorMessage: undefined };
            return { ...page, data: nextData };
          }

          // Otherwise, append to the first page (or page with newest messages)
          if (pageIndex === 0) {
            return {
              ...page,
              data: [optimisticMsg, ...page.data],
            };
          }
          return page;
        });

        return { ...old, pages: newPages };
      });

      return { previousData, optimisticMessageId: clientMessageId };
    },

    onSuccess: (confirmedMsg, vars) => {
      const queryKey = messagesKeys.messages(vars.conversationId);

      // Remove from persisted failed storage if it was previously failed
      if (user?.tenantId && user?.id && vars.clientMessageId) {
        removePersistedFailedMessage(user.tenantId, user.id, vars.conversationId, vars.clientMessageId);
      }

      // Replace optimistic message by clientMessageId with confirmed message from server
      queryClient.setQueryData<InfiniteData<ApiPaginatedEnvelope<Message>>>(queryKey, (old) => {
        if (!old?.pages) return old;

        const newPages = old.pages.map((page: ApiPaginatedEnvelope<Message>) => {
          const nextData = page.data.map((m) => {
            if (m.clientMessageId === vars.clientMessageId || m.id === vars.clientMessageId) {
              return {
                ...confirmedMsg,
                status: "sent" as const,
                parentMessage: vars.parentMessage || confirmedMsg.parentMessage || null,
              };
            }
            return m;
          });
          return { ...page, data: nextData };
        });

        return { ...old, pages: newPages };
      });

      // Update conversations query lastMessage
      queryClient.setQueriesData<ApiPaginatedEnvelope<ConversationSummary>>({ queryKey: messagesKeys.conversations() }, (oldConvData) => {
        if (!oldConvData) return oldConvData;
        const updateList = (list: ConversationSummary[]): ConversationSummary[] =>
          list.map((c) =>
            c.id === vars.conversationId
              ? {
                  ...c,
                  lastMessage: {
                    id: confirmedMsg.id,
                    body: confirmedMsg.body,
                    type: confirmedMsg.type,
                    senderId: confirmedMsg.sender?.id ?? null,
                    senderName: confirmedMsg.sender ? `${confirmedMsg.sender.firstName} ${confirmedMsg.sender.lastName}`.trim() : null,
                    createdAt: confirmedMsg.createdAt,
                  },
                  updatedAt: confirmedMsg.createdAt,
                }
              : c
          );

        if (Array.isArray(oldConvData.data)) {
          return { ...oldConvData, data: updateList(oldConvData.data) };
        }
        return oldConvData;
      });
    },

    onError: (error, vars) => {
      const queryKey = messagesKeys.messages(vars.conversationId);
      const err = error as Error & { status?: number; retryAfter?: number };
      const retryAfter = err.retryAfter;
      const errorMsg =
        err.status === 429 && retryAfter
          ? `Rate limited. Retry after ${retryAfter}s`
          : error.message || "Failed to send";

      // Update message in cache to "failed" status with message
      queryClient.setQueryData<InfiniteData<ApiPaginatedEnvelope<Message>>>(queryKey, (old) => {
        if (!old?.pages) return old;

        const newPages = old.pages.map((page: ApiPaginatedEnvelope<Message>) => {
          const nextData = page.data.map((m) => {
            if (m.clientMessageId === vars.clientMessageId || m.id === vars.clientMessageId) {
              return {
                ...m,
                status: "failed" as const,
                errorMessage: errorMsg,
              };
            }
            return m;
          });
          return { ...page, data: nextData };
        });

        return { ...old, pages: newPages };
      });

      // Persist failed send in localStorage scoped to tenantId + userId + conversationId
      if (user?.tenantId && user?.id && vars.clientMessageId) {
        const failedMsg: Message = {
          id: vars.clientMessageId,
          conversationId: vars.conversationId,
          clientMessageId: vars.clientMessageId,
          parentMessageId: vars.parentMessageId || null,
          parentMessage: vars.parentMessage || null,
          type: "text",
          body: vars.body,
          sender: user
            ? {
                id: user.id,
                firstName: user.firstName || "You",
                lastName: user.lastName || "",
                avatarUrl: user.avatarUrl || null,
              }
            : { id: "me", firstName: "You", lastName: "", avatarUrl: null },
          // blob: previews die on reload; keep only the identity of each file
          attachments: (vars.attachments ?? []).map((a) => ({ ...a, downloadUrl: a.downloadUrl.startsWith("blob:") ? "" : a.downloadUrl, thumbnailUrl: null })),
          attachmentKeys: vars.attachmentKeys,
          mentions: [],
          reactions: [],
          isEdited: false,
          editedAt: null,
          isDeleted: false,
          deletedAt: null,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          status: "failed",
          errorMessage: errorMsg,
        };
        savePersistedFailedMessage(user.tenantId, user.id, vars.conversationId, failedMsg);
      }
    },
  });

  const send = (options: Omit<SendMessageOptions, "conversationId">) => {
    return mutation.mutateAsync({
      ...options,
      conversationId,
    });
  };

  const retry = (failedMessage: Message) => {
    return mutation.mutateAsync({
      conversationId: failedMessage.conversationId,
      body: failedMessage.body,
      clientMessageId: failedMessage.clientMessageId || failedMessage.id,
      parentMessageId: failedMessage.parentMessageId,
      parentMessage: failedMessage.parentMessage,
      attachmentKeys: failedMessage.attachmentKeys,
      attachments: failedMessage.attachments,
    });
  };

  return {
    send,
    retry,
    isSending: mutation.isPending,
    error: mutation.error,
  };
}

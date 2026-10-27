/**
 * @file mockAdapter.ts
 * @description In-memory mock adapter for MaintainFlow Messages adhering strictly to MESSAGES_API.md v1.1.1.
 * Supports exact response shapes: system message (sender: null), edited, soft-deleted,
 * attachments with downloadUrl, allowlisted reactions, and cursor pagination.
 */

import {
  ConversationSummary,
  ConversationDetail,
  Message,
  CreateConversationPayload,
  SendMessagePayload,
  EditMessagePayload,
  AddReactionResponse,
  SoftDeleteMessageResponse,
  MarkReadResponse,
  UnreadCountsResponse,
  PresignAttachmentPayload,
  PresignAttachmentResponse,
  ConfirmAttachmentPayload,
  ConfirmAttachmentResponse,
  AttachmentUrlResponse,
  DeltaSyncResponse,
  MessagesSearchResponse,
  ApiPaginatedEnvelope,
  ApiResponseEnvelope,
  ALLOWED_REACTIONS,
} from "./types";

export const MOCK_CURRENT_USER = {
  id: "550e8400-e29b-41d4-a716-446655440000",
  firstName: "Alex",
  lastName: "Rivera",
  avatarUrl: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=128&h=128&fit=crop",
};

export const MOCK_COLLEAGUE_USER = {
  id: "3c983d91-5832-4299-9231-1a3b903e1299",
  firstName: "Jane",
  lastName: "Doe",
  avatarUrl: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=128&h=128&fit=crop",
};

function createInitialConversations(): ConversationDetail[] {
  return [
    {
      id: "0192b2a9-fc05-7bc3-9e1d-3663444ac0dc",
      type: "group",
      title: "Night Shift Mechanics",
      siteId: "8f3b20e4-2391-4e76-8804-d5334ac3b123",
      siteName: "Main Plant - Assembly",
      entityType: null,
      entityId: null,
      createdBy: MOCK_CURRENT_USER.id,
      createdAt: "2026-10-15T09:00:00.000Z",
      updatedAt: "2026-10-26T18:45:00.000Z",
      participants: [
        {
          userId: MOCK_CURRENT_USER.id,
          firstName: MOCK_CURRENT_USER.firstName,
          lastName: MOCK_CURRENT_USER.lastName,
          avatarUrl: MOCK_CURRENT_USER.avatarUrl,
          role: "owner",
          isOnline: true,
          lastReadMessageId: "msg-104",
          lastReadAt: "2026-10-26T18:46:00.000Z",
        },
        {
          userId: MOCK_COLLEAGUE_USER.id,
          firstName: MOCK_COLLEAGUE_USER.firstName,
          lastName: MOCK_COLLEAGUE_USER.lastName,
          avatarUrl: MOCK_COLLEAGUE_USER.avatarUrl,
          role: "member",
          isOnline: true,
          lastReadMessageId: "msg-101",
          lastReadAt: "2026-10-26T18:40:00.000Z",
        },
      ],
    },
    {
      id: "0192b2a0-4444-7bc3-9e1d-3663444ac022",
      type: "entity",
      title: "Thread: WO-1049 (Cooling Tower Motor Replacement)",
      siteId: "8f3b20e4-2391-4e76-8804-d5334ac3b123",
      siteName: "Main Plant - Assembly",
      entityType: "work_order",
      entityId: "2c62c94d-7201-49b4-b976-ec387bf46101",
      createdBy: MOCK_CURRENT_USER.id,
      createdAt: "2026-10-24T11:15:00.000Z",
      updatedAt: "2026-10-26T18:30:00.000Z",
      participants: [
        {
          userId: MOCK_CURRENT_USER.id,
          firstName: MOCK_CURRENT_USER.firstName,
          lastName: MOCK_CURRENT_USER.lastName,
          avatarUrl: MOCK_CURRENT_USER.avatarUrl,
          role: "owner",
          isOnline: true,
        },
      ],
    },
    {
      id: "0192b2d0-5555-7bc3-9e1d-3663444ac099",
      type: "direct",
      title: "Jane Doe",
      siteId: null,
      siteName: null,
      entityType: null,
      entityId: null,
      createdBy: MOCK_CURRENT_USER.id,
      createdAt: "2026-10-25T14:00:00.000Z",
      updatedAt: "2026-10-26T17:15:00.000Z",
      participants: [
        {
          userId: MOCK_CURRENT_USER.id,
          firstName: MOCK_CURRENT_USER.firstName,
          lastName: MOCK_CURRENT_USER.lastName,
          avatarUrl: MOCK_CURRENT_USER.avatarUrl,
          role: "owner",
        },
        {
          userId: MOCK_COLLEAGUE_USER.id,
          firstName: MOCK_COLLEAGUE_USER.firstName,
          lastName: MOCK_COLLEAGUE_USER.lastName,
          avatarUrl: MOCK_COLLEAGUE_USER.avatarUrl,
          role: "member",
        },
      ],
    },
  ];
}

function createInitialMessages(): Message[] {
  return [
    {
      id: "msg-101",
      conversationId: "0192b2a9-fc05-7bc3-9e1d-3663444ac0dc",
      sender: {
        id: MOCK_CURRENT_USER.id,
        firstName: MOCK_CURRENT_USER.firstName,
        lastName: MOCK_CURRENT_USER.lastName,
        avatarUrl: MOCK_CURRENT_USER.avatarUrl,
      },
      clientMessageId: "a93bc481-9921-4820-b384-90184712019a",
      parentMessageId: null,
      type: "text",
      body: "Replaced the main seal on Pump #2. @Jane Doe please review the pressure test log.",
      attachments: [
        {
          id: "99332211-4433-2211-0099-aabbccddeeff",
          fileName: "pressure_test_run3.pdf",
          fileUrl: "tenant_1/messages/conv_1/uuid-pressure_test_run3.pdf",
          downloadUrl: "http://localhost:9000/cmms/tenant_1/messages/conv_1/uuid-pressure_test_run3.pdf?sig=mock",
          thumbnailUrl: null,
          fileType: "application/pdf",
          fileSizeBytes: 348291,
        },
      ],
      mentions: [
        { userId: MOCK_COLLEAGUE_USER.id, name: "Jane Doe" },
      ],
      reactions: [
        { reaction: "👍", count: 2, users: ["Jane Doe", "Alex Rivera"], hasReacted: true },
        { reaction: "🔧", count: 1, users: ["Jane Doe"], hasReacted: false },
      ],
      isEdited: false,
      editedAt: null,
      isDeleted: false,
      deletedAt: null,
      createdAt: "2026-10-26T18:40:00.000Z",
      updatedAt: "2026-10-26T18:40:00.000Z",
    },
    {
      id: "msg-102",
      conversationId: "0192b2a9-fc05-7bc3-9e1d-3663444ac0dc",
      sender: {
        id: MOCK_COLLEAGUE_USER.id,
        firstName: MOCK_COLLEAGUE_USER.firstName,
        lastName: MOCK_COLLEAGUE_USER.lastName,
        avatarUrl: MOCK_COLLEAGUE_USER.avatarUrl,
      },
      clientMessageId: "client-edit-test-001",
      parentMessageId: null,
      type: "text",
      body: "Parts arriving at Loading Dock 4 (updated) tomorrow 08:00 AM.",
      attachments: [],
      mentions: [],
      reactions: [],
      isEdited: true,
      editedAt: "2026-10-26T18:48:12.000Z",
      isDeleted: false,
      deletedAt: null,
      createdAt: "2026-10-26T18:42:00.000Z",
      updatedAt: "2026-10-26T18:48:12.000Z",
    },
    {
      id: "msg-103",
      conversationId: "0192b2a9-fc05-7bc3-9e1d-3663444ac0dc",
      sender: {
        id: MOCK_COLLEAGUE_USER.id,
        firstName: MOCK_COLLEAGUE_USER.firstName,
        lastName: MOCK_COLLEAGUE_USER.lastName,
        avatarUrl: MOCK_COLLEAGUE_USER.avatarUrl,
      },
      clientMessageId: "client-deleted-test-002",
      parentMessageId: null,
      type: "text",
      body: "[This message was deleted]",
      attachments: [],
      mentions: [],
      reactions: [],
      isEdited: false,
      editedAt: null,
      isDeleted: true,
      deletedAt: "2026-10-26T18:49:00.000Z",
      createdAt: "2026-10-26T18:43:00.000Z",
      updatedAt: "2026-10-26T18:49:00.000Z",
    },
    {
      id: "msg-104",
      conversationId: "0192b2a9-fc05-7bc3-9e1d-3663444ac0dc",
      sender: null, // SYSTEM message strictly contract-compliant
      clientMessageId: "sys-wo-complete-1049",
      parentMessageId: null,
      type: "system",
      body: "Work Order status changed to Complete by Alex Rivera.",
      attachments: [],
      mentions: [],
      reactions: [],
      isEdited: false,
      editedAt: null,
      isDeleted: false,
      deletedAt: null,
      createdAt: "2026-10-26T18:45:00.000Z",
      updatedAt: "2026-10-26T18:45:00.000Z",
    },
  ];
}

export class MessagesMockAdapter {
  private conversations: ConversationDetail[] = createInitialConversations();
  private messages: Message[] = createInitialMessages();
  private clientMessageIdIndex = new Map<string, Message>();

  constructor() {
    this.reindex();
  }

  public reset(): void {
    this.conversations = createInitialConversations();
    this.messages = createInitialMessages();
    this.reindex();
  }

  private reindex(): void {
    this.clientMessageIdIndex.clear();
    for (const msg of this.messages) {
      if (msg.clientMessageId) {
        this.clientMessageIdIndex.set(msg.clientMessageId, msg);
      }
    }
  }

  public async getConversations(params?: {
    type?: string;
    siteId?: string;
    limit?: number;
    cursor?: string;
  }): Promise<ApiPaginatedEnvelope<ConversationSummary>> {
    let list = [...this.conversations];

    if (params?.type) {
      list = list.filter((c) => c.type === params.type);
    }
    if (params?.siteId) {
      list = list.filter((c) => c.siteId === params.siteId);
    }

    const summaries: ConversationSummary[] = list.map((c) => {
      const convMsgs = this.messages
        .filter((m) => m.conversationId === c.id)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      const last = convMsgs[0];

      return {
        id: c.id,
        type: c.type,
        title: c.title,
        siteId: c.siteId,
        siteName: c.siteName,
        entityType: c.entityType,
        entityId: c.entityId,
        lastMessage: last
          ? {
              id: last.id,
              senderId: last.sender?.id ?? null,
              senderName: last.sender ? `${last.sender.firstName} ${last.sender.lastName}` : null,
              body: last.body,
              type: last.type,
              createdAt: last.createdAt,
            }
          : null,
        unreadCount: c.id === "0192b2a9-fc05-7bc3-9e1d-3663444ac0dc" ? 3 : 0,
        isStarred: c.type === "entity",
        isMuted: false,
        participantsCount: c.participants.length,
        createdAt: c.createdAt,
        updatedAt: c.updatedAt ?? c.createdAt,
      };
    });

    const limit = params?.limit ?? 30;
    const pageItems = summaries.slice(0, limit);

    return {
      data: pageItems,
      meta: {
        limit,
        hasNextPage: summaries.length > limit,
        hasPreviousPage: false,
        nextCursor: null,
        previousCursor: null,
      },
      request_id: "mock-req-conversations",
    };
  }

  public async getConversation(id: string): Promise<ApiResponseEnvelope<ConversationDetail>> {
    const conv = this.conversations.find((c) => c.id === id);
    if (!conv) {
      throw new Error(`Conversation ${id} not found`);
    }
    return {
      data: conv,
      request_id: `mock-req-conv-${id}`,
    };
  }

  public async createConversation(
    payload: CreateConversationPayload
  ): Promise<ApiResponseEnvelope<ConversationDetail>> {
    // Race-safety & duplicate prevention
    if (payload.type === "direct") {
      const recipientId = payload.recipientId;
      const existing = this.conversations.find(
        (c) =>
          c.type === "direct" &&
          c.participants.some((p) => p.userId === recipientId)
      );
      if (existing) {
        return { data: existing, request_id: "mock-req-existing-direct" };
      }
    } else if (payload.type === "entity") {
      const existing = this.conversations.find(
        (c) =>
          c.type === "entity" &&
          c.entityType === payload.entityType &&
          c.entityId === payload.entityId
      );
      if (existing) {
        return { data: existing, request_id: "mock-req-existing-entity" };
      }
    }

    const newId = `conv-mock-${Date.now()}`;
    const now = new Date().toISOString();

    const newConv: ConversationDetail = {
      id: newId,
      type: payload.type,
      title:
        payload.type === "direct"
          ? "Direct Chat"
          : payload.title,
      siteId: payload.type === "group" || payload.type === "entity" ? payload.siteId ?? null : null,
      entityType: payload.type === "entity" ? payload.entityType : null,
      entityId: payload.type === "entity" ? payload.entityId : null,
      createdBy: MOCK_CURRENT_USER.id,
      createdAt: now,
      updatedAt: now,
      participants: [
        {
          userId: MOCK_CURRENT_USER.id,
          firstName: MOCK_CURRENT_USER.firstName,
          lastName: MOCK_CURRENT_USER.lastName,
          avatarUrl: MOCK_CURRENT_USER.avatarUrl,
          role: "owner",
          isOnline: true,
          user: {
            id: MOCK_CURRENT_USER.id,
            firstName: MOCK_CURRENT_USER.firstName,
            lastName: MOCK_CURRENT_USER.lastName,
            avatarUrl: MOCK_CURRENT_USER.avatarUrl,
          },
        },
      ],
    };

    if (payload.type === "direct") {
      const recipientId = payload.recipientId || MOCK_COLLEAGUE_USER.id;
      newConv.participants.push({
        userId: recipientId,
        firstName: MOCK_COLLEAGUE_USER.firstName,
        lastName: MOCK_COLLEAGUE_USER.lastName,
        avatarUrl: MOCK_COLLEAGUE_USER.avatarUrl,
        role: "member",
        isOnline: true,
        user: {
          id: recipientId,
          firstName: MOCK_COLLEAGUE_USER.firstName,
          lastName: MOCK_COLLEAGUE_USER.lastName,
          avatarUrl: MOCK_COLLEAGUE_USER.avatarUrl,
        },
      });
    } else if (payload.type === "group") {
      const pIds = payload.participantIds || [];
      for (const uid of pIds) {
        if (uid !== MOCK_CURRENT_USER.id) {
          newConv.participants.push({
            userId: uid,
            firstName: "Member",
            lastName: uid.slice(0, 4),
            role: "member",
            isOnline: false,
          });
        }
      }
    }

    this.conversations.unshift(newConv);

    return {
      data: newConv,
      request_id: `mock-create-conv-${newId}`,
    };
  }

  public async getMessages(
    conversationId: string,
    params?: { limit?: number; cursor?: string; direction?: "before" | "after" }
  ): Promise<ApiPaginatedEnvelope<Message>> {
    const limit = params?.limit ?? 50;
    const direction = params?.direction ?? "before";

    let threadMsgs = this.messages.filter((m) => m.conversationId === conversationId);

    // Sort chronologically ascending
    threadMsgs.sort(
      (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
    );

    if (params?.cursor) {
      const idx = threadMsgs.findIndex((m) => m.id === params.cursor);
      if (idx !== -1) {
        if (direction === "before") {
          threadMsgs = threadMsgs.slice(0, idx);
        } else {
          threadMsgs = threadMsgs.slice(idx + 1);
        }
      }
    }

    const pageItems =
      direction === "before"
        ? threadMsgs.slice(Math.max(0, threadMsgs.length - limit))
        : threadMsgs.slice(0, limit);

    const hasNext = threadMsgs.length > pageItems.length;
    const nextCursor = pageItems.length > 0 ? pageItems[0].id : null;

    return {
      data: pageItems,
      meta: {
        limit,
        hasNextPage: hasNext,
        hasPreviousPage: false,
        nextCursor,
        previousCursor: null,
      },
      request_id: `mock-req-msgs-${conversationId}`,
    };
  }

  public async sendMessage(
    conversationId: string,
    payload: SendMessagePayload
  ): Promise<ApiResponseEnvelope<Message>> {
    // Idempotency check via clientMessageId
    const existing = this.clientMessageIdIndex.get(payload.clientMessageId);
    if (existing) {
      return { data: existing, request_id: "mock-idempotent-replay" };
    }

    const now = new Date().toISOString();
    const newMsg: Message = {
      id: `msg-${Date.now()}`,
      conversationId,
      sender: {
        id: MOCK_CURRENT_USER.id,
        firstName: MOCK_CURRENT_USER.firstName,
        lastName: MOCK_CURRENT_USER.lastName,
        avatarUrl: MOCK_CURRENT_USER.avatarUrl,
      },
      clientMessageId: payload.clientMessageId,
      parentMessageId: payload.parentMessageId ?? null,
      type: "text",
      body: payload.body,
      attachments: (payload.attachmentKeys ?? []).map((key, i) => ({
        id: `att-${Date.now()}-${i}`,
        fileName: key.split("/").pop() ?? "file.bin",
        fileUrl: key,
        downloadUrl: `http://localhost:9000/cmms/${key}?sig=mock`,
        thumbnailUrl: null,
        fileType: "application/octet-stream",
        fileSizeBytes: 10240,
      })),
      mentions: (payload.mentionedUserIds ?? []).map((uid) => ({
        userId: uid,
        name: "Jane Doe",
      })),
      reactions: [],
      isEdited: false,
      editedAt: null,
      isDeleted: false,
      deletedAt: null,
      createdAt: now,
      updatedAt: now,
    };

    this.messages.push(newMsg);
    this.clientMessageIdIndex.set(payload.clientMessageId, newMsg);

    // Update conversation updatedAt
    const conv = this.conversations.find((c) => c.id === conversationId);
    if (conv) {
      conv.updatedAt = now;
    }

    return {
      data: newMsg,
      request_id: `mock-send-${newMsg.id}`,
    };
  }

  public async editMessage(
    conversationId: string,
    messageId: string,
    payload: EditMessagePayload
  ): Promise<ApiResponseEnvelope<Message>> {
    const msg = this.messages.find((m) => m.id === messageId && m.conversationId === conversationId);
    if (!msg) {
      throw new Error(`Message ${messageId} not found`);
    }

    msg.body = payload.body;
    msg.isEdited = true;
    msg.editedAt = new Date().toISOString();
    msg.updatedAt = msg.editedAt;

    return {
      data: msg,
      request_id: `mock-edit-${messageId}`,
    };
  }

  public async softDeleteMessage(
    conversationId: string,
    messageId: string
  ): Promise<ApiResponseEnvelope<SoftDeleteMessageResponse>> {
    const msg = this.messages.find((m) => m.id === messageId && m.conversationId === conversationId);
    if (!msg) {
      throw new Error(`Message ${messageId} not found`);
    }

    const now = new Date().toISOString();
    msg.isDeleted = true;
    msg.body = "[This message was deleted]";
    msg.deletedAt = now;
    msg.updatedAt = now;

    return {
      data: {
        id: msg.id,
        isDeleted: true,
        body: msg.body,
        deletedAt: now,
      },
      request_id: `mock-delete-${messageId}`,
    };
  }

  public async addReaction(
    conversationId: string,
    messageId: string,
    reaction: string
  ): Promise<ApiResponseEnvelope<AddReactionResponse>> {
    if (!ALLOWED_REACTIONS.includes(reaction as (typeof ALLOWED_REACTIONS)[number])) {
      throw new Error(`Reaction ${reaction} is not allowed. Must be one of: ${ALLOWED_REACTIONS.join(", ")}`);
    }

    const msg = this.messages.find((m) => m.id === messageId && m.conversationId === conversationId);
    if (!msg) throw new Error(`Message ${messageId} not found`);

    let existing = msg.reactions.find((r) => r.reaction === reaction);
    let action: "add" | "remove" = "add";

    if (!existing) {
      existing = {
        reaction,
        count: 1,
        users: [MOCK_CURRENT_USER.firstName],
        hasReacted: true,
      };
      msg.reactions.push(existing);
    } else if (existing.hasReacted) {
      existing.hasReacted = false;
      existing.count = Math.max(0, existing.count - 1);
      existing.users = existing.users.filter((u) => u !== MOCK_CURRENT_USER.firstName);
      action = "remove";
    } else {
      existing.hasReacted = true;
      existing.count += 1;
      existing.users.push(MOCK_CURRENT_USER.firstName);
    }

    return {
      data: {
        messageId,
        reaction,
        action,
        count: existing.count,
      },
      request_id: `mock-reaction-${messageId}`,
    };
  }

  public async removeReaction(
    conversationId: string,
    messageId: string,
    reaction: string
  ): Promise<ApiResponseEnvelope<AddReactionResponse>> {
    const msg = this.messages.find((m) => m.id === messageId && m.conversationId === conversationId);
    if (!msg) throw new Error(`Message ${messageId} not found`);

    const existing = msg.reactions.find((r) => r.reaction === reaction);
    if (existing && existing.hasReacted) {
      existing.hasReacted = false;
      existing.count = Math.max(0, existing.count - 1);
      existing.users = existing.users.filter((u) => u !== MOCK_CURRENT_USER.firstName);
    }

    return {
      data: {
        messageId,
        reaction,
        action: "remove",
        count: existing ? existing.count : 0,
      },
      request_id: `mock-reaction-remove-${messageId}`,
    };
  }

  public async markRead(
    conversationId: string,
    messageId: string
  ): Promise<ApiResponseEnvelope<MarkReadResponse>> {
    const now = new Date().toISOString();
    return {
      data: {
        conversationId,
        lastReadMessageId: messageId,
        lastReadAt: now,
        unreadCount: 0,
      },
      request_id: `mock-mark-read-${conversationId}`,
    };
  }

  public async getUnreadCount(): Promise<ApiResponseEnvelope<UnreadCountsResponse>> {
    return {
      data: {
        totalUnread: 3,
        conversations: {
          "0192b2a9-fc05-7bc3-9e1d-3663444ac0dc": 3,
        },
      },
      request_id: "mock-unread-counts",
    };
  }

  public async presignAttachment(
    payload: PresignAttachmentPayload
  ): Promise<ApiResponseEnvelope<PresignAttachmentResponse>> {
    const key = `tenant_1/messages/${payload.conversationId}/${Date.now()}-${payload.fileName}`;
    return {
      data: {
        uploadUrl: `http://localhost:9000/cmms/${key}?sig=presign_mock`,
        key,
        expiresInSeconds: 900,
        method: "PUT",
        headers: { "Content-Type": payload.fileType },
      },
      request_id: "mock-presign-attachment",
    };
  }

  public async confirmAttachment(
    payload: ConfirmAttachmentPayload
  ): Promise<ApiResponseEnvelope<ConfirmAttachmentResponse>> {
    return {
      data: {
        key: payload.key,
        fileUrl: payload.key,
        downloadUrl: `http://localhost:9000/cmms/${payload.key}?sig=confirmed_mock`,
        fileSizeBytes: payload.expectedSizeBytes,
        fileType: payload.expectedFileType,
        confirmed: true,
      },
      request_id: "mock-confirm-attachment",
    };
  }

  public async getAttachmentUrl(attachmentId: string): Promise<ApiResponseEnvelope<AttachmentUrlResponse>> {
    return {
      data: {
        attachmentId,
        downloadUrl: `http://localhost:9000/cmms/attachments/${attachmentId}?sig=fresh_mock`,
        expiresInSeconds: 3600,
      },
      request_id: `mock-attachment-url-${attachmentId}`,
    };
  }

  public async sync(since?: string): Promise<DeltaSyncResponse> {
    return {
      data: {
        createdMessages: [this.messages[0]],
        updatedMessages: [
          {
            id: this.messages[1].id,
            conversationId: this.messages[1].conversationId,
            body: this.messages[1].body,
            isEdited: true,
            editedAt: this.messages[1].editedAt,
          },
        ],
        deletedMessageIds: [this.messages[2].id],
        readStates: [
          {
            conversationId: this.conversations[0].id,
            userId: MOCK_COLLEAGUE_USER.id,
            lastReadMessageId: this.messages[0].id,
            lastReadAt: "2026-10-26T18:50:00.000Z",
          },
        ],
        conversationsUpdated: [
          {
            conversationId: this.conversations[0].id,
            lastMessage: {
              id: this.messages[0].id,
              senderId: this.messages[0].sender?.id ?? null,
              senderName: "Alex Rivera",
              body: this.messages[0].body,
              createdAt: this.messages[0].createdAt,
            },
            unreadCount: 0,
            updatedAt: "2026-10-26T18:50:00.000Z",
          },
        ],
      },
      meta: {
        nextCursor: since ? "cursor-seq-sync-mock-next" : "cursor-seq-sync-mock-init",
        hasMore: false,
        resyncRequired: false,
      },
      request_id: "mock-delta-sync",
    };
  }

  public async search(query: {
    q: string;
    conversationId?: string;
    limit?: number;
    page?: number;
  }): Promise<ApiResponseEnvelope<MessagesSearchResponse>> {
    const qLower = query.q.toLowerCase();
    const matched = this.messages.filter(
      (m) =>
        (!query.conversationId || m.conversationId === query.conversationId) &&
        m.body.toLowerCase().includes(qLower)
    );

    return {
      data: {
        query: query.q,
        totalHits: matched.length,
        page: query.page ?? 1,
        results: matched.map((m) => ({
          messageId: m.id,
          conversationId: m.conversationId,
          conversationTitle: "Night Shift Mechanics",
          snippet: m.body,
          senderName: m.sender ? `${m.sender.firstName} ${m.sender.lastName}` : "System",
          createdAt: m.createdAt,
        })),
      },
      request_id: "mock-search-results",
    };
  }
}

export const messagesMockAdapter = new MessagesMockAdapter();

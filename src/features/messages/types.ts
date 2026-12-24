/**
 * @file types.ts
 * @description Complete TypeScript types for MaintainFlow Messages feature matching MESSAGES_API.md v1.1.1.
 * Strict adherence to REST endpoints, Socket.IO realtime events, and delta synchronization.
 */

// ─── Envelopes & Pagination ──────────────────────────────────────────────────

export interface ApiResponseEnvelope<T> {
  data: T;
  request_id: string;
}

export interface PaginationMeta {
  limit: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
  nextCursor: string | null;
  previousCursor: string | null;
}

export interface ApiPaginatedEnvelope<T> {
  data: T[];
  meta: PaginationMeta;
  request_id: string;
}

export interface ApiErrorDetail {
  field?: string;
  issue?: string;
  [key: string]: unknown;
}

export interface ApiErrorBody {
  code: string;
  message: string;
  details?: ApiErrorDetail[];
}

export interface ApiErrorEnvelope {
  error: ApiErrorBody;
  request_id: string;
}

// ─── Conversation Models ─────────────────────────────────────────────────────

export type ConversationType = "direct" | "group" | "entity";
export type EntityType = "work_order" | "request" | "asset";
export type ConversationParticipantRole = "owner" | "admin" | "member";

export type OpaqueCursor = string;

export interface EnrichedUserSummary {
  id: string;
  firstName: string;
  lastName: string;
  avatarUrl?: string | null;
  email?: string;
  status?: string;
}

export interface ConversationParticipant {
  userId: string;
  firstName?: string;
  lastName?: string;
  avatarUrl?: string | null;
  role: ConversationParticipantRole;
  lastReadMessageId?: string | null;
  lastReadAt?: string | null;
  isOnline?: boolean;
  user?: EnrichedUserSummary;
}

export interface ConversationLastMessage {
  id: string;
  senderId: string | null;
  senderName: string | null;
  body: string;
  type?: "text" | "system";
  createdAt: string;
}

export interface ConversationSummary {
  id: string;
  type: ConversationType;
  title: string;
  siteId?: string | null;
  siteName?: string | null;
  entityType?: EntityType | null;
  entityId?: string | null;
  lastMessage?: ConversationLastMessage | null;
  unreadCount: number;
  isStarred: boolean;
  isMuted: boolean;
  participantsCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface ConversationDetail {
  id: string;
  type: ConversationType;
  title: string;
  siteId?: string | null;
  siteName?: string | null;
  entityType?: EntityType | null;
  entityId?: string | null;
  createdBy: string;
  createdAt: string;
  updatedAt?: string;
  participants: ConversationParticipant[];
}

// ─── Message Models ──────────────────────────────────────────────────────────

export type MessageType = "text" | "system";

export interface MessageSender {
  id: string;
  firstName: string;
  lastName: string;
  avatarUrl?: string | null;
}

export interface MessageAttachment {
  id: string;
  fileName: string;
  fileType: string;
  fileSizeBytes: number;
  /** Signed URL, valid ~900s. Refetch via GET /messages/attachments/:id/url when it expires. */
  downloadUrl: string;
  /** Same /download path as downloadUrl for images; null for non-images. */
  thumbnailUrl?: string | null;
  createdAt?: string;
}

export interface MessageMention {
  userId: string;
  name: string;
}

export const ALLOWED_REACTIONS = ["👍", "❤️", "👀", "🎉", "🔧", "✅"] as const;
export type MessageReactionEmoji = (typeof ALLOWED_REACTIONS)[number];

export interface MessageReaction {
  reaction: string;
  count: number;
  users: string[];
  hasReacted: boolean;
}

export interface Message {
  id: string;
  conversationId: string;
  sender: MessageSender | null; // null for system event messages
  clientMessageId?: string;
  parentMessageId?: string | null;
  parentMessage?: {
    id: string;
    body: string;
    sender?: MessageSender | null;
  } | null;
  type: MessageType;
  body: string;
  attachments: MessageAttachment[];
  mentions: MessageMention[];
  reactions: MessageReaction[];
  isEdited: boolean;
  editedAt?: string | null;
  isDeleted: boolean;
  deletedAt?: string | null;
  createdAt: string;
  updatedAt: string;
  status?: "sending" | "sent" | "failed";
  errorMessage?: string;
  /** Client-only: confirmed upload keys, kept so a failed send can be retried with the same attachments. */
  attachmentKeys?: string[];
}

// ─── Request DTOs ────────────────────────────────────────────────────────────

export interface CreateDirectConversationPayload {
  type: "direct";
  recipientId: string;
}

export interface CreateGroupConversationPayload {
  type: "group";
  title: string;
  siteId?: string;
  participantIds: string[];
}

export interface CreateEntityConversationPayload {
  type: "entity";
  entityType: EntityType;
  entityId: string;
  title: string;
  siteId?: string;
}

export type CreateConversationPayload =
  | CreateDirectConversationPayload
  | CreateGroupConversationPayload
  | CreateEntityConversationPayload;

export interface SendMessagePayload {
  clientMessageId: string;
  body: string;
  parentMessageId?: string | null;
  attachmentKeys?: string[];
  mentionedUserIds?: string[];
}

export interface EditMessagePayload {
  body: string;
}

export interface AddReactionPayload {
  reaction: string;
}

export interface MarkReadPayload {
  messageId: string;
}

export interface AddParticipantsPayload {
  userIds: string[];
}

export interface PresignAttachmentPayload {
  conversationId: string;
  fileName: string;
  fileType: string;
  fileSizeBytes: number;
}

export interface ConfirmAttachmentPayload {
  conversationId: string;
  key: string;
  fileType: string;
  fileSizeBytes: number;
}

// ─── Response DTOs ───────────────────────────────────────────────────────────

export interface PresignAttachmentResponse {
  uploadUrl: string;
  key: string;
  expiresInSeconds: number;
  method: "PUT";
  headers: Record<string, string>;
}

export interface ConfirmAttachmentResponse {
  key: string;
  fileUrl: string;
  downloadUrl: string;
  fileSizeBytes: number;
  fileType: string;
  confirmed: boolean;
}

export interface AttachmentUrlResponse {
  id: string;
  downloadUrl: string;
  expiresInSeconds: number;
}

export interface UnreadConversationEntry {
  conversationId: string;
  unreadCount: number;
  muted: boolean;
}

export interface UnreadCountsResponse {
  total: number;
  conversations: UnreadConversationEntry[];
}

export interface MarkReadResponse {
  conversationId: string;
  lastReadMessageId: string;
  lastReadAt: string;
  unreadCount: number;
}

export interface AddReactionResponse {
  messageId: string;
  reaction: string;
  action: "add" | "remove";
  count: number;
}

export interface SoftDeleteMessageResponse {
  id: string;
  isDeleted: true;
  body: string;
  deletedAt: string;
}

// ─── Delta Synchronization & Search ──────────────────────────────────────────

export interface DeltaSyncReadState {
  conversationId: string;
  userId: string;
  lastReadMessageId: string;
  lastReadAt: string;
}

export interface DeltaSyncConversationUpdate {
  conversationId: string;
  lastMessage?: ConversationLastMessage | null;
  unreadCount?: number;
  updatedAt: string;
}

export interface DeltaSyncData {
  createdMessages: Message[];
  updatedMessages: Array<Partial<Message> & { id: string; conversationId: string }>;
  deletedMessageIds: string[];
  readStates: DeltaSyncReadState[];
  conversationsUpdated: DeltaSyncConversationUpdate[];
}

export interface DeltaSyncMeta {
  nextCursor?: string | null;
  hasMore: boolean;
  resyncRequired: boolean;
  message?: string;
}

export interface DeltaSyncResponse {
  data: DeltaSyncData | null;
  meta: DeltaSyncMeta;
  request_id: string;
}

export interface MessagesSearchQuery {
  q: string;
  conversationId?: string;
  limit?: number;
  page?: number;
}

export interface SearchResultItem {
  messageId: string;
  conversationId: string;
  conversationTitle: string;
  snippet: string;
  senderName: string;
  createdAt: string;
}

export interface MessagesSearchResponse {
  query: string;
  totalHits: number;
  page: number;
  results: SearchResultItem[];
}

// ─── Realtime Socket.IO Events ───────────────────────────────────────────────

export interface MessagesClientEvents {
  subscribe_conversation: (payload: { conversationId: string }) => void;
  unsubscribe_conversation: (payload: { conversationId: string }) => void;
  typing: (payload: { conversationId: string }) => void;
  typing_start?: (payload: { conversationId: string }) => void;
  typing_stop?: (payload: { conversationId: string }) => void;
  presence_ping: (payload?: { isTyping?: boolean }) => void;
  reauth: (
    payload: { token: string },
    callback?: (res: { success: boolean }) => void
  ) => void;
}

export interface ConversationUpdatedEventPayload {
  conversationId: string;
  lastMessage?: ConversationLastMessage | null;
  unreadCount?: number;
  updatedAt: string;
}

export interface UnreadUpdatedEventPayload {
  totalUnread?: number;
  conversationId?: string;
  unreadCount?: number;
}

export interface AuthRevokedEventPayload {
  reason: string;
}

export interface MessageUpdatedEventPayload {
  messageId: string;
  id?: string;
  conversationId: string;
  body: string;
  isEdited?: boolean;
  editedAt: string;
}

export interface MessageDeletedEventPayload {
  messageId: string;
  id?: string;
  conversationId: string;
  isDeleted?: boolean;
  deletedAt: string;
}

export interface MessageReactionEventPayload {
  conversationId: string;
  messageId: string;
  userId: string;
  reaction: string;
  action: "add" | "remove";
  totalForReaction?: number;
}

export interface ReadUpdatedEventPayload {
  conversationId: string;
  userId: string;
  lastReadMessageId: string;
  lastReadAt: string;
}

export interface TypingEventPayload {
  conversationId: string;
  userId: string;
  userName?: string;
  name?: string;
  isTyping?: boolean;
}

export interface PresenceEventPayload {
  userId: string;
  status: "online" | "offline";
  lastSeenAt?: string;
}

export interface AuthExpiringEventPayload {
  expiresInSeconds?: number;
  message?: string;
}

export interface SubscribeErrorEventPayload {
  conversationId?: string;
  message?: string;
  error?: string;
  code?: number;
}

export type RealtimeConnectionStatus =
  | "connected"
  | "connecting"
  | "disconnected"
  | "reconnecting";

export interface TypingUserState {
  userId: string;
  userName: string;
  expiresAt: number;
}

export type ConversationTypingUsers = Record<string, TypingUserState>;

export interface PresenceUserState {
  status: "online" | "offline";
  lastSeenAt?: string;
}

export type UserPresenceMap = Record<string, PresenceUserState>;

export interface MessagesServerEvents {
  "conversation.updated": (payload: ConversationUpdatedEventPayload) => void;
  "unread.updated": (payload: UnreadUpdatedEventPayload) => void;
  "auth.revoked": (payload: AuthRevokedEventPayload) => void;
  "auth.expiring"?: (payload?: AuthExpiringEventPayload) => void;
  "message.created": (payload: Message) => void;
  "message.updated": (payload: MessageUpdatedEventPayload) => void;
  "message.deleted": (payload: MessageDeletedEventPayload) => void;
  "message.reaction": (payload: MessageReactionEventPayload) => void;
  "read.updated": (payload: ReadUpdatedEventPayload) => void;
  typing: (payload: TypingEventPayload) => void;
  presence: (payload: PresenceEventPayload) => void;
  subscribe_error?: (payload: SubscribeErrorEventPayload) => void;
}

export interface MessagesRealtimeInterface {
  connect(): void;
  disconnect(): void;
  reauth(token: string): Promise<boolean>;
  subscribeConversation(conversationId: string): void;
  unsubscribeConversation(conversationId: string): void;
  startTyping(conversationId: string): void;
  stopTyping(conversationId: string): void;
  sendPresencePing(): void;
  getStatus(): RealtimeConnectionStatus;
  onStatusChange(listener: (status: RealtimeConnectionStatus) => void): () => void;
  onTypingChange(
    listener: (typingMap: Record<string, ConversationTypingUsers>) => void
  ): () => void;
  onPresenceChange(listener: (presenceMap: UserPresenceMap) => void): () => void;
  onConversationForbidden(listener: (conversationId: string) => void): () => void;
  onReconnect(listener: () => void): () => void;
}

export interface DirectoryUser {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string | null;
  role?: string | null;
  presence?: "online" | "offline";
  existingDirectConversationId?: string | null;
}

export interface DirectoryQueryParams {
  search?: string;
  cursor?: string;
  limit?: number;
  siteId?: string;
}


# MaintainFlow Messages: Active Frontend vs. Backend Contract Differences
**Document Version:** 1.2.0  
**Contract Reference:** `backend/MESSAGES_API.md` (v1.2.0)  

This document tracks all active protocol, parameter, and payload differences that **still exist** between the documented Messages specification (`backend/MESSAGES_API.md`), the live NestJS backend (`e:/antigravity demo/backend`), and the current frontend client implementation (`src/features/messages`).

Differences that were resolved in prior updates (such as `subscribe_error` event handling and outbox envelope unpacking) have been reconciled.

---

## 1. `POST /conversations` Request Payload Field Naming

| Dimension | Documented Markdown Specification (`MESSAGES_API.md` §2.2) | Live NestJS Backend (`create-conversation.dto.ts`) | Frontend Implementation (`src/features/messages`) | Status / Action |
| :--- | :--- | :--- | :--- | :--- |
| **Direct Chat Recipient** | `"recipientUserId": "3c983d91-..."` | `@IsEntityId() recipientId?: string;` | `CreateDirectConversationPayload`: `recipientId: string` | **Backend DTO Precedence.** NestJS strict whitelist validation rejects or strips `recipientUserId`. Frontend correctly sends `recipientId`. Backend documentation should be amended to match DTO. |
| **Group Chat Members** | `"participantUserIds": ["3c983d91-...", ...]` | `@IsEntityId({ each: true }) participantIds?: string[];` | `CreateGroupConversationPayload`: `participantIds: string[]` | **Backend DTO Precedence.** NestJS strict whitelist validation rejects or strips `participantUserIds`. Frontend correctly sends `participantIds`. Backend documentation should be amended to match DTO. |

---

## 2. `GET /messages/unread-count` Response Structure & Client Integration

| Dimension | Documented Specification & Live Backend (`UnreadMessagesController`) | Frontend Client & Types (`types.ts`, `client.ts`) | Status / Action |
| :--- | :--- | :--- | :--- |
| **Response Envelope** | `{ data: { total: number, conversations: Array<{ conversationId: string, unreadCount: number, muted: boolean }> } }` | `UnreadCountsResponse`: `{ totalUnread: number, conversations: Record<string, number> }` | **Active Difference.** Frontend `types.ts` has mismatched field names (`totalUnread` vs `total`) and array vs record format. As a result, `messagesClient.getUnreadCount()` currently bypasses the real API and calls `mockAdapter.getUnreadCount()`. Must be aligned in Milestone F-B. |

---

## 3. `GET /messages/sync` Query Parameter & Delta Payload Types

| Dimension | Documented Specification & Live Backend (`SyncMessagesDto`, `sync.controller.ts`) | Frontend Implementation (`client.ts`, `types.ts`) | Status / Action |
| :--- | :--- | :--- | :--- |
| **Cursor Query Parameter** | `GET /messages/sync?cursor=<cursor>&limit=<n>` (`cursor` string field in `SyncMessagesDto`) | `messagesClient.sync(since, limit)` passes `?since=${since}` in URL search params | **Active Difference.** NestJS ignores `since` because the DTO strictly expects `cursor`. Client must be updated to pass `?cursor=<cursor>` with an opaque string cursor in Milestone F-C. |
| **Deleted Messages Shape** | `deletedMessageIds: Array<{ id: string; conversationId: string }>` | `types.ts` defines `deletedMessageIds: string[]` | **Active Difference.** Client types must be updated to accept `{ id, conversationId }` objects for conversation-scoped cache eviction. |
| **Removed Conversations** | `conversationsRemoved: Array<{ id: string }>` | Absent in frontend `types.ts` | **Active Difference.** Client types must add `conversationsRemoved` handling. |

---

## 4. Outbound Typing Socket.IO Event Name

| Dimension | Documented Specification (`MESSAGES_API.md` §3.2) & Live Gateway (`messages.gateway.ts`) | Frontend Realtime Client (`realtime.ts`) | Status / Action |
| :--- | :--- | :--- | :--- |
| **Event Name & Payload** | Canonical event: `'typing'` with payload `{ conversationId: string, isTyping?: boolean }`. Gateway binds only `@SubscribeMessage('typing')`. | Client emits `'typing_start'` with `{ conversationId }` and `'typing_stop'` with `{ conversationId }`. | **Active Difference.** The NestJS gateway does not have listeners for `typing_start` or `typing_stop`, so typing broadcasts are currently ignored by the server. Client must emit canonical `'typing'` with `isTyping: true/false` in Milestone F-A. |

---

## 5. Token Expiry Testing Option (Backend Request)

| Dimension | Requirement | Status |
| :--- | :--- | :--- |
| **Short-TTL Test Mode** | For automated Playwright end-to-end testing of the `auth.expiring` warning (60s prior to expiry) and subsequent `reauth` renewal, an automated test needs a token with short TTL (e.g., 2s-30s). | **Pending Backend Request.** Requesting a test-only header (e.g. `X-Test-Token-TTL: 30s`) or query param on `POST /api/v1/auth/login` to facilitate automated reauth tests without hardcoded token minting in frontend. |

---

## 6. Message Reactions API (`PUT/DELETE reactions`) — Missing Backend Controller Routes

| Dimension | Documented Specification (`MESSAGES_API.md` §2.10) & DB Schema | Live NestJS Backend (`messages.controller.ts`) | Frontend Implementation (`src/features/messages`) | Status / Action |
| :--- | :--- | :--- | :--- | :--- |
| **Add / Toggle Reaction** | `PUT /conversations/:id/messages/:messageId/reactions`<br>Body: `{ "reaction": "👍" }`<br>Emits: `message.reaction` socket event | Missing `@Put(':messageId/reactions')` route in `MessagesController`. Express router returns HTTP 404 (`Cannot PUT ...`). | `messagesClient.addReaction(conversationId, messageId, reaction)` sends exact contract body to documented route. | **Pending Backend Implementation.** The database table `message_reactions` exists in `schema.prisma`, but NestJS routes in `messages.controller.ts` and service methods in `messages.service.ts` are not yet written. |
| **Remove Reaction** | `DELETE /conversations/:id/messages/:messageId/reactions/:reaction`<br>Emits: `message.reaction` socket event | Missing `@Delete(':messageId/reactions/:reaction')` route in `MessagesController`. | `messagesClient.removeReaction(conversationId, messageId, reaction)` sends DELETE to documented route. | **Pending Backend Implementation.** Backend engineer must add controller handlers and broadcast `message.reaction`. |



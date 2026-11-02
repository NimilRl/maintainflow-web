# MaintainFlow Messages UI: Comprehensive System Audit & Real-Backend Alignment
**Document Version:** 1.0.0  
**Phase:** 1 — Complete Audit (No Code Modifications)  
**Contract Reference:** `backend/MESSAGES_API.md` (v1.2.0)  

---

## Executive Summary

An exhaustive audit of the MaintainFlow Messages frontend subsystem was performed across all files in `src/features/messages`, routing pages, navigation components, state stores, test suites, and scripts. The frontend currently operates in a hybrid state where several UI components (responsive shell, conversation list, virtualized message list, basic composer, and Socket.IO connection manager) have been built, but critical features remain mocked, uninvoked, or mismatched against the live NestJS backend:

1. **Mock Data Reliance:** `mockAdapter.ts` (931 lines) is still heavily utilized as a silent fallback in `messagesClient` whenever API endpoints fail or return empty datasets. Specifically, `getUnreadCount()` unconditionally delegates to `mockAdapter`, preventing the real backend unread counts and muted conversation logic from functioning.
2. **Mark-Read & Unread Inactivity:** The mark-read endpoint is implemented in `messagesClient.markRead` but is **never invoked anywhere in the UI**. No automatic mark-read triggers on thread visibility, tab focus, or scroll position exist. Cross-tab synchronization via `BroadcastChannel` is completely absent.
3. **Delta Sync Gap:** `messagesClient.sync` improperly queries `?since=` instead of the backend's documented and DTO-enforced `?cursor=`. Socket reconnection does not run delta catch-up to merge missed updates, edits, deletes, reactions, and read states into TanStack Query caches.
4. **Rich Composer Features Missing:** Attachments (S3 presign -> binary PUT -> confirm -> send with `attachmentKeys`), @mentions user picker, attachment lightbox with token-refresh re-signing, and attachment-only messages have not been built into `MessageComposer.tsx`.
5. **Interactive Message Actions Missing:** Emoji reactions are display-only; interactive toggling, message editing within 15 minutes, soft-delete, and clipboard copying actions are absent from `MessageBubble.tsx`.
6. **Entity Threads Missing:** `EntityThreadPanel` is not yet implemented or embedded in Work Order, Request, Asset, or Part detail views.
7. **Security & Boundary Isolation:** `scripts/check-db.mjs` directly imports `PrismaClient` from the backend directory and connects to PostgreSQL directly. `src/features/users/components/UsersTable.tsx` was modified outside the messages feature boundary.

---

## 1. Complete File & Feature Inventory

### 1.1 File Inventory

| Category | File Path | Purpose & Current Status |
| :--- | :--- | :--- |
| **Client & Core** | `src/features/messages/types.ts` | Complete TypeScript models for messages, envelopes, sync, and realtime events. Contains DTO discrepancies in unread count and delta sync cursors. |
| | `src/features/messages/client.ts` | Dedicated HTTP client. Contains active mock toggles (`isMessagesMockEnabled`), silent fallbacks to `mockAdapter`, and hardcoded `mockAdapter.getUnreadCount()`. |
| | `src/features/messages/keys.ts` | TanStack Query query keys and scoped `localStorage` utilities (`maintainflow:messages:...`). |
| | `src/features/messages/realtime.ts` | Socket.IO client singleton. Binds reconnection, presence, auth lifecycle. Emits `typing_start`/`stop` instead of canonical `typing`. |
| | `src/features/messages/mockAdapter.ts` | 931-line in-memory mock repository containing fake users, conversations, and messages. **To be completely deleted in Phase 2.** |
| | `src/features/messages/index.ts` | Public barrel file re-exporting types, hooks, and components (including `export * from "./mockAdapter"`). |
| | `src/features/messages/CONTRACT_DIFFS.md` | Active contract discrepancies document. |
| **Components** | `src/features/messages/components/MessagesShell.tsx` | Responsive shell: 340px desktop list, 280px tablet list, full-width mobile view, connection banner. |
| | `src/features/messages/components/ConversationList.tsx` | Filterable conversation feed (All, Direct, Group, Entity) with search input and new chat button. |
| | `src/features/messages/components/ConversationItem.tsx` | Individual conversation row with avatar, title, timestamp, unread badge, and presence indicator. |
| | `src/features/messages/components/ConversationItemSkeleton.tsx` | Loading skeleton placeholder for conversation rows. |
| | `src/features/messages/components/ThreadView.tsx` | Thread container composing header, message list, typing banner, and composer. |
| | `src/features/messages/components/ThreadHeader.tsx` | Thread header with participant summary, online count, type chip, and mobile back button. |
| | `src/features/messages/components/MessageList.tsx` | Windowed virtualized message scroll container (<=60 DOM nodes) with `direction="before"` pagination. |
| | `src/features/messages/components/MessageBubble.tsx` | Bubble layout: self vs other, 5-min grouping, soft-delete placeholder, edited tag, reply quote, read-only attachments/reactions. |
| | `src/features/messages/components/MessageComposer.tsx` | Auto-growing textarea, Enter-to-send, 10,000 char limit, scoped draft saving, typing indicator trigger, RBAC check. |
| | `src/features/messages/components/DateDivider.tsx` | Day separator badge (`Today`, `Yesterday`, or formatted date). |
| | `src/features/messages/components/SystemMessageBubble.tsx` | Centered dashed pill for automated system events (`sender: null`). |
| | `src/features/messages/components/ConnectionStatusBanner.tsx` | Top banner notifying user of offline or reconnecting status. |
| | `src/features/messages/components/TypingIndicator.tsx` | Ephemeral banner displaying active typists with 5s expiry. |
| | `src/features/messages/components/NewMessageDialog.tsx` | Modal/Sheet for starting Direct or Group chats via keyset directory search. |
| **Hooks** | `src/features/messages/hooks/useMessagesQueries.ts` | TanStack Query hooks for conversations, thread detail, message history, directory, and unread count. |
| | `src/features/messages/hooks/useSendMessage.ts` | Optimistic send mutation with UUID `clientMessageId`, failed retry persistence, and deduplication. |
| | `src/features/messages/hooks/useMessagesRealtime.ts` | Realtime event listeners applying Socket.IO events to TanStack Query caches. |
| **Routes** | `src/app/(app)/messages/page.tsx` | Main `/messages` route rendering `MessagesShell`. |
| | `src/app/(app)/messages/[conversationId]/page.tsx` | Thread `/messages/[conversationId]` route rendering `MessagesShell` with `initialConversationId`. |
| **Navigation** | `src/components/layout/NavSection.tsx` | Sidebar navigation item with unread badge pill (`MessagesNavBadge`). |
| | `src/components/layout/navConfig.ts` | Nav configuration registering `/messages` route and icon. |
| **Unit Tests** | `src/features/messages/__tests__/client.test.ts` | Tests client utilities, scoped storage, and mock flag. |
| | `src/features/messages/__tests__/f2_f3_messages.test.ts` | Tests conversation list, filtering, grouping, and bubbles (imports `mockAdapter.ts`). |
| | `src/features/messages/__tests__/f4_composer_send.test.ts` | Tests optimistic send, deduplication, retry, drafts, 10k virtualization, and word wrapping. |
| | `src/features/messages/__tests__/f5_realtime.test.ts` | Tests socket event handlers, out-of-order rejection, typing expiry, and cache updates. |
| | `src/features/messages/__tests__/f7_entry_points.test.tsx` | Tests entry points and directory selection (imports `mockAdapter.ts`). |
| | `src/features/messages/__tests__/mockAdapter.test.ts` | Tests mock adapter contract compliance directly (**to be deleted**). |
| **E2E Scripts** | `tests/e2e/real-backend-two-browser.mjs` | Multi-browser Playwright test against live backend on port 3000. |
| | `tests/e2e/test-negative-checks.mjs` | Live backend negative checks (reauth, suspension, unauthorized subscription). |
| | `tests/e2e/test-suspended-account.mjs` | Targeted suspension check via live backend user API. |

---

### 1.2 Feature Scope Implementation Matrix

| Milestone / Feature Area | Implementation Status | Test Coverage | Key Deficiencies / Missing Elements |
| :--- | :--- | :--- | :--- |
| **F-A: Cleanup & Hardening** | **Partial** | Tested (unit) | `mockAdapter.ts` still present; `NEXT_PUBLIC_MESSAGES_MOCK` still checked; silent fallbacks in `client.ts`; `scripts/check-db.mjs` imports from backend repo. |
| **F-B: Mark-Read & Unread System** | **Missing** | No | `messagesClient.markRead` never invoked in UI. No monotonic auto-mark-read on visible + focused + scrolled-to-bottom. `getUnreadCount()` hardcoded to mock. No `BroadcastChannel` cross-tab sync. |
| **F-C: Delta Sync Catch-Up** | **Missing** | No | `client.ts` calls `?since=` instead of `?cursor=`. No reconnect sync reconciliation applying created, updated, deleted, readStates, and conversation changes. Scoped cursor storage not wired into reconnect lifecycle. |
| **F-D: Rich Message Composer** | **Partial** | Tested (unit, text-only) | Text, auto-grow, drafts, and RBAC exist. Missing: attachments presign/upload/confirm/send, progress, cancel, paste, drag-drop, mobile camera, @mentions autocomplete, attachment lightbox with re-signing, and attachment-only messages. |
| **F-E: Message Actions** | **Missing** | No | Message bubbles only display text and static reactions. Missing: interactive reaction picker & optimistic toggle, 15-minute message edit window (`EDIT_WINDOW_EXPIRED`), soft-delete with moderator permission check, and copy text action. |
| **F-F: Conversation Management** | **Partial** | Tested (unit, dialog) | `NewMessageDialog` supports direct and group chats. Missing: entity thread creation mode, `ConversationInfoPanel` (roster, files, mute, leave, archive), full-text search against `/messages/search` with safe `<mark>` snippet highlighting, star/mute toggles. |
| **F-G: Entity Discussion Threads** | **Missing** | No | `EntityThreadPanel` component does not exist. No integration in Work Order, Request, Asset, or Part detail views. Deep link `?messageId=` handling with "load older" fallback missing. |
| **F-H: Responsive, A11y & States** | **Partial** | Tested (manual screenshots) | Layout responds across 360-1440px. Missing: formal `role="log"` with `aria-live="polite"`, mobile virtual keyboard viewport accommodation (390px), focus traps, and verified 4.5:1 contrast across all 8 themes + dark mode. |
| **F-I: Real End-to-End Suite** | **Partial** | Tested (F5a subsets) | Baseline real-backend scripts verify typing and message exchange. Full end-to-end Playwright suite covering all F-A through F-H workflows against real seeded backend data is pending completion of features. |

---

## 2. Inventory of Mocks, Fake Data, Hardcoded Values & Flags

### 2.1 Mock Files & Exports
1. **`src/features/messages/mockAdapter.ts`:**
   - 931 lines of simulated in-memory storage: `MOCK_CURRENT_USER`, `MOCK_COLLEAGUE_USER`, `MOCK_DIRECTORY_USERS`, seed conversations (`0192b2a9-fc05-7bc3-9e1d-3663444ac0dc`, `0192b2a0-4444-7bc3-9e1d-3663444ac022`), seed messages, presigned attachment mocking, mock sync cursor generation, and mock search filtering.
2. **`src/features/messages/index.ts`:**
   - Line 9: `export * from "./mockAdapter";` exposes mock classes and fixtures in public barrel.
3. **`src/features/messages/__tests__/mockAdapter.test.ts`:**
   - Unit tests dedicated to validating `MessagesMockAdapter` itself.

### 2.2 Flags & Conditional Branching
1. **`NEXT_PUBLIC_MESSAGES_MOCK`:**
   - Defined and checked in `src/features/messages/client.ts` (`isMessagesMockEnabled()`, line 50).
   - Tested in `src/features/messages/__tests__/client.test.ts` (lines 28-36, 94-102).
   - Documented in `MESSAGES_UI_DESIGN.md` and `memory.md`.
2. **Silent Catch-Block Fallbacks to Mock Adapter in `src/features/messages/client.ts`:**
   - `getConversations`: Lines 344-346, 364, 366. If backend returns empty array or throws, silently falls back to `messagesMockAdapter.getConversations()`.
   - `getConversation`: Lines 374-376, 385, 387. Silently falls back to `messagesMockAdapter.getConversation()`.
   - `getMessages`: Lines 488-490, 507, 509. Silently falls back to `messagesMockAdapter.getMessages()`.
   - `getUnreadCount`: Line 636-638. **Unconditionally calls `messagesMockAdapter.getUnreadCount()`** without ever querying `GET /api/v1/messages/unread-count`.
   - `getDirectory`: Lines 727-729, 745. Silently falls back to `messagesMockAdapter.getDirectory()`.
   - All mutation methods (`createConversation`, `addParticipants`, `removeParticipant`, `sendMessage`, `editMessage`, `softDeleteMessage`, `addReaction`, `removeReaction`, `markRead`, `presignAttachment`, `confirmAttachment`, `getAttachmentUrl`, `sync`, `search`): check `isMessagesMockEnabled()` at entry.

### 2.3 Tests Importing `mockAdapter.ts`
1. `src/features/messages/__tests__/f2_f3_messages.test.ts`:
   - Line 8: `import { messagesMockAdapter } from "../mockAdapter";`
   - Lines 20, 23, 26, 29, 84, 94, 107 invoke `messagesMockAdapter`.
2. `src/features/messages/__tests__/f7_entry_points.test.tsx`:
   - Line 12: `import { messagesMockAdapter, MOCK_CURRENT_USER } from "../mockAdapter";`
   - Lines 144, 161, 172 invoke `messagesMockAdapter.getDirectory`.

### 2.4 Hardcoded IDs & Fallback Strings
1. `src/features/messages/components/MessageComposer.tsx`:
   - Lines 64-65: Fallback strings `"default_tenant"` and `"default_user"` if auth user is undefined.
2. `src/features/messages/client.ts`:
   - Line 61: Fallback API URL `"http://localhost:3000"`.
3. `tests/e2e/real-backend-two-browser.mjs`:
   - Line 96: Hardcoded active site `"demo-site-001"`.

### 2.5 Disabled Flags & Features
1. **Mark-Read (`POST /conversations/:id/read`):**
   - Completely uninvoked in UI. Not attached to scrolling, tab focus, or thread selection.
2. **Background Polling:**
   - `useMessagesQueries.ts` configures `getMessagesPollingInterval()` returning `false` when tab is in background, but the foreground interval (60s connected / 15s disconnected) is acting as the primary update mechanism instead of delta sync catch-up.
3. **Draft Attachment Sending:**
   - `useSendMessage.ts` strips out `attachmentKeys` and `mentionedUserIds` from POST body due to earlier backend DTO whitelist sensitivity.

---

## 3. Contract Comparison (`MESSAGES_API.md` vs. Frontend Implementation)

| API Dimension | `backend/MESSAGES_API.md` Specification | Frontend Implementation (`src/features/messages`) | Status / Alignment Required |
| :--- | :--- | :--- | :--- |
| **Direct Conversation Creation** | `POST /conversations` with `{ type: "direct", recipientUserId: string }` in markdown docs. Backend DTO strictly requires `recipientId: string`. | `types.ts` and `client.ts` use `recipientId`. | **Aligned with Backend DTO.** Contract doc error documented in `CONTRACT_DIFFS.md`. |
| **Group Conversation Creation** | `POST /conversations` with `{ type: "group", title, participantUserIds: string[] }` in markdown docs. Backend DTO strictly requires `participantIds: string[]`. | `types.ts` and `client.ts` use `participantIds`. | **Aligned with Backend DTO.** Contract doc error documented in `CONTRACT_DIFFS.md`. |
| **Unread Count Response** | `GET /messages/unread-count` returns standard envelope with `{ data: { total: number, conversations: Array<{ conversationId: string, unreadCount: number, muted: boolean }> } }`. | `types.ts` defines `{ totalUnread: number, conversations: Record<string, number> }`. `client.ts` bypasses endpoint and calls mock. | **Contract Discrepancy.** Update `types.ts` to `{ total: number, conversations: [...] }` and connect `client.ts` to real endpoint. |
| **Delta Sync Request** | `GET /messages/sync?cursor=<opaque_cursor>&limit=<n>&conversationId=<id>`. | `client.ts` passes `?since=<cursor>`, which NestJS ignores/strips. | **Contract Discrepancy.** Update query parameter to `cursor`. |
| **Delta Sync Response** | Returns `{ data: { createdMessages, updatedMessages, deletedMessageIds: [{ id, conversationId }], readStates, conversationsUpdated, conversationsRemoved }, meta: { nextCursor, hasMore, resyncRequired } }`. | `types.ts` defines `deletedMessageIds: string[]` instead of objects, and does not have `conversationsRemoved`. | **Contract Discrepancy.** Align `types.ts` with delta sync shape. |
| **Outbound Typing Event** | Section 3.2 specifies canonical event `'typing'` with `{ conversationId, isTyping: boolean }`. Backend gateway binds `@SubscribeMessage('typing')`. | `realtime.ts` emits `'typing_start'` and `'typing_stop'`. | **Contract Discrepancy.** Gateway does not listen to `typing_start`/`stop`. Update client to emit canonical `'typing'` with `isTyping`. |
| **Inbound Typing Event** | Backend broadcasts `'typing'` with `{ conversationId, userId, userName, name, isTyping }`. | Client reads `payload.userName \|\| payload.name`. | **Aligned.** |
| **Outbox Envelope (`message.created`)** | Backend outbox publisher emits `{ id, eventType: "message.created", conversationId, message: Message }`. | Client unwraps `payload.message \|\| payload`. | **Aligned.** |
| **Subscription Denial** | Backend gateway emits `subscribe_error` with `{ conversationId, message, code }`. | Client binds `subscribe_error` and sets `isForbidden`. | **Aligned.** |
| **Edit Message Window** | 15 minutes strict. Returns `403 Forbidden` with `EDIT_WINDOW_EXPIRED`. | Client does not compute 15-minute countdown or handle `EDIT_WINDOW_EXPIRED`. | **To be implemented in F-E.** |
| **Attachment Flow** | 4-step sequence: Presign (`/messages/attachments/presign`) -> PUT to S3 -> Confirm (`/messages/attachments/confirm`) -> Send (`attachmentKeys: [key]`). Refreshed URL via `GET /messages/attachments/:id/url`. | Client has functions in `client.ts`, but composer has no file input, drag-and-drop, or send integration. | **To be implemented in F-D.** |

---

## 4. Security Items & Unrelated Files Audit

### 4.1 Security Items
1. **Direct Backend Repository Imports:**
   - `scripts/check-db.mjs` imports `PrismaClient` directly from `e:/antigravity demo/backend/node_modules/@prisma/client` and contains hardcoded database credentials:
     ```javascript
     const { PrismaClient } = require("e:/antigravity demo/backend/node_modules/@prisma/client");
     url: process.env.DATABASE_URL || "postgresql://postgres:postgres@localhost:5432/maintainflow?schema=public"
     ```
   - **Remediation:** Remove `scripts/check-db.mjs` or refactor it to communicate exclusively via authorized HTTP endpoints using environment-supplied tokens. Never import from the backend repository.
2. **JWT Secret Strings & Token Minting:**
   - Entire frontend repository was searched for JWT signing secrets (`jwt_secret`, `createHmac`, HMAC signing).
   - **Result:** 0 occurrences of JWT secrets or token-minting logic in application source code.
   - `tests/e2e/test-negative-checks.mjs` was verified to authenticate exclusively via real HTTP logins (`POST /api/v1/auth/login`) without hardcoded passwords or token minting.
3. **Credentials in Scripts:**
   - Scripts in `scripts/` (`check-messages-nav.mjs`, `test-backend-api.mjs`, `verify-f4-evidence.mjs`, etc.) have been updated to source credentials from `process.env.TEST_ADMIN_PASSWORD` or `process.env.DEMO_PASSWORD`.
   - `.env.local` contains active local test credentials and is properly excluded by `.gitignore`.

### 4.2 Unrelated Files Edited Earlier
The following files outside `src/features/messages` are currently modified in `git status`:

1. `src/features/users/components/UsersTable.tsx`:
   - **Diff:** Adds a "Message" action button in the actions column routing to `/messages?recipientUserId=${row.id}`.
   - **Status:** Unrelated feature edit. Will be reverted in Milestone F-A to maintain repository isolation, or retained only if explicitly approved as an entry point for F-G/F-F.
2. `package.json` & `pnpm-lock.yaml`:
   - **Diff:** Added `socket.io-client: "^4.8.4"` to dependencies.
   - **Justification:** Required for live WebSocket communication with backend Socket.IO `/messages` gateway.
3. Scripts:
   - `scripts/check-messages-nav.mjs`, `scripts/test-backend-api.mjs`, `scripts/verify-batch1-responsive.mjs`, `scripts/verify-calendar-live.mjs`, `scripts/verify-f2-f3-messages.mjs`, `scripts/verify-f4-evidence.mjs`, `scripts/verify-views-live.mjs`:
   - **Diff:** Replaced hardcoded credentials with environment variables (`process.env.TEST_PASSWORD || process.env.DEMO_PASSWORD`).
   - **Justification:** Security hardening required across all scripts to prevent credential exposure.

---

## 5. Phase 2 Milestone Build Plan (F-A through F-I)

Phase 2 will be executed sequentially, one milestone at a time, strictly against the real backend without mock fallbacks.

```mermaid
flowchart TD
    FA["F-A: Cleanup & Hardening\n(Purge mocks, fix event names, revert unrelated files)"] --> FB["F-B: Mark-Read & Unread System\n(Auto mark-read, /unread-count, BroadcastChannel)"]
    FB --> FC["F-C: Delta Sync Catch-Up\n(GET /messages/sync, opaque cursor, cache merge)"]
    FC --> FD["F-D: Rich Message Composer\n(Attachments, lightbox, @mentions, reply quote)"]
    FD --> FE["F-E: Message Actions\n(Reactions allowlist, 15m edit window, soft delete, copy)"]
    FE --> FF["F-F: Conversation Management\n(NewConversationDialog, info panel, search UI)"]
    FF --> FG["F-G: Entity Discussion Threads\n(Work Order, Request, Asset, Part embedded threads)"]
    FG --> FH["F-H: Responsive, A11y & Contrast\n(360-2560px, role='log', WCAG AA 8 themes)"]
    FH --> FI["F-I: Real End-to-End Suite\n(Multi-user Playwright suite against live backend)"]
```

### Detailed Milestone Scope:

* **Milestone F-A: Cleanup and Hardening**
  - Delete `src/features/messages/mockAdapter.ts`.
  - Remove `isMessagesMockEnabled()`, `NEXT_PUBLIC_MESSAGES_MOCK`, and all silent mock fallbacks from `src/features/messages/client.ts`.
  - Remove `export * from "./mockAdapter"` from `src/features/messages/index.ts`.
  - Delete `src/features/messages/__tests__/mockAdapter.test.ts`; refactor `f2_f3_messages.test.ts` and `f7_entry_points.test.tsx` to use inline test fixtures.
  - Revert unrelated edits in `src/features/users/components/UsersTable.tsx`.
  - Delete or refactor `scripts/check-db.mjs` to remove direct backend PrismaClient imports.
  - Switch outbound typing emission in `realtime.ts` to canonical `'typing'` with `{ conversationId, isTyping: true/false }` (and preserve aliases if needed).
  - Update `src/features/messages/CONTRACT_DIFFS.md`.

* **Milestone F-B: Mark-Read and Unread System**
  - Fix `types.ts` `UnreadCountsResponse` to match backend: `{ total: number, conversations: Array<{ conversationId: string, unreadCount: number, muted: boolean }> }`.
  - Wire `messagesClient.getUnreadCount()` to real `GET /api/v1/messages/unread-count`.
  - Implement `useMarkRead` mutation with monotonic forward verification.
  - Trigger `markRead` only when: thread is visible, window/tab is focused, and viewport is scrolled near bottom (debounced 500ms).
  - Implement cross-tab sync via `BroadcastChannel("maintainflow_messages")` to clear unread badges instantly across tabs.
  - Unit tests verifying mark-read monotonicity and out-of-order message arrival.

* **Milestone F-C: Delta Sync Catch-Up**
  - Update `messagesClient.sync` to send query parameter `cursor=<cursor>` (not `since`).
  - Align `DeltaSyncResponse` types (`deletedMessageIds: Array<{ id: string; conversationId: string }>`, `conversationsRemoved`).
  - Wire socket reconnect event (`onReconnect`) to trigger `GET /messages/sync` using tenant+user scoped stored cursor.
  - Reconcile delta updates into TanStack Query caches: insert new messages, update edited bodies, mark deleted messages, update participant read pointers, and reorder conversation lists.
  - Handle `resyncRequired: true` (clear cache and refetch baseline).
  - Keep cursor unchanged on empty pages. Reduce background polling to an idle safety net only.

* **Milestone F-D: Rich Message Composer**
  - Implement S3 presigned attachment pipeline in composer:
    - Step 1: `POST /messages/attachments/presign` -> receive `uploadUrl` & `key`.
    - Step 2: Binary `PUT` directly to S3/MinIO with progress tracking and abort/cancel support.
    - Step 3: `POST /messages/attachments/confirm` -> verify magic bytes.
    - Step 4: Include `attachmentKeys: [key]` in `POST /conversations/:id/messages`.
  - Client-side validation: max 50MB per file, allowed MIME types (JPEG, PNG, WebP, PDF, DOCX, XLSX, TXT).
  - Support drag-and-drop, clipboard paste of images, and mobile camera trigger (`capture="environment"`).
  - Implement @mentions autocomplete popup triggered by `@` typing against active directory.
  - Attachment lightbox modal for image and document preview, fetching fresh download URLs via `GET /messages/attachments/:id/url` upon token expiration.
  - Allow attachment-only messages (empty text body with 1+ confirmed attachments).
  - Handle HTTP 400 validation, 403 forbidden, and 429 rate limit with `Retry-After`.

* **Milestone F-E: Message Actions**
  - Add interactive action menu to `MessageBubble.tsx`:
    - **Reactions:** Emoji picker popover with allowlisted reactions (`👍`, `❤️`, `👀`, `🎉`, `🔧`, `✅`). Optimistic toggle via `PUT /conversations/:id/messages/:id/reactions` and `DELETE /reactions/:emoji`.
    - **Edit:** Inline editing mode available within 15 minutes of message creation for message author. Live countdown display; graceful handling of `403 EDIT_WINDOW_EXPIRED`.
    - **Delete:** Soft-delete modal for message author or users with `messages.moderate` permission (`DELETE /conversations/:id/messages/:id`). Renders `"[This message was deleted]"` placeholder.
    - **Copy:** Copy message body to clipboard with toast notification.
  - Permission-aware menu rendering (hide edit/delete for non-owners without moderator permissions).

* **Milestone F-F: Conversation Management**
  - Expand `NewMessageDialog.tsx` into unified `NewConversationDialog`:
    - Direct 1:1 chat mode with keyset directory picker.
    - Group channel mode with title input (1-80 chars) and participant chips.
    - Entity discussion mode linking to Work Order, Request, or Asset.
  - Implement `ConversationInfoPanel`:
    - Slide-out sheet/drawer displaying member roster with online status, shared files/attachments list, and conversation metadata.
    - Channel actions: Mute conversation (`PUT /conversations/:id/mute`), Leave channel (`DELETE /participants/me`), Archive channel (`POST /conversations/:id/archive`).
  - Search UI:
    - Search input querying `GET /messages/search?q=...`.
    - Safely render `<mark>` matched snippets without `dangerouslySetInnerHTML` (split and render React nodes).
  - Star / unstar conversation toggle.

* **Milestone F-G: Entity Discussion Threads**
  - Implement `EntityThreadPanel` reusable component.
  - Embed `EntityThreadPanel` on:
    - Work Order detail page (`src/app/(app)/work-orders/...`).
    - Work Request detail page (`src/app/(app)/requests/...`).
    - Asset detail page (`src/app/(app)/assets/...`).
    - Part detail page (if route exists).
  - Race-safe get-or-create thread flow (`POST /conversations` with `type: "entity"` returning 201 or 200).
  - Viewer "Follow / Join Discussion" action.
  - Render system messages (`sender: null`) cleanly for status transitions.
  - Deep-link support via `?messageId=` with "Message not found in recent history — load older" fallback.
  - Quick link to open thread in main `/messages` inbox.

* **Milestone F-H: Responsive, Accessibility & Theme Contrast**
  - Test and refine layout across full viewport spectrum: 360px, 390px, 768px, 1024px, 1440px, 2560px.
  - Mobile virtual keyboard open state at 390px using `dvh` and visualViewport resize handling.
  - Accessibility: `role="log"` with `aria-live="polite"` on message feed, full keyboard navigation (Tab, Arrow keys, Esc), screen reader announcements.
  - Design tokens only (zero raw hex). Validate WCAG AA 4.5:1 contrast across light, dark, and all 8 themes (Default, Zinc, Slate, Stone, Neutral, Forest, Rose, Graphite).

* **Milestone F-I: Real End-to-End Test Suite**
  - Playwright test suite running two real browser contexts (`demo-admin-001` and `demo-tech-001`) against live NestJS backend:
    - Realtime message send, receive, edit, soft-delete, and emoji reaction.
    - Attachment upload, download, and lightbox preview.
    - Typing indicator broadcast and auto-dismissal.
    - Unread badge increment and monotonic clearing across multiple browser tabs.
    - 60-second offline simulation followed by reconnection and delta sync catch-up.
    - Suspended user active access revocation (`auth.revoked`).
    - Expired token renewal via `auth.expiring` -> `POST /api/v1/auth/refresh` -> `reauth`.
    - Non-participant subscription denial (`subscribe_error`).
    - 10,000-message real-layout virtualization DOM row count verification (strictly < 80 rows).
  - Capture visual proof screenshots and compile test report.

---

## 6. Current Verification State (Phase 1 Baseline)

- **Unit Test Suite:** `vitest run` — **34 test files passed (34), 204 tests passed (204)**.
- **TypeScript Strict Compilation:** `npx tsc --noEmit` — **0 errors (PASS across entire project)**.
- **ESLint Scoped to Messages:** `npx eslint src/features/messages` — **0 errors, 0 warnings (100% clean)**.
- **ESLint Repository-Wide:** 44 problems (3 errors in auth/settings, 41 warnings across unrelated features, **0 in messages**).
- **Backend Service Status:** NestJS API (port 3000) and Socket.IO `/messages` gateway verified active and reachable.
- **Code Changes in Phase 1:** **0 application code files modified.** (Audit and documentation only).


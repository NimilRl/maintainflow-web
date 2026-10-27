# MaintainFlow CMMS — Messages Feature UI Design & Architecture (Phase 1 Approved)

> **Document Status:** Approved with Amendments (2026-10-26) — Currently Building Milestone F1  
> **Backend Contract Target:** `MESSAGES_API.md` v1.1.1 + Backend Clarifications (Strict Adherence)  
> **Scope:** Full responsive Messages UI, Direct Messages, Group Channels, Embedded Entity Threads, Realtime Socket.IO, Delta Sync, and Touch-Friendly Design across 8 Themes + Dark Mode.

---

## Approved Design Amendments & Backend Clarifications

### Amendments Incorporated:
1. **Multi-tenant / Multi-user Storage Scoping & Cache Invalidation:**
   - Scope all `localStorage` drafts (`maintainflow:draft:{tenantId}:{userId}:{conversationId}`) and sync cursor (`maintainflow:messages:cursor:{tenantId}:{userId}`) by `tenantId + userId`.
   - Clear drafts, sync cursor, and messages TanStack Query cache on user logout, on HTTP 403 Forbidden responses, and on receipt of the `auth.revoked` socket event.
2. **Realtime & Sync Types Expansion (Milestone F1):**
   - Socket client & server types explicitly include:
     - Outbound server event: `auth.revoked` (`{ reason: string }`).
     - Inbound client emit: `reauth` (`{ token: string }`).
     - Inbound client emit: `presence_ping` (`{ isTyping?: boolean }`).
     - Outbound server event: `conversation.updated` (`ConversationSummary`).
     - Outbound server event: `unread.updated` (`{ totalUnreadCount: number }`).
     - Outbound server event: `message.reaction` (`{ messageId: string, reaction: string, userId: string, action: "added" | "removed" }`).
   - Sync response type includes: `resyncRequired: boolean` and `hasMore: boolean`.
3. **Optimistic Message Ordering:**
   - Optimistic pending messages sort strictly *after* confirmed messages in the timeline until the server echo arrives with a monotonic sequence/timestamp.
   - Once confirmed, messages strictly order by server data (`createdAt`).
4. **Deep Link Fallback (`?messageId=`):**
   - If a requested `messageId` is not present within loaded pages, render a non-intrusive banner: *"Message not found in recent history. Load older messages"*, providing a "Load older" action. Do NOT invent a custom single-message fetch endpoint.
5. **EntityThreadPanel Follow/Join Behavior:**
   - Users with entity read access who are not yet participants in the thread see a prominent "Follow / Join Thread" action.
   - Composer clearly indicates: *"Posting a message will join you to this discussion."*
6. **Configurable WebSocket Endpoint:**
   - WebSocket URL resolved dynamically from `process.env.NEXT_PUBLIC_MESSAGES_WS_URL` with fallback to `http://localhost:3000/messages` (no hardcoded hosts).
7. **Architecture Rule (Deferred):**
   - One Socket.IO connection per browser tab for MVP (shared worker deferred).

### Backend Contract Clarifications & Answers:
- **Reaction Emoji Allowlist:** UTF-8 emoji strings strictly constrained to: `👍`, `❤️`, `👀`, `🎉`, `🔧`, `✅`.
- **`POST /conversations` Participant Enrichment:** If backend v1.1.1 returns minimal participants (`[{ userId, role }]`), client will gracefully re-fetch `GET /conversations/:id` post-creation, and we document this as a contract gap.
- **Entity Thread Access:** Any user with read permission on an entity (Work Order, Request, Asset) is authorized to create or open its discussion thread.

---

## Step A: Frontend Codebase Audit

### 1. Conventions, Architecture & Layering
- **Feature Structure:** Modular features reside in `src/features/<feature-name>/`.
  - Typical directory layout:
    - `types.ts` — TypeScript interfaces, enums, DTOs matching backend contract.
    - `keys.ts` — React Query key factory ensuring strict cache isolation and invalidation.
    - `client.ts` — API client module using authenticated `fetch` with `Authorization: Bearer <token>` and `X-Site-Id: <siteId>`.
    - `hooks/` — Custom hooks wrapping TanStack Query (`useQuery`, `useInfiniteQuery`, `useMutation`).
    - `components/` — Modular, single-responsibility UI components (strictly `<200 lines/file`).
    - `index.ts` — Clean public feature barrel export.
- **Routing:** Next.js App Router under `src/app/(app)/`.
  - Main inbox route: `src/app/(app)/messages/page.tsx`.
  - Direct thread deep-link: `src/app/(app)/messages/[id]/page.tsx` (for mobile stack navigation) or master-detail route handling on desktop.
- **Data Fetching Layer:** `@tanstack/react-query` v5.
  - Baseline list queries with cursor-based pagination via `useInfiniteQuery`.
  - Direct REST fetch wrapped with `unwrapData` / `handleApiError`.
  - Central `QueryClientProvider` already mounted in `src/components/providers/QueryProvider.tsx`.
- **Global & Client State Management:** `zustand` v5.
  - `src/stores/authStore.ts`: User profile, token, roles.
  - `src/stores/siteStore.ts`: Facility scoping (`activeSiteId`, `sites`).
  - `src/stores/uiStore.ts`: Responsive states (`sidebarCollapsed`, `mobileNavOpen`, view toggles).
- **Forms & Validation:** `react-hook-form` v7 with `@hookform/resolvers/zod` and `zod` v4.
- **Toast & Feedback Notifications:** `sonner` via `toast.success()`, `toast.error()`.

### 2. Shared Components: Reuse & Gaps
| Shared Component | Source Path | Reusable For Messages | Gaps to Fill for Messages |
|---|---|---|---|
| **Avatar** | `src/components/ui/avatar.tsx` | User initials fallback, avatar image, online indicator dot placement | Add `PresenceDot` indicator ring/badge slot |
| **Badge** | `src/components/ui/badge.tsx` | Unread count badge (`UnreadBadge`), thread status chip | Provide pill badge variant (`rounded-full px-1.5 min-w-[20px] text-[10px]`) |
| **EmptyState** | `src/components/shared/EmptyState.tsx` | "No conversations yet", "Select a conversation to start chatting", "No search results" | None (fits Industrial Precision dashed-card pattern) |
| **Dialog** | `src/components/ui/dialog.tsx` | "New Conversation Dialog", member picker, media viewer | Needs responsive sheet/dialog behavior for mobile (<640px) |
| **Toolbar & SearchInput** | `src/components/shared/` | Conversation list search filter by keyword or type | Adapt for inline conversation list header |
| **DropdownMenu** | `src/components/ui/dropdown-menu.tsx` | Message action menu (Edit, Delete, Copy, Reply, Star, Mute) | None (Base UI DropdownMenu ready) |
| **Skeleton** | `src/components/ui/skeleton.tsx` | Conversation row shimmer, message thread loading skeleton | Create `ConversationItemSkeleton` and `MessageBubbleSkeleton` |
| **ScrollArea** | `src/components/ui/scroll-area.tsx` | Conversation sidebar list | Message thread requires virtualized scroll container for 10,000+ messages |

### 3. Sidebar "Messages" Item Activation & Unread Badge
- **Current State:** Located in `src/components/layout/navConfig.ts` under `section: "work"` with `id: "messages"`, `icon: MessageSquare`, `status: "soon"`.
- **Activation:**
  1. Change `status: "soon"` to `status: "live"`.
  2. Extend `NavItemConfig` and `NavItemRow` to support dynamic badge counts:
     ```tsx
     // In NavItemRow:
     {badgeCount !== undefined && badgeCount > 0 && (
       <span className="ml-auto flex items-center justify-center min-w-[18px] h-[18px] px-1 text-[10px] font-bold rounded-full bg-primary text-primary-foreground">
         {badgeCount > 99 ? "99+" : badgeCount}
       </span>
     )}
     ```
  3. Wire dynamic badge count from `useMessagesUnreadCount()`.

### 4. Realtime & WebSocket Connection Sharing
- **Current Notifications Bell:** `src/features/notifications/` currently uses REST polling with `useNotifications()` and manual cache invalidation.
- **WebSocket Protocol:** `MESSAGES_API.md` establishes a dedicated Socket.IO namespace `/messages` with JWT authentication in the handshake.
- **Unified Realtime Client:** Create a singleton `MessagesSocketManager` that:
  - Establishes one authenticated socket connection per session.
  - Subscribes to the user's private room (`conversation.updated`, `unread.updated`, `auth.revoked`).
  - Automatically pushes unread count updates to both the sidebar "Messages" badge and top bar notification indicators.
  - Handles reconnection with token refresh (`socket.emit("reauth", { token })`).

### 5. Theme Token Discipline Across 8 Themes + Dark Mode
Message bubbles must strictly adhere to semantic CSS variables:
- **Outgoing (Self) Message Bubbles:**
  - Background: `var(--primary)`
  - Text: `var(--primary-foreground)`
  - Timestamps & status icons: `rgba(255, 255, 255, 0.75)` (or `var(--primary-foreground)/75`)
- **Incoming (Other) Message Bubbles:**
  - Background: `var(--card)`
  - Border: `1px solid var(--border)`
  - Text: `var(--card-foreground)`
  - Sender name: `var(--foreground) font-semibold`
  - Timestamps: `var(--muted-foreground)`
- **System Event Messages:**
  - Background: `var(--muted)/40`
  - Border: `1px dashed var(--border)`
  - Text: `var(--muted-foreground) italic text-xs`
- **Active Conversation Item in List:**
  - Background: `var(--accent)`
  - Left border indicator: `3px solid var(--primary)`
- **Result:** 100% theme fidelity across Warm Paper, Ocean, Graphite, Forest, Indigo, Slate, Burgundy, Light, and Dark Mode without a single hardcoded hex value.

---

## Step B: MESSAGES_UI_DESIGN.md

### 1. Information Architecture and Routes

```mermaid
graph TD
    A[App Navigation / Sidebar] -->|Clicks Messages| B["/messages (Inbox)"]
    B -->|Desktop >=1024px| C[Two-Pane Layout: List 340px | Active Thread]
    B -->|Mobile <768px| D[Conversation List Screen]
    D -->|Taps Conversation| E["/messages/[conversationId] (Thread Screen)"]
    E -->|Taps Back Button| D
    
    F[Work Order Detail /requests /assets] -->|Discussion Tab| G[Embedded EntityThreadPanel]
    G -->|Taps Pop-out| E
    
    H[Top Bar Notification Bell] -->|Unread Message Click| E
    I[Direct URL / Deep Link] -->|Open specific thread| E
```

- **Routes:**
  - `/messages` — Conversation inbox. On desktop (`≥1024px`), defaults to selecting the top conversation or shows an empty placeholder. On mobile (`<768px`), displays the full-screen conversation list.
  - `/messages/[conversationId]` — Dedicated thread view. On mobile (`<768px`), renders full-screen thread with top back button. On desktop (`≥1024px`), keeps left conversation list visible.
- **Embedded Entity Threads:**
  - `<EntityThreadPanel entityType="work_order" entityId={workOrderId} />`
  - Reusable discussion panel embedded within tabs on Work Order, Maintenance Plan, Request, and Asset detail pages.
- **Deep Links & Notification Clicks:**
  - URL pattern: `/messages/[conversationId]?messageId=[messageId]`.
  - When opened via deep-link, highlights and scrolls directly to the targeted message.

---

### 2. Layout per Breakpoint

The layout adheres to the project's mobile-first breakpoint tokens:
- `base: 0–639px` (Phone)
- `sm: 640–767px` (Large phone / landscape)
- `md: 768–1023px` (Tablet portrait)
- `lg: 1024–1279px` (Tablet landscape / small laptop)
- `xl: 1280–1535px` (Standard desktop)
- `2xl: ≥1536px` (Ultra-wide / 2K / 4K)

#### A. Desktop (≥1024px) — Two-Pane / Three-Pane Layout
```
+-----------------------------------------------------------------------------------------------+
| Topbar (Facility Selector | Theme Switcher | Search | Notifications | Avatar)                |
+---------+--------------------+-------------------------------------------+--------------------+
| Sidebar | Conversations (340px) | Active Thread View                      | Info Panel (280px) |
|         | [Search / Filters] | Header: Jane Doe (Online)        [Actions]| (xl: >=1280px)     |
| [Work]  | +----------------+ |-------------------------------------------| Members (4)        |
| [Orders]| * Jane Doe (2)   | Jane: Parts arrived at dock 3.    10:42 AM| Pinned Files       |
| [Plans] | * Night Shift (0)| You:  Inspecting hydraulic line.  10:44 AM| Shared Media       |
| [Msgs*] | * WO-1049 (1)    | Jane: @Alex please sign manifest. 10:45 AM| Mute Notifications |
|         |                  |-------------------------------------------| Leave Channel      |
| [Admin] |                  | Composer: Type a message... [@][+][Send]  |                    |
+---------+--------------------+-------------------------------------------+--------------------+
```

#### B. Tablet Portrait (768px – 1023px) — Compact Two-Pane Layout
```
+---------------------------------------------------------------------------------------+
| Topbar (Hamburger | Logo | Search | Notifications | Avatar)                          |
+------------------------------+--------------------------------------------------------+
| Conversations (280px)        | Active Thread View                                     |
| [Search Conversations]       | Header: Jane Doe (Online)                     [Actions]|
|------------------------------|--------------------------------------------------------|
| * Jane Doe (2)      10:45 AM | Jane: Parts arrived at dock 3.                10:42 AM |
| * Night Shift (0)   09:30 AM | You:  Inspecting hydraulic line.              10:44 AM |
| * WO-1049 (1)       Yesterday| Jane: @Alex please sign manifest.             10:45 AM |
|                              |--------------------------------------------------------|
|                              | Composer: Type a message...          [@] [+] [ Send ]  |
+------------------------------+--------------------------------------------------------+
```

#### C. Phone Portrait (<768px) — Stack Navigation (Route-Based)
```
Screen 1: /messages (List View)           Screen 2: /messages/[id] (Thread View)
+---------------------------------------+ +---------------------------------------+
| [=] MaintainFlow    [Q] [Bell] [Avatar]| | [<] Jane Doe (Online)              [.]|
+---------------------------------------+ +---------------------------------------+
| Messages              [+ New Message] | | Jane Doe                              |
| [Search conversations...            ] | | Parts arrived at dock 3.     10:42 AM |
| [ All ] [ Direct ] [ Channels ] [ WO ]| |                                       |
|---------------------------------------| |                               You     |
| (Avatar) Jane Doe            10:45 AM | |          Inspecting line.    10:44 AM |
|          @Alex please sign...  (2)    | |                                       |
|---------------------------------------| | Jane Doe                              |
| (Avatar) Night Shift Mech.   09:30 AM | | @Alex please sign manifest.  10:45 AM |
|          Press #4 test complete       | |---------------------------------------|
|---------------------------------------| | [+][@] Type a message...     [ Send ] |
| (Avatar) Thread: WO-1049     Yesterday| | [ Home Indicator safe-area-inset-pb ] |
+---------------------------------------+ +---------------------------------------+
```

---

### 3. Component Tree and File Plan

All components will be created under `src/features/messages/`:

```
src/features/messages/
├── types.ts                      # Strict TypeScript interfaces matching MESSAGES_API.md v1.1.1
├── keys.ts                       # React Query key factory
├── client.ts                     # Real API client (REST calls + Auth & Site headers)
├── mockAdapter.ts                # Realistic in-memory mock adapter (switched via NEXT_PUBLIC_MESSAGES_MOCK)
├── socketClient.ts               # Socket.IO connection manager & event dispatcher
├── index.ts                      # Public feature barrel exports
├── hooks/
│   ├── useConversationsList.ts   # Infinite query for conversation inbox
│   ├── useConversationDetail.ts # Single conversation metadata & roster
│   ├── useMessagesThread.ts      # Keyset/cursor infinite message history query
│   ├── useSendMessage.ts         # Optimistic send mutation with retry logic
│   ├── useMessageActions.ts      # Edit, delete, and reaction mutations
│   ├── useAttachmentsUpload.ts   # S3 Presign -> Direct PUT -> Confirm pipeline
│   ├── useMessagesRealtime.ts    # WebSocket hook syncing thread events
│   ├── useUnreadManager.ts       # Debounced mark-read & cross-tab sync
│   └── useMessagesSearch.ts      # Server-side message search hook
└── components/
    ├── MessagesShell.tsx         # Responsive container managing list/thread views
    ├── ConversationList.tsx      # Filterable conversation inbox list
    ├── ConversationItem.tsx      # Single conversation row with unread badge & snippet
    ├── ThreadView.tsx            # Full active conversation thread container
    ├── ThreadHeader.tsx          # Participant/channel info & actions menu
    ├── MessageList.tsx           # Virtualized scrolling container with sticky date headers
    ├── MessageBubble.tsx         # Message renderer (text, sender, attachments, reactions, edits)
    ├── SystemMessageBubble.tsx   # Special system event renderer (sender: null)
    ├── DateDivider.tsx           # "Today", "Yesterday", or formatted calendar date divider
    ├── Composer.tsx              # Input box with draft persistence, hotkeys, and actions
    ├── MentionPicker.tsx         # Floating @mention autocomplete popover
    ├── AttachmentPreview.tsx     # Thumbnail bar of pending/uploaded attachments
    ├── AttachmentLightbox.tsx    # Full-screen image/PDF viewer
    ├── ReactionPicker.tsx        # Emoji reaction bar (thumbs-up, heart, check, wrench, etc.)
    ├── TypingIndicator.tsx       # Subtle "Jane Doe is typing..." indicator
    ├── PresenceDot.tsx           # Green/gray online status badge
    ├── NewConversationDialog.tsx # Modal to start 1:1, Group channel, or WO Thread
    ├── ConversationInfoPanel.tsx # Collapsible desktop right sidebar (members, media)
    ├── EntityThreadPanel.tsx     # Embedded discussion panel for Work Order / Asset pages
    └── UnreadBadge.tsx           # Standardized unread count badge
```

#### Detailed Responsibilities & Props:
1. `ConversationList.tsx`
   - **Props:** `activeConversationId: string | null`, `onSelect: (id: string) => void`, `className?: string`.
   - **Responsibility:** Search input, type filter pills (`all`, `direct`, `group`, `entity`), virtualized conversation rows, empty state.
2. `ConversationItem.tsx`
   - **Props:** `conversation: ConversationSummary`, `isActive: boolean`, `onSelect: () => void`.
   - **Responsibility:** Avatar with `PresenceDot`, Title, Last message snippet with sender name, relative timestamp, unread badge pill.
3. `ThreadView.tsx`
   - **Props:** `conversationId: string`, `onBack?: () => void`, `onToggleInfo?: () => void`.
   - **Responsibility:** Houses `ThreadHeader`, `MessageList`, `TypingIndicator`, and `Composer`.
4. `MessageList.tsx`
   - **Props:** `messages: Message[]`, `hasMoreOlder: boolean`, `onLoadOlder: () => void`, `isLoadingOlder: boolean`.
   - **Responsibility:** Reverse-direction virtualized list, keeps scroll position on prepending older records, handles auto-scroll to bottom.
5. `MessageBubble.tsx`
   - **Props:** `message: Message`, `isSelf: boolean`, `isGroupStart: boolean`, `onReply: () => void`, `onReact: (emoji: string) => void`.
   - **Responsibility:** Renders bubble with theme tokens, markdown-safe text formatting, attachment previews, reactions chips, edit/delete indicators, delivery status icon.
6. `Composer.tsx`
   - **Props:** `conversationId: string`, `onSend: (payload: SendMessagePayload) => Promise<void>`, `disabled?: boolean`.
   - **Responsibility:** Auto-growing textarea, `Enter` to send, `Shift+Enter` for newline, draft persistence in localStorage, attachment dropzone & file picker, `@mention` trigger.
7. `EntityThreadPanel.tsx`
   - **Props:** `entityType: "work_order" | "request" | "asset"`, `entityId: string`, `entityTitle: string`.
   - **Responsibility:** Auto-finds or creates thread via race-safe `POST /conversations`, renders compact embedded chat widget inside entity detail pages.

---

### 4. State and Data Architecture

```mermaid
graph TD
    subgraph Server State [TanStack Query Cache]
        CQ["['messages', 'conversations']"]
        MQ["['messages', 'thread', conversationId]"]
        UQ["['messages', 'unread-count']"]
    end

    subgraph Realtime State [Socket.IO Manager]
        SM[Socket Connection /messages]
        EV1[message.created] -->|Append| MQ
        EV2[message.updated] -->|Patch| MQ
        EV3[message.deleted] -->|Soft Delete| MQ
        EV4[conversation.updated] -->|Re-order| CQ
        EV5[unread.updated] -->|Set Count| UQ
    end

    subgraph Local UI State [Zustand + React State]
        DS[Draft Messages per Conv]
        TY[Typing Users Map]
        SC[Scroll Anchors & Read Pointers]
    end
```

#### A. Query Key Factory (`keys.ts`)
```typescript
export const messagesKeys = {
  all: ["messages"] as const,
  conversations: (filters?: { type?: string; siteId?: string }) =>
    [...messagesKeys.all, "conversations", filters] as const,
  conversation: (id: string) =>
    [...messagesKeys.all, "conversation", id] as const,
  thread: (conversationId: string) =>
    [...messagesKeys.all, "thread", conversationId] as const,
  unreadCount: () =>
    [...messagesKeys.all, "unread-count"] as const,
  search: (query: string, conversationId?: string) =>
    [...messagesKeys.all, "search", query, conversationId] as const,
  sync: () =>
    [...messagesKeys.all, "sync"] as const,
};
```

#### B. Optimistic Send Pipeline & Zero Duplication
1. Client generates UUID v4 `clientMessageId`.
2. Construct temporary optimistic `Message` object:
   - `id: "optimistic-" + clientMessageId`
   - `clientMessageId`
   - `status: "sending"`
   - `createdAt: new Date().toISOString()`
3. Prepend/append to local TanStack Query cache `['messages', 'thread', conversationId]`.
4. Trigger `POST /conversations/:id/messages`.
5. On HTTP 201/200: Server returns authentic record with database `id`. Replace optimistic message in cache matching `clientMessageId`.
6. Socket broadcast `message.created`: Incoming socket event checks if message with `clientMessageId` or `id` already exists in cache. If found, deduplicates and skips re-insertion.
7. On HTTP Error: Update optimistic item to `status: "failed"` with a "Tap to retry" button.

#### C. Realtime Connection, Reconnect & Delta Catch-Up
- **Shared Connection:** `MessagesSocketManager` connects on mount of authenticated AppShell.
- **Heartbeat:** Sends `presence_ping` every 30 seconds.
- **Background Pause:** Disables heartbeats when tab is hidden (`document.visibilityState === 'hidden'`).
- **Auto-Reconnect & Catch-up (`GET /messages/sync?since=<cursor>`):**
  - Upon reconnection after disconnect, client holds the latest `change_seq` cursor token in localStorage.
  - Client issues `GET /api/v1/messages/sync?since=<cursor>`.
  - Merges `createdMessages`, `updatedMessages`, `deletedMessageIds`, and `readStates` directly into the query cache.
  - If `meta.resyncRequired: true` (retention expired >30 days), clears local message cache and issues full baseline queries.

#### D. Monotonic Unread Tracking & Cross-Tab Sync
- **Mark Read Condition:** Only fires `POST /conversations/:id/read` with `{ messageId }` when:
  1. Window/tab is currently focused and active.
  2. The thread is visible on screen.
  3. The user has scrolled within 100px of the bottom (or target message is within viewport via `IntersectionObserver`).
- **Debounced:** Debounced at 500ms to avoid flooding the backend during rapid scrolling.
- **Cross-Tab Sync:** Uses standard `BroadcastChannel("mf_messages_sync")` so marking a message read in Tab A immediately clears unread badges in Tab B without network roundtrips.

---

### 5. UX Details

1. **Scroll Management:**
   - On thread load: Automatically scrolls to the bottom (`scrollIntoView`).
   - If user is looking at older history and a new message arrives: Does **not** yank the viewport down; instead displays a floating `"New messages ↓"` pill button with avatar preview. Clicking it scrolls to the latest message.
   - When loading older messages (`direction=before`): Measures previous scroll height and restores the scroll offset smoothly without a visual jump.
2. **Message Grouping & Timestamps:**
   - Messages sent by the same sender within **5 minutes** collapse into a single visual cluster (sender name and avatar only display on the first message).
   - Sticky date dividers (`Today`, `Yesterday`, or formatted date like `Oct 24, 2026`) appear between calendar days.
   - Exact timestamps formatted in user's localized timezone (e.g. `10:45 AM`), with full timestamp tooltip on hover/press.
3. **Composer Capabilities:**
   - Desktop: `Enter` sends message; `Shift+Enter` creates a newline.
   - Touch devices: Dedicated send icon button with minimum 44x44px tap target.
   - Unsent drafts are saved per `conversationId` in localStorage and restored if the user switches channels.
   - Character limit counter displayed when nearing maximum length.
4. **Attachments Pipeline:**
   - Supported types: Images (`image/png`, `image/jpeg`, `image/webp`), Documents (`application/pdf`, `text/plain`), Spreadsheets (`.xlsx`, `.csv`).
   - Maximum size: 50MB (matching API limit).
   - Drag-and-drop onto thread or composer, paste images directly from clipboard (`Ctrl+V` / `Cmd+V`), file selector button, camera input on mobile (`capture="environment"`).
   - Shows progress bar during upload with an "X" cancel button.
5. **Soft-Deleted & Edited Presentation:**
   - Deleted messages display as: `[This message was deleted]` in `italic text-muted-foreground` with all attachments and reaction buttons removed.
   - Edited messages display an `(edited)` indicator with tooltip showing the edit timestamp.

---

### 6. Permissions & Role-Aware Access Control

The UI inspects user roles and permissions from `useAuthStore()`:
- `messages.send`: If lacking, composer is replaced with a locked message: *"You do not have permission to send messages in this channel."*
- `messages.manage_channels`: Only owners, admins, and managers can create group channels or manage channel participant rosters (`POST/DELETE /conversations/:id/participants`).
- `messages.moderate`: Users with moderation permissions can delete any message. Standard users can only delete or edit their own messages (edit window strictly limited to 15 minutes per API contract).

---

### 7. Accessibility and Performance

1. **Accessibility (WCAG 2.1 AA & Industrial Precision):**
   - Thread list styled with `role="log"` and `aria-live="polite"` so screen readers announce incoming messages unobtrusively.
   - Full keyboard navigation: `Up/Down` arrow keys navigate conversation list; `Esc` clears search or closes modal dialogs.
   - Visible high-contrast focus rings (`outline-ring/50`) on all interactive buttons, pills, and inputs.
   - 4.5:1 minimum contrast ratio verified across all 8 theme palettes.
2. **Performance with 10,000+ Messages:**
   - Message list virtualized using sliding window rendering (only messages within viewport + 5 buffer rows are in the DOM).
   - Attachment images use explicit `aspect-ratio` containers to eliminate cumulative layout shift (CLS: 0).
   - Memoized message rows (`React.memo`) with custom comparison preventing unneeded re-renders when other messages update.
3. **Touch Targets & Mobile Safety:**
   - Minimum 44x44px touch targets on all mobile buttons (`@media (pointer: coarse)`).
   - 16px input font size to eliminate iOS Safari viewport auto-zoom.
   - Viewport containers use `100dvh` (`h-dvh`) and safe-area insets (`safe-pb`, `safe-pl`).
   - Respects `prefers-reduced-motion` for all drawer and message transition animations.

---

### 8. Architectural Decision Log

| Decision | Selected Approach | Considered Alternatives | Justification |
|---|---|---|---|
| **Realtime Connection** | Native Socket.IO client v4 (`socket.io-client`) | SSE, Long polling, REST polling | Backend specifically specifies Socket.IO namespace `/messages` with bidirectional events (`typing`, `presence`, `reactions`). |
| **List Virtualization** | Windowed DOM virtualization | Plain DOM rendering | Enterprise threads with 10k+ maintenance logs will freeze mobile and tablet browsers without DOM virtualization. |
| **State Separation** | TanStack Query for server state + Zustand for client UI state | Redux, pure useState | TanStack Query provides instant cursor pagination caching, background refetching, and optimistic mutations out of the box. |
| **Offline & Reconnect** | Monotonic delta sync (`GET /messages/sync?since=<cursor>`) | Re-fetching all active threads | Minimizes payload size and battery drain on mobile networks; server provides atomic sequence guarantee. |
| **Mock Adapter** | Typed in-memory mock adapter toggleable via `NEXT_PUBLIC_MESSAGES_MOCK` | MSW (Mock Service Worker) | Allows instant frontend development and automated testing even before backend services are spun up, with zero service-worker setup friction. |

---

## Step C: Milestone Implementation Plan

The Messages feature is structured into 9 sequential, testable milestones. **In accordance with run instructions, only Milestone F1 will be implemented first upon approval.**

```mermaid
gantt
    title MaintainFlow Messages Implementation Roadmap
    dateFormat  YYYY-MM-DD
    section Phase 1
    Audit & Design Document           :done, 2026-10-26, 1d
    section Phase 2 (Build)
    F1: API Client, Types & Mock Adapter :active, 2026-10-27, 1d
    F2: Enable Nav, Routes & Shell     :2026-10-28, 1d
    F3: Thread View & Virtualized List :2026-10-29, 1d
    F4: Composer & Optimistic Send     :2026-10-30, 1d
    F5: Realtime Socket & Delta Sync   :2026-10-31, 1d
    F6: Attachments, Mentions, Reactions:2026-11-01, 1d
    F7: New Conversation & Info Panel  :2026-11-02, 1d
    F8: Embedded Entity Thread Panel   :2026-11-03, 1d
    F9: Responsive, A11y & E2E Testing :2026-11-04, 1d
```

### Detailed Milestone Breakdown:

#### Milestone F1: Core Contracts, Types, API Client & Mock Adapter
- **Deliverables:**
  - `src/features/messages/types.ts`: Exhaustive TypeScript types generated from `MESSAGES_API.md` v1.1.1 (Conversations, Messages, Attachments, Reactions, Sync envelopes, Socket payloads).
  - `src/features/messages/keys.ts`: Query key factory (`messagesKeys`).
  - `src/features/messages/client.ts`: REST API client implementation with bearer token, site scoping, and standard error handling.
  - `src/features/messages/mockAdapter.ts`: Complete in-memory mock data adapter with seed conversations (Direct, Group, Entity thread) and messages, toggleable with `NEXT_PUBLIC_MESSAGES_MOCK=true`.
  - `src/features/messages/index.ts`: Barrel export.
- **Verification:** `npx tsc --noEmit` (0 errors), unit tests validating client and mock adapter responses.

#### Milestone F2: Navigation, Routes & Inbox Shell
- Enable "Messages" item in `src/components/layout/navConfig.ts` (`status: "live"`).
- Implement responsive two-pane `MessagesShell` in `src/app/(app)/messages/page.tsx`.
- Create `ConversationList` and `ConversationItem` with unread badges, timestamps, and active state.

#### Milestone F3: Thread View & Message History
- Implement `ThreadView` and `ThreadHeader`.
- Implement virtualized `MessageList` with cursor pagination (`direction=before`).
- Render `MessageBubble`, `SystemMessageBubble`, and sticky `DateDivider`.

#### Milestone F4: Composer & Optimistic Sending
- Implement `Composer` with auto-expanding textarea, draft persistence in localStorage, keyboard shortcuts.
- Implement `useSendMessage` optimistic mutation with client UUID deduplication and retry button on failure.

#### Milestone F5: Realtime Socket.IO & Delta Sync
- Install `socket.io-client`.
- Implement `socketClient.ts` with connection lifecycle, heartbeats, and room subscription.
- Wire `message.created`, `message.updated`, `message.deleted`, `read.updated`, `typing`, and `presence` into TanStack Query cache.
- Implement reconnect catch-up using `GET /messages/sync?since=<cursor>`.

#### Milestone F6: Attachments, Mentions & Reactions
- S3 presign -> direct upload -> confirmation pipeline (`POST /messages/attachments/presign`).
- Floating `@mention` user autocomplete popover.
- Emoji reaction picker and toggle actions (`PUT/DELETE /reactions`).
- Message edit (15-min window) and soft-delete.

#### Milestone F7: New Conversation Dialog & Channel Info
- Implement `NewConversationDialog` with 3 modes: Direct 1:1, Group Channel, Entity Thread.
- Implement collapsible right-side `ConversationInfoPanel` on desktop (`≥1280px`).

#### Milestone F8: Embedded Entity Thread Widget
- Implement `EntityThreadPanel` embedded into Work Order, Request, and Asset detail pages.
- Handle automatic conversation provisioning and direct linking to main inbox.

#### Milestone F9: Responsive Polish, A11y & E2E Validation
- Multi-device responsive verification (`360px`, `390px`, `768px`, `1024px`, `1440px`, `2560px`).
- Mobile virtual keyboard testing with pinned composer (`100dvh` + `safe-pb`).
- Screen reader accessibility audit (`role="log"`, focus trap).

---

## Contract Questions & Clarifications for Backend Team (Resolved)

1. **Emoji Reaction String Format:** **[RESOLVED]** Reactions are UTF-8 emoji strings from an explicit allowlist: `👍`, `❤️`, `👀`, `🎉`, `🔧`, `✅`.
2. **Participant User Metadata on `POST /conversations`:** **[RESOLVED WITH GAP NOTE]** Backend contract intends `POST /conversations` to return enriched participants (`firstName`, `lastName`, `avatarUrl`). If backend v1.1.1 returns only `{ userId, role }`, the frontend client will immediately issue a supplementary `GET /conversations/:id` to hydrate participant profiles and log this as a tracked contract gap.
3. **Entity Thread Creation Permissions:** **[RESOLVED]** Anyone who has read access to an entity (Work Order, Request, Asset) can create or open its discussion thread.
4. **WebSocket URL in Production:** **[RESOLVED]** Dynamic configuration via `NEXT_PUBLIC_MESSAGES_WS_URL` environment variable (default: `http://localhost:3000/messages`), with zero hardcoded hosts.

---

**PHASE 1 COMPLETE & APPROVED. MILESTONE F1 IN PROGRESS.**  


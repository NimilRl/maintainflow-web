# Requests — Mobile Design Spec

## 1. Purpose
Provides maintenance requesters, machine operators, and facility staff with a frictionless mobile interface to report facility or equipment malfunctions, track submission approval progress, and communicate with maintenance reviewers. Allows managers to triage incoming requests directly in the field, converting approved requests into actionable Work Orders with one tap.

## 2. Users & permissions
- **Requester / Operator / Limited User:** Can create new work requests (`POST /api/v1/work-requests`), view their own submitted requests, and add comments to discussions. Cannot approve or decline.
- **Technician:** Can view pending and approved work requests; add comments.
- **Manager / Admin / Super Admin:** Full triage authority. Can view all requests, edit pending requests (`PATCH`), approve and automatically generate Work Orders (`/approve`), and decline requests with feedback notes (`/decline`).

## 3. Web reference
- Web routes: `/requests` (Work requests table and triage modal)
- Key web components/files:
  - [RequestsTable.tsx](file:///e:/antigravity%20demo/frontend/maintainflow-web/src/features/requests/components/RequestsTable.tsx)
  - [RequestForm.tsx](file:///e:/antigravity%20demo/frontend/maintainflow-web/src/features/requests/components/RequestForm.tsx)
  - [RequestCreateDialog.tsx](file:///e:/antigravity%20demo/frontend/maintainflow-web/src/features/requests/components/RequestCreateDialog.tsx)
  - [RequestDeclineDialog.tsx](file:///e:/antigravity%20demo/frontend/maintainflow-web/src/features/requests/components/RequestDeclineDialog.tsx)
  - [useRequests.ts](file:///e:/antigravity%20demo/frontend/maintainflow-web/src/features/requests/hooks/useRequests.ts)
  - Generated API: `src/lib/api/generated/work-requests/work-requests.ts`

## 4. Section & theme
- Section color token: work (`--section-work-base`, `--section-work-accent`, `--section-work-subtle`).
- Semantic tokens: `bg-background`, `bg-card`, `text-foreground`, `text-muted-foreground`, `border-border`, `bg-primary`, `text-success`, `text-warning`, `text-danger`, `text-info`. The mobile app supports all themes (Warm Paper, Ocean, Graphite, Forest, Indigo, Slate, Burgundy) in light and dark modes.

## 5. Screens

### 5.1 Work Requests Feed (`/(tabs)/requests`)
- **Maps to web:** `src/app/(app)/requests/page.tsx` & `RequestsTable.tsx`.
- **Layout:** Header with page title and badge showing pending count, search input bar, horizontal status filter pills (`Pending`, `Approved`, `Declined`, `All`), FlatList/FlashList of request cards with swipe action gestures, and FAB `+` button in bottom-right.
- **Components:**
  | Mobile component | Based on web component | Props | NativeWind classes |
  |---|---|---|---|
  | `RequestSearchBar` | FilterBar | `query: string, onChangeText: (s: string) => void` | `p-3 bg-card border-b border-border` |
  | `StatusFilterPills` | Status tabs | `active: string, onSelect: (s: string) => void` | `flex-row gap-2 px-4 py-2 bg-background` |
  | `RequestCard` | `RequestsTable` row | `request: WorkRequest, onApprove, onDecline, onPress` | `p-4 bg-card rounded-xl border border-border mb-3` |
  | `PriorityBadge` | Priority badge | `priority: Priority` | `px-2 py-0.5 rounded text-xs font-semibold` |
  | `RequestStatusBadge` | `RequestStatusBadge` | `status: RequestStatus` | `px-2.5 py-1 rounded-full text-xs font-medium` |
  | `FloatingActionButton` | Button | `icon: Plus, onPress: () => void` | `absolute bottom-6 right-6 w-14 h-14 rounded-full bg-primary items-center justify-center shadow-lg` |
- **Data shown / fields:**
  | Field | Type | Format | Source API field |
  |---|---|---|---|
  | Request Title | String | Bold single-line | `title` |
  | Status | Enum | Badge (`pending`, `approved`, `declined`, `cancelled`) | `status` |
  | Priority | Enum | Priority pill (`LOW`, `MEDIUM`, `HIGH`, `URGENT`) | `priority` |
  | Requester Name | String | Name + Avatar circle | `requestedBy.firstName requestedBy.lastName` |
  | Asset / Location | String | Asset tag or location name | `asset.name`, `location.name` |
  | Created At | String | Relative timestamp (`"2 hours ago"`) | `createdAt` |
  | Converted WO | String | WO reference chip (e.g. `WO-1042`) | `workOrder.woNumber` |
- **Actions:**
  - Pull-to-refresh: Refetches requests list.
  - Swipe Right: Quick trigger to approve pending request (managers only).
  - Swipe Left: Quick trigger to open decline sheet (managers only).
  - Tap card: Navigates to request detail `/(tabs)/requests/[id]`.
  - Tap FAB: Navigates to `/(tabs)/requests/new`.
- **States:**
  - Loading: 5-row skeleton cards.
  - Empty: Empty inbox icon with "No work requests found" and "Submit Request" button.
  - Error: Error state with retry button.
- **Navigation:** Main tab `/(tabs)/requests`. Routes to detail `/(tabs)/requests/[id]` and creation `/(tabs)/requests/new`.
- **Mobile adaptation notes:** Table rows transformed into tactile cards with swipe gestures for instantaneous on-floor triage.

---

### 5.2 Work Request Detail (`/(tabs)/requests/[id]`)
- **Maps to web:** Request triage view modal & detail drawer.
- **Layout:** Scrollable detail view. Status header with creation date and review status, requester contact card, incident description card, linked asset & location cards (with map/scan triggers), conversion link (to generated Work Order if approved), and a scrollable comment timeline with bottom reply input. Sticky footer with "Approve" (green) and "Decline" (danger) buttons for managers on pending requests.
- **Components:**
  | Mobile component | Based on web component | Props | NativeWind classes |
  |---|---|---|---|
  | `DetailHeader` | Modal header | `request: WorkRequest` | `p-4 bg-card border-b border-border` |
  | `RequesterInfoCard` | Contact card | `user: UserSummary` | `p-4 bg-card rounded-xl border border-border mb-3` |
  | `AssetLinkCard` | Asset reference card | `asset: AssetSummary, onPress` | `p-3 bg-muted/20 rounded-lg flex-row items-center border border-border mb-3` |
  | `CommentThread` | Comments list | `comments: WorkRequestComment[], onAdd` | `space-y-3 mb-6` |
  | `TriageActionBar` | Action footer | `onApprove: () => void, onDecline: () => void` | `p-4 bg-card border-t border-border flex-row gap-3` |
- **Data shown / fields:**
  | Field | Type | Format | Source API field |
  |---|---|---|---|
  | Request ID / Code | String | Text | `id` |
  | Title | String | Large heading | `title` |
  | Full Description | String | Multi-line text | `description` |
  | Status | Enum | Status badge | `status` |
  | Review Notes | String | Reviewer feedback text | `reviewNotes` |
  | Reviewed Date | String | Formatted date | `reviewedAt` |
  | Reviewer Name | String | User name | `reviewedById` |
  | Linked WO | String | Clickable badge linking to WO detail | `workOrder.id`, `workOrder.woNumber` |
- **Actions:**
  - Tap "Approve Request": Triggers approval confirmation modal, calls `POST /api/v1/work-requests/{id}/approve`, navigates to the newly created Work Order.
  - Tap "Decline Request": Opens `RequestDeclineSheet` to capture mandatory decline reason.
  - Tap "Post Comment": Submits text note via `POST /api/v1/work-requests/{id}/comments`.
  - Tap Linked Work Order: Navigates directly to `/(tabs)/work-orders/[id]`.
- **States:**
  - Loading: Skeleton detail placeholders.
  - Pending: Displays green Approve and red Decline action buttons.
  - Approved: Displays green banner with direct link to generated Work Order.
  - Declined: Displays red alert banner with decline review notes.
- **Navigation:** Back button returns to `/(tabs)/requests`.
- **Mobile adaptation notes:** Sticky bottom triage bar ensures quick approval without endless scrolling.

---

### 5.3 Create Work Request (`/(tabs)/requests/new`)
- **Maps to web:** `RequestCreateDialog.tsx` & `RequestForm.tsx`.
- **Layout:** Vertical form with photo capture preview at the top, title input, description textarea, asset selector with embedded QR scan button, location picker, priority segment chips, and submit button in bottom bar.
- **Components:**
  | Mobile component | Based on web component | Props | NativeWind classes |
  |---|---|---|---|
  | `PhotoAttachmentStrip` | Media picker | `photos: string[], onAdd: () => void` | `flex-row gap-2 py-3` |
  | `AssetSelectInput` | Combobox with scanner | `assetId: string, onScan: () => void` | `flex-row items-center border border-border rounded-lg p-3 bg-card` |
  | `LocationSelectInput` | Picker sheet | `locationId: string, onSelect` | `border border-border rounded-lg p-3 bg-card` |
  | `PrioritySelector` | Priority radio group | `value: Priority, onChange` | `flex-row gap-2` |
- **Form fields (if any):**
  | Field | Control | Required | Validation | Error message |
  |---|---|---|---|---|
  | Title | TextInput | Yes | Min 1 char, max 255 | "Title is required" |
  | Description | TextInput (multiline) | No | Optional, max 2000 chars | "Description too long" |
  | Asset | BottomSheet select / QR scan | No | Valid UUID | "Please select a valid asset" |
  | Location | BottomSheet select | No | Valid UUID | "Please select a valid location" |
  | Priority | Pill buttons | No | `NONE`, `LOW`, `MEDIUM`, `HIGH`, `URGENT` | "Invalid priority" |
- **Actions:**
  - Tap "Scan Asset Tag": Opens camera to scan QR/barcode on equipment; automatically fills asset & location.
  - Tap "Take Photo": Takes live camera snapshot to attach to incident.
  - Tap "Submit Request": Validates form, executes `POST /api/v1/work-requests`, displays success toast, returns to list.
- **States:**
  - Loading: Submitting spinner.
  - Error: Inline error banners for validation failures.
- **Navigation:** Opened from FAB in `/(tabs)/requests`. On success dismisses back to feed.
- **Mobile adaptation notes:** Hardware QR barcode scanning makes reporting a 10-second task for floor technicians.

---

### 5.4 Decline Request Reason Sheet (`/(tabs)/requests/[id]/decline`)
- **Maps to web:** `RequestDeclineDialog.tsx`.
- **Layout:** Bottom sheet modal with requester warning banner, decline reason textarea, quick canned reasons chips ("Duplicate", "Not required", "Deferred to next quarter", "Insufficient details"), and "Decline Request" button.
- **Components:**
  | Mobile component | Based on web component | Props | NativeWind classes |
  |---|---|---|---|
  | `BottomSheetModal` | Base modal | `isOpen: boolean, onClose: () => void` | `p-5 bg-card rounded-t-3xl` |
  | `QuickReasonChips` | Pill chips | `reasons: string[], onSelect: (r: string) => void` | `flex-row flex-wrap gap-2 my-3` |
  | `DeclineTextarea` | TextInput | `value: string, onChangeText` | `p-3 border border-border rounded-lg bg-background min-h-[90px]` |
- **Actions:**
  - Tap canned chip: Appends text into review notes input.
  - Tap "Confirm Decline": Calls `POST /api/v1/work-requests/{id}/decline`, invalidates cache, closes sheet.
- **States:**
  - Submitting: Button displays loading spinner.
- **Navigation:** Modal overlay on `/(tabs)/requests/[id]` or triggered from feed swipe.
- **Mobile adaptation notes:** Uses bottom sheet with quick-select canned reasons for fast mobile input.

---

## 6. Mobile-native opportunities
- **Camera & Barcode Scanner:** Scan machine QR codes to instantly bind the asset and location to the request.
- **Camera Attachment:** Take live photo or video of equipment failure / leak.
- **Haptic Feedback:** Success haptic on approval/decline actions; warning buzz on decline confirmation.
- **Push Notifications:** Instant push notification to requester when their request is approved (with link to generated WO) or declined with notes.

## 7. Offline & sync
- **Draft & Offline Queue:** Technicians can draft and queue work requests while in offline basements; submissions auto-sync upon reconnection using TanStack Query mutation queue.
- **Conflict Rule:** Server-wins on status changes (e.g. if another manager approved the request while the phone was offline).

## 8. Accessibility
- Minimum 44pt touch targets on all swipe actions, form inputs, and buttons.
- VoiceOver / TalkBack announcements for request status changes.
- Accessible error descriptions associated with input fields via `accessibilityDescribedBy`.

## 9. Open questions
- `UNKNOWN — needs confirmation`: Can requesters cancel their own requests before a manager reviews them via mobile?
- `UNKNOWN — needs confirmation`: Does `POST /api/v1/work-requests` accept multipart image attachments directly, or must photos be uploaded via `POST /api/v1/attachments` first?

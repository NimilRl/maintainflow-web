# Work Orders — Mobile Design Spec

## 1. Purpose
The operational core of the MaintainFlow CMMS companion mobile app. Empowers maintenance technicians, reliability engineers, and field supervisors to execute corrective and preventive work orders directly at the machine. Features live labor stopwatch timers, interactive step-by-step procedure checklists, barcode-scanned parts consumption, field photo attachments, real-time cost logging, touch-screen digital signature sign-offs, and calendar/workload views.

## 2. Users & permissions
- **Technician:** Can view assigned work orders, start/stop timers, log labor hours, check off procedure checklist items, consume spare parts from inventory, record additional costs, upload photo attachments, post comments, and sign off completed work orders.
- **Maintenance Manager / Supervisor:** Full access plus ability to create, edit, reschedule, duplicate, assign technicians/teams, approve/reject work orders, and perform bulk status transitions.
- **Admin / Super Admin:** Global permissions across all tenant sites including irreversible cancellations and cost reversals.
- **Requester:** Read-only access to work orders spawned from their own submitted requests.

## 3. Web reference
- Web routes:
  - `/work-orders` (Table view, Calendar view, Workload view)
  - `/work-orders/[id]` (Work order execution detail hub)
  - `/work-orders/templates` (Templates manager)
- Key web components/files:
  - [WorkOrdersTable.tsx](file:///e:/antigravity%20demo/frontend/maintainflow-web/src/features/work-orders/components/WorkOrdersTable.tsx)
  - [WorkOrderForm.tsx](file:///e:/antigravity%20demo/frontend/maintainflow-web/src/features/work-orders/components/WorkOrderForm.tsx)
  - [StatusActions.tsx](file:///e:/antigravity%20demo/frontend/maintainflow-web/src/features/work-orders/components/StatusActions.tsx)
  - [ProcedureChecklist.tsx](file:///e:/antigravity%20demo/frontend/maintainflow-web/src/features/work-orders/components/ProcedureChecklist.tsx)
  - [TimeLogSection.tsx](file:///e:/antigravity%20demo/frontend/maintainflow-web/src/features/work-orders/components/TimeLogSection.tsx)
  - [CostSection.tsx](file:///e:/antigravity%20demo/frontend/maintainflow-web/src/features/work-orders/components/CostSection.tsx)
  - [AddPartDialog.tsx](file:///e:/antigravity%20demo/frontend/maintainflow-web/src/features/work-orders/components/AddPartDialog.tsx)
  - [SignWorkOrderDialog.tsx](file:///e:/antigravity%20demo/frontend/maintainflow-web/src/features/work-orders/components/SignWorkOrderDialog.tsx)
  - [CalendarView](file:///e:/antigravity%20demo/frontend/maintainflow-web/src/features/work-orders/components/calendar/CalendarView.tsx)
  - [WorkloadView](file:///e:/antigravity%20demo/frontend/maintainflow-web/src/features/work-orders/components/workload/WorkloadView.tsx)
  - Generated API: `src/lib/api/generated/work-orders/work-orders.ts`

## 4. Section & theme
- Section color token: work (`--section-work-base`, `--section-work-accent`, `--section-work-subtle`).
- Semantic tokens: `bg-background`, `bg-card`, `text-foreground`, `text-muted-foreground`, `border-border`, `bg-primary`, `text-success`, `text-warning`, `text-danger`, `text-info`. The mobile app supports all themes (Warm Paper, Ocean, Graphite, Forest, Indigo, Slate, Burgundy) in light and dark modes.

## 5. Screens

### 5.1 Work Orders Hub (`/(tabs)/work-orders`)
- **Maps to web:** `src/app/(app)/work-orders/page.tsx` & `WorkOrdersTable.tsx`.
- **Layout:** Sticky header with active site indicator, view switcher pills (`List`, `Calendar`, `Workload`), search bar with voice/scanner triggers, horizontal filter chips (`Status`, `Priority`, `Assigned to me`, `Overdue`), FlatList/FlashList of work order cards with live timer indicator, multi-select mode trigger for bulk status updates, and FAB `+` to create a work order.
- **Components:**
  | Mobile component | Based on web component | Props | NativeWind classes |
  |---|---|---|---|
  | `ViewSwitcher` | Segmented control | `activeView: 'list'|'calendar'|'workload', onChange` | `flex-row bg-muted/40 p-1 rounded-xl mx-4 my-2` |
  | `WorkOrderSearchBar` | Search input | `value: string, onScan, onVoice` | `p-3 bg-card border-b border-border` |
  | `FilterChipStrip` | Filter chips | `activeFilters, onSelect` | `flex-row gap-2 px-4 py-2` |
  | `WorkOrderCard` | `WorkOrdersTable` row | `wo: WorkOrderSummary, onPress, onQuickStatus` | `p-4 bg-card rounded-xl border border-border mb-3` |
  | `PriorityBadge` | `PriorityBadge` | `priority: Priority` | `px-2 py-0.5 rounded text-xs font-semibold` |
  | `WorkOrderStatusBadge` | `WorkOrderStatusBadge` | `status: WorkOrderStatus` | `px-2.5 py-1 rounded-full text-xs font-medium` |
  | `ActiveTimerBanner` | Running timer chip | `elapsedSeconds: number, onStop` | `flex-row items-center bg-warning/15 px-3 py-1.5 rounded-lg border border-warning/30 mt-2` |
  | `BulkActionBar` | Bottom floating bar | `selectedCount: number, onBulkStatus, onCancel` | `absolute bottom-4 left-4 right-4 p-4 bg-card rounded-2xl border border-border flex-row justify-between items-center shadow-2xl` |
  | `FloatingActionButton` | FAB | `icon: Plus, onPress: () => void` | `absolute bottom-6 right-6 w-14 h-14 rounded-full bg-primary items-center justify-center shadow-lg` |
- **Data shown / fields:**
  | Field | Type | Format | Source API field |
  |---|---|---|---|
  | WO Number | String | Monospace badge (e.g. `WO-1042`) | `woNumber` |
  | Work Order Title | String | Bold heading | `title` |
  | Status | Enum | Status pill (`open`, `in_progress`, `on_hold`, `complete`, `cancelled`) | `status` |
  | Priority | Enum | Priority badge (`none`, `low`, `medium`, `high`) | `priority` |
  | Work Type | Enum | Type chip (`corrective`, `preventive`, `inspection`, `emergency`) | `workType` |
  | Primary Asset | String | Asset tag & name | `assets[0].asset.name` |
  | Primary Location | String | Location name | `location.name` |
  | Due Date | String | Relative or date badge (red if overdue) | `dueDate` |
  | Assigned Technicians | Array | Avatar stack | `assignees[].user` |
- **Actions:**
  - Tap card: Navigates to detail hub `/(tabs)/work-orders/[id]`.
  - Swipe Right: Quick trigger to transition status (`Start` if open, `Complete` if in progress).
  - Swipe Left: Quick trigger to reassign or place `On Hold`.
  - Long Press: Activates multi-select mode for bulk status transitions (`POST /api/v1/work-orders/bulk-status`).
  - Pull-to-refresh: Refetches work orders.
- **States:**
  - Loading: 5-row skeleton cards.
  - Empty: Empty illustration with prompt to create first work order.
  - Error: Error state with retry button.
- **Navigation:** Main tab `/(tabs)/work-orders`. Routes to detail `/(tabs)/work-orders/[id]`, creation `/(tabs)/work-orders/new`, calendar view, and workload view.
- **Mobile adaptation notes:** Desktop table rows converted into high-density tactile cards with swipe gestures and live running timer chips.

---

### 5.2 Work Order Execution Hub (`/(tabs)/work-orders/[id]`)
- **Maps to web:** `src/app/(app)/work-orders/[id]/page.tsx`.
- **Layout:** Sticky top header with WO Number, status transition buttons (`Start`, `Complete`, `Hold`, `Reopen`), and live stopwatch widget. Scrollable body with horizontal navigation tabs:
  - Tab 1: **Overview & Assets** (Description, category, priority, scheduled dates, linked assets, linked vendor)
  - Tab 2: **Checklist** (Interactive procedure tasks, required step enforcement)
  - Tab 3: **Parts & Costs** (Consumed parts list, "+ Add Part", misc costs, grand total)
  - Tab 4: **Time Logs** (Active timer, manual logs, total hours logged)
  - Tab 5: **Comments & Photos** (Timeline notes, photo attachments, voice notes)
  - Tab 6: **Sign Off** (Digital signature pad, approval status)
- **Components:**
  | Mobile component | Based on web component | Props | NativeWind classes |
  |---|---|---|---|
  | `StatusActionBar` | `StatusActions.tsx` | `status: WorkOrderStatus, onTransition` | `p-3 bg-card border-b border-border flex-row gap-2` |
  | `LiveTimerWidget` | Timer control | `isRunning: boolean, duration: number, onToggle` | `p-4 bg-muted/30 rounded-xl border border-border mx-4 my-2 flex-row justify-between items-center` |
  | `ProcedureChecklist` | `ProcedureChecklist.tsx` | `procedures: Procedure[], onToggleItem` | `space-y-3 p-4` |
  | `CostSection` | `CostSection.tsx` | `costs: WorkOrderCost[], onAdd, onReverse` | `p-4 space-y-3` |
  | `SignOffCard` | `SignWorkOrderDialog.tsx` | `isSigned: boolean, signatureUrl?: string, onSign` | `p-4 bg-card rounded-xl border border-border m-4` |
- **Data shown / fields:**
  | Field | Type | Format | Source API field |
  |---|---|---|---|
  | WO Number & Title | String | Header text | `woNumber`, `title` |
  | Status | Enum | Status pill | `status` |
  | Started At / Completed At | String | Timestamps | `startedAt`, `completedAt` |
  | Total Labor Hours | Number | Formatted decimal (e.g. `4.5 hrs`) | Aggregated from time logs |
  | Total Cost | Number | Currency (e.g. `$380.00`) | Aggregated from parts + costs |
  | Checklists Completion | String | e.g. `8 / 10 completed` | `procedures` |
  | Signature | Image URL | Rendered signature vector | `signatureUrl` |
- **Actions:**
  - Tap "Start Work": Calls `POST /api/v1/work-orders/{id}/start` and starts stopwatch timer.
  - Tap "Complete": Verifies required checklist items are checked; triggers sign-off modal if required, calls `POST /api/v1/work-orders/{id}/complete`.
  - Tap "Hold": Calls `POST /api/v1/work-orders/{id}/hold`.
  - Tap "Start Timer" / "Stop Timer": Calls `POST /timer/start` and `POST /timer/stop`.
  - Tap Procedure Checkbox: Calls `PATCH /procedures/{pid}/items/{iid}` with immediate optimistic UI update.
  - Tap "+ Add Part": Opens `/(tabs)/work-orders/[id]/consume-part`.
  - Tap "+ Log Time": Opens `/(tabs)/work-orders/[id]/log-time`.
  - Tap "Sign Work Order": Opens `/(tabs)/work-orders/[id]/sign`.
- **States:**
  - In Progress: Stopwatch widget glows green with active second counter.
  - Completed: Displays green banner with completion timestamp and signature thumbnail.
- **Navigation:** Back button returns to list.
- **Mobile adaptation notes:** Tabbed mobile execution experience keeps technicians focused on the task at hand without overwhelming vertical scrolling.

---

### 5.3 Create / Edit Work Order Form (`/(tabs)/work-orders/new`, `/(tabs)/work-orders/[id]/edit`)
- **Maps to web:** `WorkOrderForm.tsx` & `WorkOrderCreateDialog.tsx`.
- **Layout:** Vertical form with template selector banner ("Select a template to pre-fill"), title, description, category picker, priority pills, work type picker, primary asset selector with barcode scanner button, location picker, assignee technician/team multi-picker, scheduled start and due date pickers, estimated hours, and sticky "Save Work Order" button.
- **Components:**
  | Mobile component | Based on web component | Props | NativeWind classes |
  |---|---|---|---|
  | `TemplateBanner` | Template trigger | `onSelectTemplate: () => void` | `p-3 bg-primary/10 rounded-xl border border-primary/20 mb-4 flex-row items-center justify-between` |
  | `FormField` | Input | `label: string, error?: string` | `mb-3` |
  | `PrioritySelector` | Pills | `selected: Priority, onSelect` | `flex-row gap-2 mb-3` |
  | `AssetSelectWithScan` | Scanner input | `assetId: string, onScan: () => void` | `flex-row items-center border border-border rounded-lg p-3 bg-card mb-3` |
  | `DatePickerControl` | Native DatePicker | `value: Date, onChange` | `border border-border rounded-lg p-3 bg-card mb-3` |
  | `SaveActionBar` | Bottom sticky bar | `onSave: () => void, isSubmitting: boolean` | `p-4 bg-card border-t border-border` |
- **Form fields (if any):**
  | Field | Control | Required | Validation | Error message |
  |---|---|---|---|---|
  | Title | TextInput | Yes | 1–255 characters | "Title is required" |
  | Description | TextInput (multiline) | No | Optional | None |
  | Priority | Pill buttons | No | `none`, `low`, `medium`, `high` | "Invalid priority" |
  | Work Type | BottomSheet select | No | Valid work type enum | "Invalid work type" |
  | Asset | BottomSheet select / QR scan | No | Valid asset UUID | "Please select a valid asset" |
  | Location | BottomSheet select | No | Valid location UUID | "Please select a valid location" |
  | Due Date | DatePicker | No | Valid date | "Due date cannot be in the past" |
  | Estimated Hours | TextInput (numeric) | No | Number >= 0 | "Invalid hours" |
- **Actions:**
  - Tap "Scan Asset Tag": Opens camera to scan QR sticker on physical machine; automatically selects asset and inherits location.
  - Tap "Save Work Order": Submits `POST /api/v1/work-orders` or `PATCH /api/v1/work-orders/{id}`.
- **Navigation:** Dismisses upon creation and navigates to the newly created work order detail.
- **Mobile adaptation notes:** Hardware QR scanning eliminates manual asset search errors.

---

### 5.4 Consume Spare Part Sheet (`/(tabs)/work-orders/[id]/consume-part`)
- **Maps to web:** `AddPartDialog.tsx`.
- **Layout:** Bottom sheet modal with inventory parts picker (searchable by part name, SKU, or barcode scan), available stock quantity indicator, quantity to consume numeric stepper, unit cost display, and "Confirm Consumption" button.
- **Components:**
  | Mobile component | Based on web component | Props | NativeWind classes |
  |---|---|---|---|
  | `PartSelectWithScan` | Combobox with scan | `partId: string, onScan` | `flex-row items-center border border-border rounded-lg p-3 bg-card mb-3` |
  | `StockIndicator` | Stock pill | `onHand: number, minStock: number` | `text-xs text-muted-foreground mb-3` |
  | `QuantityStepper` | Number stepper | `qty: number, onChange: (n: number) => void` | `flex-row items-center justify-between border border-border rounded-lg p-3 mb-4` |
- **Actions:**
  - Tap Barcode Scanner: Scans part bin barcode to select part instantly.
  - Tap "Confirm Consumption": Calls `POST /api/v1/work-orders/{id}/parts/{partId}/consume`, deducts inventory stock, appends part cost, closes sheet.
- **Navigation:** Modal sheet over work order detail.
- **Mobile adaptation notes:** Real-time stock decrement directly from the parts warehouse bin.

---

### 5.5 Manual Time Log Sheet (`/(tabs)/work-orders/[id]/log-time`)
- **Maps to web:** `TimeLogSection.tsx` manual entry modal.
- **Layout:** Bottom sheet modal with technician picker, hours and minutes numeric pickers, date performed picker, work notes textarea, and "Save Time Log" button.
- **Components:**
  | Mobile component | Based on web component | Props | NativeWind classes |
  |---|---|---|---|
  | `TechnicianPicker` | BottomSheet select | `userId: string` | `border border-border rounded-lg p-3 bg-card mb-3` |
  | `DurationPicker` | Dual wheel picker | `hours: number, minutes: number` | `flex-row gap-3 mb-3` |
- **Actions:**
  - Tap "Save Time Log": Calls `POST /api/v1/work-orders/{id}/time-logs/manual`, updates work order labor hours, closes sheet.
- **Navigation:** Modal sheet over work order detail.

---

### 5.6 Sign & Sign-off Signature Pad (`/(tabs)/work-orders/[id]/sign`)
- **Maps to web:** `SignWorkOrderDialog.tsx`.
- **Layout:** Landscape or full-screen modal with capacitive touch canvas drawing area, "Clear Signature" button, Signer Full Name input, Signer Title/Role input, and "Sign & Complete" primary button.
- **Components:**
  | Mobile component | Based on web component | Props | NativeWind classes |
  |---|---|---|---|
  | `SignatureCanvas` | `react-native-signature-canvas` | `onOK: (signature: string) => void, onClear` | `h-64 bg-card border border-border rounded-xl` |
  | `FormField` | Input | `label: string` | `my-3` |
- **Actions:**
  - Draw signature: Captures vector stroke points.
  - Tap "Sign & Complete": Converts signature to PNG base64/URL, executes `POST /api/v1/work-orders/{id}/sign`, transitions work order to complete, dismisses modal.
- **Navigation:** Presented from execution hub.
- **Mobile adaptation notes:** Hardware touchscreen signature capture with orientation lock option.

---

### 5.7 Mobile Calendar & Agenda View (`/(tabs)/work-orders/calendar`)
- **Maps to web:** `CalendarView.tsx` (Month, Week, Day modes + Unscheduled drawer).
- **Layout:** Horizontal weekly date scroller / expandable monthly grid, scheduled work order card feed for selected date, and a bottom sheet / drawer for "Unscheduled Work Orders" allowing drag-and-drop or tap-to-schedule onto any date.
- **Components:**
  | Mobile component | Based on web component | Props | NativeWind classes |
  |---|---|---|---|
  | `WeeklyScroller` | Date strip | `selectedDate: Date, onSelect` | `flex-row py-2 bg-card border-b border-border` |
  | `AgendaItemCard` | Card | `wo: WorkOrderSummary` | `p-3.5 bg-card rounded-xl border border-border mb-2` |
  | `UnscheduledDrawer` | BottomSheet | `items: WorkOrderSummary[], onSchedule` | `p-4 bg-card rounded-t-3xl` |
- **Actions:**
  - Tap date chip: Filters agenda list to that specific day.
  - Tap "Unscheduled (N)": Opens drawer to assign dates to backlog work orders.
- **Navigation:** Switchable via top view switcher on Work Orders hub.

---

### 5.8 Technician Workload View (`/(tabs)/work-orders/workload`)
- **Maps to web:** `WorkloadView.tsx` (Technician capacity cards & unscheduled work orders).
- **Layout:** FlatList of technician workload cards showing avatar, capacity bar (% allocated), total scheduled work orders count, estimated hours vs weekly threshold, and collapsible list of assigned work orders.
- **Components:**
  | Mobile component | Based on web component | Props | NativeWind classes |
  |---|---|---|---|
  | `WorkloadCard` | Technician capacity card | `techName: string, allocatedHours: number, capacityHours: number` | `p-4 bg-card rounded-xl border border-border mb-3` |
  | `CapacityProgressBar` | Progress bar | `percentage: number` | `h-2 bg-muted rounded-full overflow-hidden my-2` |
- **Actions:**
  - Tap technician card: Expands list of assigned work orders with reassign options.
- **Navigation:** Switchable via top view switcher on Work Orders hub.

---

## 6. Mobile-native opportunities
- **Camera & Barcode Scanner:** Scan machine QR stickers to auto-populate asset details on creation or look up open work orders.
- **Live Stopwatch & Background Timer:** Run active labor timer while app is in background using `expo-task-manager` / notifications.
- **Camera & Photo Attachments:** Take photos of broken parts, annotate images with arrows/text, attach directly to work order comment thread.
- **Digital Touch Signature:** Capacitive touch signature pad for technician and customer sign-offs.
- **Voice-to-Text:** Dictate inspection findings and work notes hands-free while wearing work gloves.
- **Haptics:** Haptic tick on checklist item toggle; success buzz on work order completion.
- **Push Notifications:** Instant push alerts when emergency or high-priority work orders are assigned.

## 7. Offline & sync
- **Full Offline Execution:** Technicians can download their assigned work orders for the day, start/stop timers, check off procedure steps, log parts consumed, and capture signatures while completely disconnected in metal plant basements.
- **TanStack Query Mutation Queue:** Mutations (`/start`, `/procedures/...`, `/timer/stop`, `/complete`) are queued in local SQLite / secure storage and auto-dispatched sequentially upon regaining network connectivity.
- **Conflict Rule:** Server-wins on status conflicts; last-write-wins on procedure checklist steps.

## 8. Accessibility
- Minimum 44pt touch targets on all procedure checkboxes, timer buttons, and view switchers.
- VoiceOver / TalkBack announcements for timer start/stop events and procedure checkmark states.
- High-contrast color tokens adhering to all color themes (Warm Paper, Ocean, Graphite, Forest, Indigo, Slate, Burgundy).

## 9. Open questions
- `UNKNOWN — needs confirmation`: What is the maximum file size permitted for photo attachments uploaded directly from mobile camera?
- `UNKNOWN — needs confirmation`: Does the background labor timer require GPS location stamping upon start and stop?

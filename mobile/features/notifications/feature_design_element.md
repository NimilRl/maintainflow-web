# Notifications — Mobile Design Spec

## 1. Purpose
The Notifications feature delivers real-time operational alerts, work order assignments, status updates, mentions, approval requests, and emergency SLA escalations directly to technicians and supervisors. On mobile, it integrates with native APNs (iOS) and FCM (Android) push notifications to ensure field workers immediately receive mission-critical equipment alerts even when the device is locked in their pocket.

## 2. Users & permissions
- **Allowed Roles:** All authenticated users (`owner`, `admin`, `manager`, `technician`, `viewer`, `requester`).
- **Data Scoping:** Notifications are strictly scoped to the authenticated caller; users can only view and mark their own notifications as read.

## 3. Web reference
- **Web routes:** Global Topbar Bell menu (`NotificationBell.tsx`)
- **Key web components/files:**
  - `src/features/notifications/components/NotificationBell.tsx`
  - `src/features/notifications/hooks/useNotifications.ts`
  - `src/lib/api/generated/notifications/notifications.ts`

## 4. Section & theme
- **Section:** Shared Cross-Section Utility / Topbar (`--section-*`).
- **Section color tokens:**
  - Uses unread badge color: `text-danger`, `bg-danger`
  - Dynamic surface tokens (`bg-background`, `bg-card`, `text-foreground`, `text-muted-foreground`, `border-border`, `bg-primary`).

## 5. Screens

### 5.1 Mobile Notification Center Screen (route: `/(tabs)/notifications` or `/notifications`)
- **Maps to web:** `NotificationBell.tsx` dropdown expanded to full screen
- **Layout:**
  - Header: Back button, Title ("Notifications"), Unread counter badge, "Mark all as read" button
  - Filter Tabs: `All` | `Unread` | `Assignments` | `Emergency Alerts`
  - FlashList of Notification Cards:
    - Left: Entity icon (ClipboardList for WO, Boxes for Asset, AlertTriangle for Escalation) with unread blue indicator dot
    - Center: Notification Title (bold), Body preview, Context entity tag
    - Right: Relative timestamp (`5m ago`, `1h ago`)
  - Swipe Action: Swipe right to toggle Read/Unread
- **Components:**
  | Mobile component | Based on web component | Props | NativeWind classes |
  |---|---|---|---|
  | `NotificationCard` | Web notification row | `notif: Notification`, `onPress`, `onToggleRead` | `p-3.5 bg-card border-b border-border flex-row items-start gap-3` |
  | `UnreadDot` | Web unread indicator | `isRead: boolean` | `h-2 w-2 rounded-full bg-primary mt-2` |
  | `EntityBadge` | Web category tag | `entityType?: string` | `text-[10px] text-muted-foreground bg-muted px-1.5 py-0.5 rounded` |
- **Data shown / fields:**
  | Field | Type | Format | Source API field |
  |---|---|---|---|
  | Title | string | Bold text | `title` |
  | Message Body | string | Regular text (max 2 lines) | `body` |
  | Unread State | boolean | Dot indicator + background tint | `isRead` |
  | Target Entity | string | Tag (`WorkOrder`, `Asset`) | `entityType` |
  | Target Entity ID | uuid | Deep-link parameter | `entityId` |
  | Timestamp | ISO date | Relative `10m ago` | `createdAt` |
- **Actions:**
  - Tap notification: marks item as read (`PATCH /api/v1/notifications/{id}/read`) and deep-links directly to target entity screen (e.g. `/work-orders/[entityId]`)
  - Swipe notification: marks read
  - Tap "Mark all as read": marks all visible unread notifications
  - Pull-to-refresh: refetches list
- **States:** Loading skeleton, empty state ("You're all caught up! No new notifications"), error state.
- **Navigation:** Accessible from topbar bell icon or dedicated tab; exit to target entity screens.

---

### 5.2 Push Notification Preferences Screen (route: `/notifications/settings`)
- **Maps to web:** User security & notification preferences
- **Layout:**
  - Header: Back button, Title ("Notification Settings")
  - System Permission banner: Status of OS Push Notifications (`Enabled` / `Disabled in iOS Settings`)
  - Notification Categories Switches:
    - New Work Order Assigned to Me (Switch)
    - Work Order Status Changes (Switch)
    - High-Priority Equipment Breakdown Alerts (Switch)
    - Mentioned in Comments (Switch)
    - Escalation Warnings (Switch)
  - Quiet Hours Schedule: Start time (e.g. 10:00 PM), End time (e.g. 06:00 AM)
- **Form fields:**
  | Field | Control | Required | Validation | Error message |
  |---|---|---|---|---|
  | Push Master | System permission button | yes | Native permission | — |
  | Work Order Alerts | Switch | no | boolean | — |
  | Quiet Hours | TimePicker | no | Time string | — |
- **Actions:** Toggling switches updates user notification subscription preferences.
- **Navigation:** Comes from Profile / Settings; back returns to settings.

## 6. Mobile-native opportunities
- **Native Push Notifications:** Expo Push Notifications (`expo-notifications`) integrated with APNs & FCM with rich action buttons ("Accept Work Order", "View Breakdown").
- **App Icon Badge Count:** Dynamically updates iOS/Android app icon badge number based on `unreadCount`.
- **Haptic Feedback:** Light haptic vibration on receipt of incoming in-app alert.

## 7. Offline & sync
- **Offline Cache:** Recent notifications are stored in local storage for offline browsing.
- **Offline Mark Read:** Marking items read while offline queues the `PATCH` request for background sync.
- **Conflict Rule:** Server-wins.

## 8. Accessibility
- All notification cards have full VoiceOver/TalkBack announcements including unread state and date.
- Minimum 44×44 pt touch targets on all card rows and action buttons.

## 9. Open questions
- `UNKNOWN — needs confirmation`: What is the endpoint for registering mobile push device tokens (e.g. `POST /api/v1/users/push-token` or Expo push token registration)?
- `UNKNOWN — needs confirmation`: Is there a dedicated endpoint for `PATCH /api/v1/notifications/mark-all-read`, or must items be marked individually?

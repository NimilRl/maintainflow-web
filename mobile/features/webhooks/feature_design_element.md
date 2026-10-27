# Webhooks — Mobile Design Spec

## 1. Purpose
Enables IT administrators and systems integrators to configure outbound webhook subscriptions that broadcast real-time CMMS events (work order creation, status transitions, requests, meter breaches) to third-party ERPs, Slack bots, SCADA, or custom microservices. Mobile admins can monitor delivery health, inspect HTTP response codes, and troubleshoot failed webhook deliveries.

## 2. Users & permissions
- **Super Admin / Admin (`canManageSettings`):** Full control. Can create webhooks (`POST /api/v1/webhooks`), view HMAC signing secrets, inspect delivery logs (`GET /deliveries`), and delete subscriptions (`DELETE`).
- **Other Users:** No access.

## 3. Web reference
- Web routes: `/webhooks` (Developer webhook management)
- Key web components/files:
  - [WebhooksPage](file:///e:/antigravity%20demo/frontend/maintainflow-web/src/app/(app)/webhooks/page.tsx)
  - [useWebhooks.ts](file:///e:/antigravity%20demo/frontend/maintainflow-web/src/features/webhooks/hooks/useWebhooks.ts)
  - Generated API: `src/lib/api/generated/webhooks/webhooks.ts`

## 4. Section & theme
- Section color token: admin (`--section-admin-base`, `--section-admin-accent`, `--section-admin-subtle`).
- Semantic tokens: `bg-background`, `bg-card`, `text-foreground`, `text-muted-foreground`, `border-border`, `bg-primary`, `text-success`, `text-warning`, `text-danger`, `text-info`. The mobile app supports all themes (Warm Paper, Ocean, Graphite, Forest, Indigo, Slate, Burgundy) in light and dark modes.

## 5. Screens

### 5.1 Webhooks Subscriptions List (`/(settings)/webhooks`)
- **Maps to web:** `src/app/(app)/webhooks/page.tsx`.
- **Layout:** Header with page title and active subscription counter, info card on HMAC payload security, FlatList of webhook subscription cards showing URL, active badge, subscribed event tags, "Delivery Logs" button, swipe-to-delete, and FAB `+` to register a webhook.
- **Components:**
  | Mobile component | Based on web component | Props | NativeWind classes |
  |---|---|---|---|
  | `WebhooksHeader` | Header | `count: number` | `p-4 bg-card border-b border-border` |
  | `WebhookCard` | Webhook row card | `webhook: WebhookResponseDto, onViewLogs, onDelete` | `p-4 bg-card rounded-xl border border-border mb-3` |
  | `ActiveStatusBadge` | Status pill | `active: boolean` | `px-2 py-0.5 rounded-full text-xs font-semibold` |
  | `EventTagsWrap` | Chip container | `events: string[]` | `flex-row flex-wrap gap-1.5 my-2` |
  | `FloatingActionButton` | FAB | `icon: Plus, onPress: () => void` | `absolute bottom-6 right-6 w-14 h-14 rounded-full bg-primary items-center justify-center shadow-lg` |
- **Data shown / fields:**
  | Field | Type | Format | Source API field |
  |---|---|---|---|
  | Destination URL | String | Monospace URL (e.g. `https://api.erp.com/cmms`) | `url` |
  | Description | String | Muted text | `description` |
  | Active Status | Boolean | Green "Active" or Grey "Inactive" | `isActive` |
  | Subscribed Events | Array | Event pills (`work_order.created`, etc.) | `events` |
  | Created At | String | Date string | `createdAt` |
- **Actions:**
  - Tap "Delivery Logs": Navigates to `/(settings)/webhooks/[id]/deliveries`.
  - Tap card: Expands subscription details and masked secret.
  - Swipe Left: Prompts confirmation and deletes webhook via `DELETE /api/v1/webhooks/{id}`.
  - Tap FAB: Navigates to `/(settings)/webhooks/new`.
  - Pull-to-refresh: Refetches webhooks.
- **States:**
  - Loading: 3-row skeleton cards.
  - Empty: "No webhooks configured" with "Register Webhook" button.
  - Error: Error state with retry button.
- **Navigation:** Arrives from Settings. Routes to `/(settings)/webhooks/[id]/deliveries` and `/(settings)/webhooks/new`.
- **Mobile adaptation notes:** Secret key masked by default with reveal/copy toggle.

---

### 5.2 Delivery Logs & Diagnostics (`/(settings)/webhooks/[id]/deliveries`)
- **Maps to web:** Delivery history drawer in `src/app/(app)/webhooks/page.tsx`.
- **Layout:** Header showing destination URL and overall success rate, FlatList of delivery attempts with HTTP status badges (200 OK green vs 404/500/timeout red), event name, duration in ms, timestamp, and expandable response body payload accordion.
- **Components:**
  | Mobile component | Based on web component | Props | NativeWind classes |
  |---|---|---|---|
  | `DeliveriesHero` | Header banner | `url: string` | `p-4 bg-card border-b border-border` |
  | `DeliveryAttemptCard` | Log item | `log: WebhookDeliveryLogDto` | `p-4 bg-card rounded-xl border border-border mb-2` |
  | `HttpStatusBadge` | Status code pill | `code?: number, error?: string` | `px-2 py-0.5 rounded font-mono text-xs` |
  | `ResponseBodySnippet` | Expandable code block | `snippet?: string` | `p-2 bg-muted/40 rounded font-mono text-xs mt-2` |
- **Data shown / fields:**
  | Field | Type | Format | Source API field |
  |---|---|---|---|
  | Event Type | String | Monospace tag (e.g. `work_order.completed`) | `eventType` |
  | HTTP Status | Number | `200`, `500`, `504` or `Failed` | `statusCode` |
  | Latency | Number | Duration in milliseconds (e.g. `142ms`) | `durationMs` |
  | Error Message | String | Error text | `error` |
  | Response Body | String | Truncated response snippet | `responseBody` |
  | Timestamp | String | Relative timestamp (`"5 minutes ago"`) | `createdAt` |
- **Actions:**
  - Pull-to-refresh: Refetches latest deliveries.
  - Tap log row: Toggles expanded full response body snippet.
- **States:**
  - Loading: Skeleton list items.
  - Empty: "No delivery attempts recorded yet".
- **Navigation:** Back button returns to `/(settings)/webhooks`.
- **Mobile adaptation notes:** Monospace response inspection optimized for mobile screens.

---

### 5.3 Register Webhook (`/(settings)/webhooks/new`)
- **Maps to web:** Webhook creation modal dialog.
- **Layout:** Form with HTTPS callback URL input, optional description, event selector checklist (`work_order.created`, `work_order.updated`, `work_order.completed`, `request.created`, `request.approved`, `asset.updated`, `pm.triggered`), select-all events button, and "Register Webhook" button. After creation, presents an alert card with the one-time HMAC-SHA256 signing secret and copy button.
- **Components:**
  | Mobile component | Based on web component | Props | NativeWind classes |
  |---|---|---|---|
  | `FormField` | Input | `label: string, error?: string` | `mb-3` |
  | `EventChecklist` | Checkbox group | `selectedEvents: string[], onChange` | `space-y-2 mb-4` |
  | `SecretRevealModal` | Modal dialog | `secret: string, onDismiss` | `p-6 bg-card rounded-2xl` |
  | `RegisterActionBar` | Bottom sticky bar | `onSubmit: () => void, isSubmitting: boolean` | `p-4 bg-card border-t border-border` |
- **Form fields (if any):**
  | Field | Control | Required | Validation | Error message |
  |---|---|---|---|---|
  | Callback URL | TextInput (url) | Yes | Valid HTTPS URL | "Must be a valid HTTPS URL" |
  | Events | Multi-select checkboxes | Yes | At least 1 event selected | "At least one event required" |
  | Description | TextInput (multiline) | No | Max 500 characters | "Description too long" |
- **Actions:**
  - Tap "Register Webhook": Submits `POST /api/v1/webhooks`.
  - On Success: Opens `SecretRevealModal` showing HMAC secret; user must copy secret before dismissing back to webhooks list.
- **Navigation:** Dismisses back to list upon completing secret review.
- **Mobile adaptation notes:** Guard modal ensures HMAC secret is copied to clipboard before leaving.

---

## 6. Mobile-native opportunities
- **Clipboard & Haptics:** One-tap copy of the HMAC signing secret with haptic success tick.
- **Push Alerts for Delivery Failures:** Push notification alert if consecutive webhook delivery failures exceed threshold.

## 7. Offline & sync
- **Online required:** Webhook creation and log inspection require live server communication.
- **Read-only cache:** Subscription list cached for 5 minutes in TanStack Query.

## 8. Accessibility
- 44pt minimum touch targets for all checkboxes and log accordions.
- Screen reader accessibility labels for HTTP status codes (e.g. "Status 200 Success", "Status 500 Internal Error").
- Contrast compliant monospaced text.

## 9. Open questions
- `UNKNOWN — needs confirmation`: Does the webhook service support manual redelivery/replay of failed webhook deliveries from mobile?
- `UNKNOWN — needs confirmation`: Can webhook URLs use non-standard ports or HTTP for local staging environments?

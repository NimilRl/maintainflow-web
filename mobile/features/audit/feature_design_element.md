# Audit Log — Mobile Design Spec

## 1. Purpose
The Audit Log provides an immutable compliance ledger tracking all administrative actions, work order approvals, equipment status transitions, user invitations, and security configuration changes. On mobile, it allows plant managers, security officers, and tenant administrators to inspect recent system modifications, review security events, and verify compliance records while away from their desks.

## 2. Users & permissions
- **Allowed Roles:** `owner`, `admin` (source: `canManageSettings` in `src/app/(app)/audit-log/page.tsx:46` and `navConfig.ts:291`).
- **Restricted Roles:** `manager`, `technician`, `requester`, `operator`, `viewer` are barred from accessing system audit records.

## 3. Web reference
- **Web routes:** `/audit-log` (`src/app/(app)/audit-log/page.tsx`)
- **Key web components/files:**
  - `src/features/audit/hooks/useAuditLogs.ts`
  - `src/app/(app)/audit-log/page.tsx` (`ActionBadge`, `AuditLogContent`)
  - `src/lib/api/generated/audit-logs/audit-logs.ts`

## 4. Section & theme
- **Section:** `admin`
- **Section color tokens:**
  - `--section-admin-fg`: Warm stone foreground text and shield/scroll icons
  - `--section-admin-tint`: Warm stone tinted card backgrounds
  - `--section-admin-solid`: Solid stone accents
  - `--section-admin-on`: High-contrast text on solid admin background
- **Semantic tokens:** Fully styled using `bg-background`, `bg-card`, `text-foreground`, `text-muted-foreground`, `border-border`, `bg-primary`, `text-success` (creates), `text-info` (updates), `text-danger` (deletions), `text-warning` (approvals).

## 5. Screens

### 5.1 Audit Log Timeline Screen (route: `/(tabs)/admin/audit-log`)
- **Maps to web:** `AuditLogContent` (`src/app/(app)/audit-log/page.tsx`)
- **Layout:**
  - Header: Back button, Title ("Audit Trail"), Refresh button, Filter toggle button
  - Filter Bar (expandable): Entity Type chip, Action Type chip, Date Range picker
  - FlashList of Audit Events:
    - Left: Action badge (`CREATE`, `UPDATE`, `DELETE`, `LOGIN`, `APPROVE`)
    - Center: Target entity type & truncated ID, User email/name, Action summary
    - Right: Relative timestamp (`10m ago`, `2h ago`)
  - Infinite scroll cursor loader: "Loading older events..."
- **Components:**
  | Mobile component | Based on web component | Props | NativeWind classes |
  |---|---|---|---|
  | `AuditEventCard` | Web table row | `log: AuditLogEntry`, `onPress` | `bg-card border border-border rounded-xl p-3.5 mb-2.5 shadow-sm` |
  | `ActionBadge` | Web `ActionBadge` | `action: string` | `rounded px-2 py-0.5 text-[10px] font-bold border uppercase tracking-wider` |
  | `FilterBottomSheet` | Filter state | `filters`, `onApplyFilters` | `bg-card rounded-t-2xl p-4` |
- **Data shown / fields:**
  | Field | Type | Format | Source API field |
  |---|---|---|---|
  | Action Verb | string | Colored badge | `action` |
  | Entity Type | string | Capitalized text (`WorkOrder`, `Asset`, `User`) | `entityType` |
  | Entity ID | uuid | Truncated `...b4c5` | `entityId` |
  | User Responsible | string | Email or User full name | `userEmail` / `userId` |
  | Timestamp | ISO date | Relative + exact formatted date | `createdAt` |
  | Change Metadata | object | Summary of modified keys | `metadata` |
- **Form fields (if any):** Entity Type search (`TextInput`), Action picker (`Picker`), Date Range picker (`DatePicker`).
- **Actions:**
  - Tap event card: navigates to Audit Entry Inspector (`/admin/audit-log/[id]`)
  - Pull-to-refresh: resets cursor to beginning and refreshes latest logs
  - Scroll to bottom: loads next page using cursor pagination (`cursor: lastItem.id`)
- **States:**
  - Loading: 5 timeline shimmer skeleton rows
  - Empty: ScrollText icon, "No audit events found"
  - Error: ErrorState with retry button
  - Restricted: ShieldAlert icon, "Access restricted to Owners and Admins"
- **Navigation:** Comes from Settings / Admin tab; exit to detail inspector.

---

### 5.2 Audit Entry Inspector & Payload Diff Screen (route: `/admin/audit-log/[id]`)
- **Maps to web:** Metadata expandable view (`metadata?: Record<string, unknown>`)
- **Layout:**
  - Header: Back button, Title ("Audit Record #[id]"), Share JSON button
  - Event Overview Card: Action badge, Entity Type, Entity UUID, User Email, Client IP, User-Agent
  - Payload Diff Container: Formatted JSON tree view or Before/After property comparison
- **Components:**
  | Mobile component | Based on web component | Props | NativeWind classes |
  |---|---|---|---|
  | `AuditMetaCard` | Detail view | `log: AuditLogEntry` | `bg-card border border-border rounded-xl p-4 mb-4` |
  | `JsonPayloadViewer` | Pre codeblock | `metadata: Record<string, unknown>` | `bg-muted/60 p-3 rounded-lg border border-border font-mono text-xs` |
- **Data shown / fields:**
  | Field | Type | Format | Source API field |
  |---|---|---|---|
  | Full Audit ID | uuid | Monospace text | `id` |
  | User IP & Agent | string | Small monospace | `metadata.ip`, `metadata.userAgent` |
  | Changed Properties | key-value | Diff tree | `metadata.diff` or `metadata.payload` |
- **Actions:** Tap "Copy ID", Tap "Share Record" (exports sanitized log snippet via share sheet).
- **Navigation:** Back button returns to audit timeline.

## 6. Mobile-native opportunities
- **Share Sheet:** Export JSON audit payload or email compliance records directly from device.
- **Haptics:** Light haptic tick when expanding nested JSON keys.

## 7. Offline & sync
- **Offline Behavior:** Read-only snapshot of recently fetched audit logs. Audit logging is an immutable server ledger; offline mutations are not permitted.
- **Conflict Rule:** Server-only.

## 8. Accessibility
- All action badges have high contrast text matching WCAG AA standards in light and dark modes.
- Monospace IDs have copy buttons with clear screen reader announcements ("Audit ID copied to clipboard").

## 9. Open questions
- `UNKNOWN — needs confirmation`: Does the backend support exporting audit logs directly as CSV from the mobile API, or must the client aggregate downloaded pages?
- `UNKNOWN — needs confirmation`: What is the default retention period for audit logs (e.g. 90 days, 1 year, indefinite)?

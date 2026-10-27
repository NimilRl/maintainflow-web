# Escalation Rules — Mobile Design Spec

## 1. Purpose
Escalation Rules automate SLA compliance, alerting, and supervisory reassignments for neglected, overdue, or high-priority Work Orders and Purchase Orders. On mobile, maintenance directors and plant managers can inspect active escalation policies, toggle emergency rule triggers, and build custom multi-condition escalation chains directly from the facility floor.

## 2. Users & permissions
- **Allowed Roles:** `owner`, `admin` (source: `src/components/layout/navConfig.ts:321` and `canManageSettings` in `src/app/(app)/escalation-rules/page.tsx:29`).
- **Restricted Roles:** `manager`, `technician`, `requester`, `operator`, `viewer` cannot configure SLA escalation rules.

## 3. Web reference
- **Web routes:** `/escalation-rules` (`src/app/(app)/escalation-rules/page.tsx`)
- **Key web components/files:**
  - `src/features/escalation-rules/hooks/useEscalationRules.ts`
  - `src/app/(app)/escalation-rules/page.tsx` (`RuleCard`, `RuleDialog`, `ConditionRow`)
  - `src/lib/api/generated/escalation-rules/escalation-rules.ts`
  - `src/features/escalation-rules/types.ts`

## 4. Section & theme
- **Section:** `admin`
- **Section color tokens:**
  - `--section-admin-fg`: Warm stone header text and bell icons
  - `--section-admin-tint`: Soft background tint for rule condition tags
  - `--section-admin-solid`: Primary trigger buttons and toggle switches
  - `--section-admin-on`: High-contrast foreground
- **Semantic tokens:** Built exclusively using `bg-background`, `bg-card`, `text-foreground`, `text-muted-foreground`, `border-border`, `bg-primary`, `text-warning`, `text-danger`.

## 5. Screens

### 5.1 Escalation Rules Directory Screen (route: `/(tabs)/admin/escalations`)
- **Maps to web:** `EscalationRulesPage` (`src/app/(app)/escalation-rules/page.tsx`)
- **Layout:**
  - Header: Back button, Title ("Escalation Rules"), Subtitle ("Automated SLA alerts"), "+ New Rule" button
  - Target Filter Pills: `All` | `Work Orders` | `Purchase Orders`
  - FlashList of Rule Cards:
    - Target badge (`Work Order` / `Purchase Order`)
    - Active toggle switch (`Switch`)
    - Condition logic chips (e.g. `Priority = high`, `Age >= 4h`, `Overdue = true`)
    - Destination target banner ("Escalate to: Lead Technician Role" or specific User)
    - Edit and Delete icon buttons
  - FAB button: "+ Create Rule"
- **Components:**
  | Mobile component | Based on web component | Props | NativeWind classes |
  |---|---|---|---|
  | `EscalationRuleCard` | `RuleCard` in web page | `rule: EscalationRule`, `onToggle`, `onEdit`, `onDelete` | `bg-card border border-border rounded-xl p-4 mb-3 shadow-sm` |
  | `ConditionChip` | Web condition badge | `condition: EscalationConditionDto` | `bg-muted/70 rounded-md px-2 py-1 text-xs border border-border/60 mr-1.5 mb-1.5` |
  | `ActiveRuleSwitch` | Native `Switch` | `value: boolean`, `onValueChange` | `scale-90` |
- **Data shown / fields:**
  | Field | Type | Format | Source API field |
  |---|---|---|---|
  | Target Entity | enum | Badge (`work_order`, `purchase_order`) | `appliesTo` |
  | Is Active | boolean | Toggle switch state | `isActive` |
  | Conditions | array | Visual logic chips | `conditions` |
  | Target User / Role | string | Escalation destination name | `escalateToUserId` / `escalateToRoleId` |
- **Form fields:** Entity filter pills.
- **Actions:**
  - Tap toggle switch: immediately calls `PATCH /api/v1/escalation-rules/{id}` with `{ isActive: !current }`
  - Tap card: opens Rule Builder Sheet (`/admin/escalations/rule-builder?id=[id]`)
  - Tap delete: prompts confirmation dialog -> calls `DELETE /api/v1/escalation-rules/{id}`
  - Pull-to-refresh: refetches list
- **States:** Loading shimmer, empty state ("No escalation rules active"), error state.
- **Navigation:** Comes from Settings / Admin tab; exit to rule builder.

---

### 5.2 Rule Builder & Condition Configurator Sheet (route: `/admin/escalations/rule-builder`)
- **Maps to web:** `RuleDialog` & `ConditionRow` (`src/app/(app)/escalation-rules/page.tsx:43-160`)
- **Layout:**
  - Header: Drag handle, Title ("Create Escalation Rule" / "Edit Rule")
  - Section 1 (Applies To): Target entity picker (`Work Order` or `Purchase Order`)
  - Section 2 (Trigger Conditions):
    - List of dynamic condition rows (`Field`, `Operator`, `Value`)
    - "+ Add Condition" button
  - Section 3 (Escalation Destination):
    - Radio toggle: Escalate to User OR Escalate to Role
    - Searchable User picker / Role picker
  - Section 4 (Activation): "Active immediately" switch
  - Bottom Bar: Cancel (outline), Submit ("Save Rule")
- **Components:**
  | Mobile component | Based on web component | Props | NativeWind classes |
  |---|---|---|---|
  | `ConditionBuilderRow` | `ConditionRow` in web | `index`, `control`, `onRemove` | `bg-muted/40 p-2.5 rounded-lg border border-border mb-2` |
  | `FieldSelector` | Web Select trigger | `value`, `onSelect` | `h-9 bg-card border border-border rounded px-2 text-xs` |
- **Form fields:**
  | Field | Control | Required | Validation | Error message |
  |---|---|---|---|---|
  | `appliesTo` | Segment picker | yes | `work_order` \| `purchase_order` | "Target entity required" |
  | `conditions` | Dynamic list | yes | Min 1 condition | "At least one condition required" |
  | `conditions[].field` | BottomSheet picker | yes | `priority`, `status`, `age_hours`, `overdue`, `unassigned` | — |
  | `conditions[].op` | BottomSheet picker | yes | `eq`, `in`, `gte` | — |
  | `conditions[].value` | `TextInput` | yes | String value | "Value required" |
  | `escalateToUserId` | User picker | no | UUID | — |
  | `escalateToRoleId` | Role picker | no | UUID | "Must specify either User or Role" |
  | `isActive` | Switch | yes | boolean | — |
- **Actions:** Submit calls `POST /api/v1/escalation-rules` or `PATCH /api/v1/escalation-rules/{id}`.
- **States:** Idle, validating, saving spinner, conflict warning.
- **Navigation:** Modal sheet dismisses back to rules list.

## 6. Mobile-native opportunities
- **Toggle Haptics:** Native switch haptic feedback when toggling rule activation.
- **Push Notification Testing:** Test rule execution by sending sample push notifications to target devices.

## 7. Offline & sync
- **Offline Behavior:** Rules are cached locally for review; rule creation and modifications require active connection.
- **Conflict Rule:** Server-wins.

## 8. Accessibility
- All toggle switches have accessible names (e.g. `accessibilityLabel="Toggle rule for Work Orders with high priority"`).
- Minimum 44×44 pt touch target on remove condition buttons and select triggers.

## 9. Open questions
- `UNKNOWN — needs confirmation`: When a rule triggers, does it send SMS, Push notification, Email, or all three to the designated user/role?
- `UNKNOWN — needs confirmation`: What frequency does the background escalation cron run (e.g. every 5 minutes, every hour)?

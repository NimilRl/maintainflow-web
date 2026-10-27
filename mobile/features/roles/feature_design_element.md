# Roles — Mobile Design Spec

## 1. Purpose
Enables organization administrators to view and manage security roles, access policies, and permission sets. Mobile administrators can audit system roles (`Admin`, `Technician`, `Requester`), create custom roles, and configure feature access entitlements directly from their mobile device.

## 2. Users & permissions
- **Super Admin / Admin (`canManageSettings`):** Full control. Can list roles, view permission matrix, create custom roles, update role permissions, and delete unused custom roles.
- **System Roles (`isSystemRole: true`):** Protected from modification or deletion.
- **Other Users (Technician, Requester):** No access to role configuration screens.

## 3. Web reference
- Web routes: `/roles` (Roles and permissions management screen)
- Key web components/files:
  - [RolesPage](file:///e:/antigravity%20demo/frontend/maintainflow-web/src/app/(app)/roles/page.tsx)
  - [useRoles.ts](file:///e:/antigravity%20demo/frontend/maintainflow-web/src/features/roles/hooks/useRoles.ts)
  - Generated API: `src/lib/api/generated/roles/roles.ts`

## 4. Section & theme
- Section color token: admin (`--section-admin-base`, `--section-admin-accent`, `--section-admin-subtle`).
- Semantic tokens: `bg-background`, `bg-card`, `text-foreground`, `text-muted-foreground`, `border-border`, `bg-primary`, `text-success`, `text-warning`, `text-danger`, `text-info`. The mobile app supports all themes (Warm Paper, Ocean, Graphite, Forest, Indigo, Slate, Burgundy) in light and dark modes.

## 5. Screens

### 5.1 Roles List (`/(settings)/roles`)
- **Maps to web:** `src/app/(app)/roles/page.tsx`.
- **Layout:** Header with back navigation to Settings, info banner explaining role assignment, search bar for filtering roles, FlatList of role cards displaying system badge or custom tag, permission count pill, and FAB `+` to add a custom role.
- **Components:**
  | Mobile component | Based on web component | Props | NativeWind classes |
  |---|---|---|---|
  | `RolesHeader` | Page header | `title: string, onBack: () => void` | `p-4 bg-card border-b border-border flex-row items-center` |
  | `RoleCard` | Role card | `role: RoleResponseDto, onEdit, onDelete, onPress` | `p-4 bg-card rounded-xl border border-border mb-3` |
  | `SystemRoleBadge` | Badge | `isSystem: boolean` | `px-2 py-0.5 rounded-full text-xs font-medium` |
  | `PermissionCountPill` | Pill badge | `count: number` | `px-2 py-0.5 bg-muted/30 rounded text-xs text-muted-foreground` |
  | `FloatingActionButton` | FAB | `onPress: () => void` | `absolute bottom-6 right-6 w-14 h-14 rounded-full bg-primary items-center justify-center shadow-lg` |
- **Data shown / fields:**
  | Field | Type | Format | Source API field |
  |---|---|---|---|
  | Role Name | String | Bold heading | `name` |
  | System Role | Boolean | Lock icon + "System" badge | `isSystemRole` |
  | Permissions Count | Number | "X permissions enabled" | `rolePermissions.length` |
  | Description | String | Muted text | `description` |
- **Actions:**
  - Tap role card: Navigates to `/(settings)/roles/[id]` to inspect full permission breakdown.
  - Tap "Edit" (custom roles only): Navigates to edit screen `/(settings)/roles/[id]/edit`.
  - Tap "Delete" (custom roles only): Prompts confirmation dialog and calls `DELETE /api/v1/roles/{id}`.
  - Pull-to-refresh: Refetches roles from server.
- **States:**
  - Loading: 4-row skeleton cards.
  - Empty: "No custom roles created yet".
  - Error: Error state with retry button.
- **Navigation:** Arrives from `/(tabs)/settings`. Routes to `/(settings)/roles/new` and `/(settings)/roles/[id]`.
- **Mobile adaptation notes:** Swipe actions to edit or delete custom roles; system roles display prominent lock icon to communicate immutability.

---

### 5.2 Role Detail & Permission Matrix (`/(settings)/roles/[id]`)
- **Maps to web:** Role detail / permissions viewer dialog.
- **Layout:** Header showing role name and system badge, role description card, grouped list of permissions by category (Work Orders, Assets, Inventory, Preventive Maintenance, Admin Settings) with enabled checkmark indicators.
- **Components:**
  | Mobile component | Based on web component | Props | NativeWind classes |
  |---|---|---|---|
  | `RoleDetailHero` | Hero section | `role: RoleResponseDto` | `p-5 bg-card border-b border-border` |
  | `PermissionCategorySection` | Group header | `title: string` | `px-4 py-2 bg-muted/20 font-semibold text-xs uppercase text-muted-foreground` |
  | `PermissionItemRow` | Row item | `keyName: string, description: string, granted: boolean` | `flex-row items-center justify-between p-3.5 bg-card border-b border-border` |
- **Data shown / fields:**
  | Field | Type | Format | Source API field |
  |---|---|---|---|
  | Permission Key | String | Monospace code (e.g. `work_orders:create`) | `permission.key` |
  | Permission Description | String | Descriptive sentence | `permission.description` |
  | Status | Boolean | Green checkmark or grey cross | Granted status |
- **Actions:**
  - Tap "Edit Role" (custom roles only): Navigates to edit screen.
- **States:**
  - Loading: Skeleton list.
- **Navigation:** Back button returns to `/(settings)/roles`.
- **Mobile adaptation notes:** Categorizes granular permissions into collapsible mobile accordions.

---

### 5.3 Create / Edit Role Form (`/(settings)/roles/new`, `/(settings)/roles/[id]/edit`)
- **Maps to web:** `RoleDialog` in `src/app/(app)/roles/page.tsx`.
- **Layout:** Form with role name input, description textarea, searchable permission switch list with select-all buttons per module, and sticky "Save Role" button in bottom bar.
- **Components:**
  | Mobile component | Based on web component | Props | NativeWind classes |
  |---|---|---|---|
  | `FormField` | Input | `label: string, error?: string` | `mb-4` |
  | `PermissionToggleSwitch` | Switch component | `label: string, checked: boolean, onToggle` | `flex-row items-center justify-between p-3 bg-card rounded-lg border border-border mb-2` |
  | `SaveActionBar` | Bottom bar | `onSave: () => void, isSubmitting: boolean` | `p-4 bg-card border-t border-border` |
- **Form fields (if any):**
  | Field | Control | Required | Validation | Error message |
  |---|---|---|---|---|
  | Role Name | TextInput | Yes | Min 1 char, max 100 | "Role name is required" |
  | Description | TextInput (multiline) | No | Max 500 chars | "Description too long" |
  | Permission Keys | Switch toggles | No | Array of valid permission keys | "Invalid permission key" |
- **Actions:**
  - Toggle Switch: Enables or disables permission key for custom role.
  - Tap "Save Role": Dispatches `POST /api/v1/roles` (or `PATCH /api/v1/roles/{id}`), displays toast, and returns to roles feed.
- **States:**
  - Loading: Save button shows spinning indicator.
- **Navigation:** Dismisses back to `/(settings)/roles`.
- **Mobile adaptation notes:** Sticky bottom bar keeps action accessible while scrolling through permissions checklist.

---

## 6. Mobile-native opportunities
- **Haptics:** Haptic feedback when toggling permissions switches and deleting custom roles.
- **Biometric Guard:** Optional Face ID / fingerprint prompt before entering admin security role configuration.

## 7. Offline & sync
- **Online required for mutations:** Role creation, updates, and deletions require active network connection to prevent privilege divergence.
- **Read-only cache:** Role list cached for 15 minutes in TanStack Query for offline assignment dropdowns.

## 8. Accessibility
- 44pt minimum touch targets for all permission switches and action buttons.
- High contrast compliant tokens across all color themes.
- Accessible switch state announced by screen readers (`accessibilityRole="switch"`).

## 9. Open questions
- `UNKNOWN — needs confirmation`: Can roles assigned to active users be edited, or must all assigned users be unassigned first?
- `UNKNOWN — needs confirmation`: Is there a dedicated endpoint to fetch the full catalog of available system permissions, or is it inferred from existing roles?

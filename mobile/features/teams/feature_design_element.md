# Teams — Mobile Design Spec

## 1. Purpose
Enables facility and maintenance managers to organize technicians and contractors into functional crews (e.g., Electrical, HVAC, Mechanical, Night Shift). Facilitates multi-technician dispatch, group work-order assignments, and team workload visibility.

## 2. Users & permissions
- **Admin / Maintenance Manager (`canManageSettings`):** Full management access. Can create teams, update team names, add or remove technician members, and delete teams.
- **Technicians & Requesters:** View-only access to team rosters and team assignments.

## 3. Web reference
- Web routes: `/teams` (Maintenance teams management)
- Key web components/files:
  - [TeamsContent](file:///e:/antigravity%20demo/frontend/maintainflow-web/src/app/(app)/teams/page.tsx)
  - [TeamForm.tsx](file:///e:/antigravity%20demo/frontend/maintainflow-web/src/features/teams/components/TeamForm.tsx)
  - [useTeams.ts](file:///e:/antigravity%20demo/frontend/maintainflow-web/src/features/teams/hooks/useTeams.ts)
  - Generated API: `src/lib/api/generated/teams/teams.ts`

## 4. Section & theme
- Section color token: admin (`--section-admin-base`, `--section-admin-accent`, `--section-admin-subtle`).
- Semantic tokens: `bg-background`, `bg-card`, `text-foreground`, `text-muted-foreground`, `border-border`, `bg-primary`, `text-success`, `text-warning`, `text-danger`, `text-info`. The mobile app supports all themes (Warm Paper, Ocean, Graphite, Forest, Indigo, Slate, Burgundy) in light and dark modes.

## 5. Screens

### 5.1 Teams Directory (`/(settings)/teams`)
- **Maps to web:** `src/app/(app)/teams/page.tsx`.
- **Layout:** Header with page title and team counter, search input bar, FlatList of team cards displaying team name, member avatar stack, member count pill, and FAB `+` to create a new team.
- **Components:**
  | Mobile component | Based on web component | Props | NativeWind classes |
  |---|---|---|---|
  | `TeamsSearchBar` | Input bar | `search: string, onSearchChange: (s: string) => void` | `p-3 bg-card border-b border-border` |
  | `TeamCard` | Team list item | `team: Team, onPress, onEdit, onDelete` | `p-4 bg-card rounded-xl border border-border mb-3` |
  | `MemberAvatarStack` | Avatar group | `members: UserSummary[]` | `flex-row -space-x-2` |
  | `MemberCountPill` | Pill badge | `count: number` | `px-2 py-0.5 bg-muted/40 rounded-full text-xs text-muted-foreground` |
  | `FloatingActionButton` | FAB | `onPress: () => void` | `absolute bottom-6 right-6 w-14 h-14 rounded-full bg-primary items-center justify-center shadow-lg` |
- **Data shown / fields:**
  | Field | Type | Format | Source API field |
  |---|---|---|---|
  | Team Name | String | Bold heading | `name` |
  | Member Count | Number | "X members" | `members.length` |
  | Member Avatars | Array | Overlapping avatar circles | `members[].firstName`, `members[].lastName` |
  | Created At | String | Date string | `createdAt` |
- **Actions:**
  - Tap team card: Navigates to team roster detail `/(settings)/teams/[id]`.
  - Swipe Right: Quick trigger to edit team name or members.
  - Swipe Left: Quick trigger to delete team with confirmation alert.
  - Tap FAB: Navigates to `/(settings)/teams/new`.
  - Pull-to-refresh: Refetches teams list.
- **States:**
  - Loading: 4-row skeleton cards.
  - Empty: "No maintenance teams found" with "Create Team" button.
  - Error: Error state with retry button.
- **Navigation:** Arrives from Settings. Routes to `/(settings)/teams/[id]` and `/(settings)/teams/new`.
- **Mobile adaptation notes:** Avatar stack gives immediate visual indication of crew size and member composition.

---

### 5.2 Team Detail & Member Roster (`/(settings)/teams/[id]`)
- **Maps to web:** Team member drawer / detail modal.
- **Layout:** Header with team title and quick edit button, site location badge, roster summary, and FlatList of member cards showing user name, email, phone call button, and remove member action.
- **Components:**
  | Mobile component | Based on web component | Props | NativeWind classes |
  |---|---|---|---|
  | `TeamHero` | Hero section | `team: Team` | `p-5 bg-card border-b border-border` |
  | `MemberRow` | User list row | `member: TeamMember, onCall, onRemove` | `p-3.5 bg-card rounded-xl border border-border mb-2 flex-row items-center justify-between` |
  | `AddMemberButton` | Outline button | `onPress: () => void` | `w-full py-2.5 border border-dashed border-primary rounded-xl items-center my-3` |
- **Data shown / fields:**
  | Field | Type | Format | Source API field |
  |---|---|---|---|
  | Member Full Name | String | Text | `firstName lastName` |
  | Email Address | String | Email | `email` |
  | Role Badge | String | Pill badge | Member role |
- **Actions:**
  - Tap Phone / Email: Launches native phone dialer or email client.
  - Tap "Add Members": Opens user picker modal to add technicians to this crew.
  - Tap "Remove Member": Prompts confirmation and calls `PATCH /api/v1/teams/{id}` with updated member IDs.
- **Navigation:** Back button returns to `/(settings)/teams`.
- **Mobile adaptation notes:** 1-tap call button allows field managers to phone crew members instantly.

---

### 5.3 Create / Edit Team (`/(settings)/teams/new`, `/(settings)/teams/[id]/edit`)
- **Maps to web:** `TeamForm.tsx`.
- **Layout:** Clean form with team name input, site selector dropdown, searchable technician multi-select list with checkboxes, and sticky "Save Team" button in bottom bar.
- **Components:**
  | Mobile component | Based on web component | Props | NativeWind classes |
  |---|---|---|---|
  | `FormField` | Input | `label: string, error?: string` | `mb-4` |
  | `TechnicianMultiPicker` | Multi-select sheet | `selectedIds: string[], onChange` | `p-3 bg-card border border-border rounded-lg` |
  | `SaveActionBar` | Bottom sticky bar | `onSave: () => void, isSubmitting: boolean` | `p-4 bg-card border-t border-border` |
- **Form fields (if any):**
  | Field | Control | Required | Validation | Error message |
  |---|---|---|---|---|
  | Team Name | TextInput | Yes | Min 1 char, max 255 | "Team name is required" |
  | Site | BottomSheet select | No | Valid site UUID | "Please select a valid site" |
  | Members | Multi-select checkboxes | No | Array of valid user UUIDs | "Invalid member selection" |
- **Actions:**
  - Tap "Save Team": Submits `POST /api/v1/teams` or `PATCH /api/v1/teams/{id}`, displays toast, and returns to list.
- **States:**
  - Submitting: Loading indicator on save button.
- **Navigation:** Dismisses back to `/(settings)/teams`.
- **Mobile adaptation notes:** Multi-select technician sheet with avatar search.

---

## 6. Mobile-native opportunities
- **Direct Phone & SMS Dispatch:** 1-tap call or text triggers (`tel:`, `sms:`) from team roster rows.
- **Haptics:** Haptic feedback when selecting technicians and confirming team deletion.

## 7. Offline & sync
- **Teams list cached:** Cached for 10 minutes in TanStack Query for offline work-order assignment selectors.
- **Mutations require online:** Creating, editing, or deleting teams requires active network connection.

## 8. Accessibility
- Minimum 44pt touch targets on all form fields, member call icons, and swipe action buttons.
- VoiceOver / TalkBack announcements for team member additions/removals.

## 9. Open questions
- `UNKNOWN — needs confirmation`: Can a technician belong to multiple teams concurrently?
- `UNKNOWN — needs confirmation`: Does deleting a team unassign or block existing work orders assigned to that team?

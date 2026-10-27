# Users — Mobile Design Spec

## 1. Purpose
Provides organizational teammate administration, role and facility access assignments, invitation lifecycle management, and technician certifications/skills tracking. Field supervisors can quickly look up technician qualifications, invite new contractors or apprentices, and manage account statuses.

## 2. Users & permissions
- **Super Admin / Admin (`canManageSettings`):** Can view all users, send email invitations (`POST /api/v1/users/invite`), resend/cancel pending invites, edit roles, suspend/reactivate users, soft-delete accounts, and add certifications to technicians.
- **Maintenance Manager:** Can view user profiles, verify skills/certifications, and assign site access.
- **Technicians & Requesters:** View colleague contact cards in team directory; cannot manage user accounts or permissions.

## 3. Web reference
- Web routes: `/users` (Teammates & permissions directory)
- Key web components/files:
  - [UsersPage](file:///e:/antigravity%20demo/frontend/maintainflow-web/src/app/(app)/users/page.tsx)
  - [UsersTable.tsx](file:///e:/antigravity%20demo/frontend/maintainflow-web/src/features/users/components/UsersTable.tsx)
  - [InviteUserDialog.tsx](file:///e:/antigravity%20demo/frontend/maintainflow-web/src/features/users/components/InviteUserDialog.tsx)
  - [InviteUserForm.tsx](file:///e:/antigravity%20demo/frontend/maintainflow-web/src/features/users/components/InviteUserForm.tsx)
  - [useUsers.ts](file:///e:/antigravity%20demo/frontend/maintainflow-web/src/features/users/hooks/useUsers.ts)
  - Generated API: `src/lib/api/generated/users/users.ts`

## 4. Section & theme
- Section color token: admin (`--section-admin-base`, `--section-admin-accent`, `--section-admin-subtle`).
- Semantic tokens: `bg-background`, `bg-card`, `text-foreground`, `text-muted-foreground`, `border-border`, `bg-primary`, `text-success`, `text-warning`, `text-danger`, `text-info`. The mobile app supports all themes (Warm Paper, Ocean, Graphite, Forest, Indigo, Slate, Burgundy) in light and dark modes.

## 5. Screens

### 5.1 Teammates Directory (`/(settings)/users`)
- **Maps to web:** `src/app/(app)/users/page.tsx` & `UsersTable.tsx`.
- **Layout:** Search bar across name/email/role, status segment tabs (`All`, `Active`, `Invited`, `Suspended`), FlatList/FlashList of user cards showing user avatar, full name, role badge, primary facility tag, and FAB `+` button to invite teammate.
- **Components:**
  | Mobile component | Based on web component | Props | NativeWind classes |
  |---|---|---|---|
  | `UserSearchBar` | FilterBar | `query: string, onChange: (s: string) => void` | `p-3 bg-card border-b border-border` |
  | `StatusTabs` | Horizontal tabs | `active: string, onSelect: (s: string) => void` | `flex-row gap-2 px-4 py-2` |
  | `UserCard` | Table row | `user: User, onPress, onAction` | `p-4 bg-card rounded-xl border border-border mb-3 flex-row items-center justify-between` |
  | `UserAvatar` | `UserAvatar` | `firstName: string, lastName: string, avatarUrl?: string` | `w-11 h-11 rounded-full bg-primary/20 items-center justify-center` |
  | `RoleBadge` | `RoleBadge` | `roleName: string` | `px-2 py-0.5 rounded text-xs font-semibold` |
  | `UserStatusPill` | Status indicator | `status: string` | `px-2 py-0.5 rounded-full text-[11px]` |
  | `FloatingActionButton` | FAB | `icon: UserPlus, onPress: () => void` | `absolute bottom-6 right-6 w-14 h-14 rounded-full bg-primary items-center justify-center shadow-lg` |
- **Data shown / fields:**
  | Field | Type | Format | Source API field |
  |---|---|---|---|
  | Full Name | String | Bold text | `firstName` `lastName` |
  | Email Address | String | Muted text | `email` |
  | Role | String | Role badge | `siteAccess[0].role.name` |
  | Facility Site | String | Site tag with map pin | `siteAccess[0].site.name` |
  | Status | Enum | `active`, `invited`, `suspended` | `status` |
  | Last Active | String | Relative timestamp (`"Yesterday"`) | `lastLoginAt` |
- **Actions:**
  - Tap user card: Navigates to user profile & skills `/(settings)/users/[id]`.
  - Swipe Right: Quick trigger to resend invitation (for `invited` users) or phone call (for `active` users).
  - Swipe Left: Quick trigger to suspend / reactivate user.
  - Tap FAB: Navigates to `/(settings)/users/invite`.
  - Pull-to-refresh: Refetches user directory.
- **States:**
  - Loading: 5-row skeleton cards.
  - Empty: "No teammates found matching criteria".
  - Error: Error state with retry button.
- **Navigation:** Arrives from Settings. Routes to detail `/(settings)/users/[id]` and invite `/(settings)/users/invite`.
- **Mobile adaptation notes:** Table columns condensed into clean mobile card layouts with quick contact triggers.

---

### 5.2 User Profile & Qualifications (`/(settings)/users/[id]`)
- **Maps to web:** User detail drawer & profile view.
- **Layout:** Header profile hero (large avatar, full name, email, status pill), quick contact action bar (Call, SMS, Email buttons), Assigned Sites & Roles section, and a dedicated Skills & Certifications section with expiration alerts and "+ Add Certification" button.
- **Components:**
  | Mobile component | Based on web component | Props | NativeWind classes |
  |---|---|---|---|
  | `UserProfileHero` | Hero section | `user: User` | `items-center p-6 bg-card border-b border-border` |
  | `ContactActionRow` | Action bar | `phone?: string, email: string` | `flex-row justify-center gap-4 py-3 border-b border-border` |
  | `SiteAccessCard` | Site & Role card | `access: UserSiteAccess` | `p-3 bg-muted/20 rounded-lg border border-border mb-2` |
  | `SkillItemCard` | Certification row | `skill: UserSkillResponseDto, onPressDoc` | `p-3.5 bg-card rounded-xl border border-border mb-2` |
- **Data shown / fields:**
  | Field | Type | Format | Source API field |
  |---|---|---|---|
  | Full Name | String | Large heading | `firstName` `lastName` |
  | Contact Phone | String | Phone number | `phone` |
  | Contact Email | String | Email | `email` |
  | Assigned Role | String | Role name | `role.name` |
  | Skill Name | String | Bold text (e.g. `High Voltage Certified`) | `skillName` |
  | Certifying Body | String | Text (e.g. `OSHA / IEEE`) | `certifyingBody` |
  | Issue Date | String | Formatted date | `certifiedAt` |
  | Expiration Date | String | Date with badge (Green / Expiring soon / Expired) | `expiresAt` |
- **Actions:**
  - Tap Call / Text / Email: Triggers native OS phone dialer or mail composer.
  - Tap "+ Add Skill": Opens `/(settings)/users/[id]/skills/new`.
  - Tap "Suspend User": Prompts confirmation and executes `POST /api/v1/users/{id}/suspend`.
  - Tap "Reactivate User": Executes `POST /api/v1/users/{id}/reactivate`.
  - Tap "Remove User": Soft-deletes user via `DELETE /api/v1/users/{id}`.
- **States:**
  - Loading: Skeleton profile.
  - Suspended: Shows amber alert banner.
- **Navigation:** Back button returns to directory.
- **Mobile adaptation notes:** Includes OSHA/certification expiration badges to assist field safety compliance.

---

### 5.3 Invite Teammate (`/(settings)/users/invite`)
- **Maps to web:** `InviteUserDialog.tsx` & `InviteUserForm.tsx`.
- **Layout:** Vertical form with first name, last name, email address, optional phone, role selector dropdown, facility site selector, and "Send Invitation" button in bottom bar.
- **Components:**
  | Mobile component | Based on web component | Props | NativeWind classes |
  |---|---|---|---|
  | `FormField` | Input | `label: string, error?: string` | `mb-3` |
  | `RolePicker` | BottomSheet select | `selectedRoleId: string, roles: Role[]` | `p-3 bg-card border border-border rounded-lg` |
  | `SitePicker` | BottomSheet select | `selectedSiteId: string, sites: Site[]` | `p-3 bg-card border border-border rounded-lg` |
  | `InviteActionBar` | Bottom sticky bar | `onInvite: () => void, isSubmitting: boolean` | `p-4 bg-card border-t border-border` |
- **Form fields (if any):**
  | Field | Control | Required | Validation | Error message |
  |---|---|---|---|---|
  | Email | TextInput (email-address) | Yes | Valid email format, max 100 | "Valid email is required" |
  | First Name | TextInput | Yes | 1–50 characters | "First name is required" |
  | Last Name | TextInput | Yes | 1–50 characters | "Last name is required" |
  | Phone | TextInput (phone-pad) | No | Valid phone format | "Invalid phone number" |
  | Role | BottomSheet select | Yes | Valid role UUID | "Please select a role" |
  | Site Access | BottomSheet select | Yes | Valid site UUID | "Please select facility access" |
- **Actions:**
  - Tap "Send Invitation": Calls `POST /api/v1/users/invite`, shows success toast, and dismisses back to users list.
- **States:**
  - Submitting: Spinning loader in button.
- **Navigation:** Dismisses upon successful invite.
- **Mobile adaptation notes:** Fast single-page invite workflow with role pickers.

---

### 5.4 Add Certification / Skill (`/(settings)/users/[id]/skills/new`)
- **Maps to web:** Add skill modal.
- **Layout:** Form with qualification/skill title, certifying institution, certification date picker, optional expiration date picker, and document attachment trigger.
- **Components:**
  | Mobile component | Based on web component | Props | NativeWind classes |
  |---|---|---|---|
  | `FormField` | Input | `label: string` | `mb-3` |
  | `DatePickerField` | Native DatePicker | `value: Date, onChange` | `p-3 bg-card border border-border rounded-lg` |
  | `DocumentUploadCard` | Attachment trigger | `onPickDocument: () => void` | `p-4 border border-dashed border-border rounded-xl items-center` |
- **Actions:**
  - Tap "Save Qualification": Calls `POST /api/v1/users/{id}/skills`, updates user record, returns to profile.
- **Navigation:** Modal overlay on user profile.

---

## 6. Mobile-native opportunities
- **Phone, SMS & Email:** 1-tap dialer and messaging integration for quick field coordination.
- **Camera / Document Scanner:** Capture photo of physical certification cards or licenses to store certificate document URLs.
- **Haptics:** Haptic confirmation on invitation dispatch and status toggles.

## 7. Offline & sync
- **User directory cached:** Cached for 10 minutes in TanStack Query for offline work-order assignment selectors.
- **Mutations require online:** Inviting users, suspending accounts, and recording skills require active internet connectivity.

## 8. Accessibility
- 44pt minimum touch targets for all action buttons and contact icons.
- Screen reader accessibility labels for phone, email, and copy triggers.
- Accessible color contrast compliant with all theme styles.

## 9. Open questions
- `UNKNOWN — needs confirmation`: Can administrators set custom expiry durations for invitation tokens from mobile?
- `UNKNOWN — needs confirmation`: Does `POST /api/v1/users/{id}/skills` accept direct image uploads for certification licenses or must an external URL be provided?

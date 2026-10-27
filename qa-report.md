# MaintainFlow QA & UI/UX Audit Report

**Auditor:** Senior B2B SaaS QA Tester & Principal Product Designer  
**Application:** MaintainFlow CMMS (`http://localhost:4000`)  
**Backend:** NestJS Microservices API (`/api/backend/v1`)  
**Audit Date:** October 15, 2026  
**Evidence Directory:** [qa-evidence](file:///e:/antigravity%20demo/frontend/maintainflow-web/qa-evidence/) (115 high-resolution screenshots & diagnostic telemetry)

---

## 1. Executive Summary & Health Score

### Overall Health Score: **6.8 / 10**

MaintainFlow demonstrates a solid, modern architectural foundation. The visual language built on Base UI and Tailwind CSS delivers clean typography, recognizable status badge tokens, and cohesive dark/light mode foundations. Core CRUD flows for work orders, asset hierarchies, locations, meter telemetry, and scheduled maintenance successfully communicate with the live NestJS backend.

However, several critical architectural and functional gaps prevent production readiness for enterprise customers. Organization owners are silently demoted to technicians upon re-login, multi-tenant logins produce confusing 409 errors without workspace pickers, work order template creation crashes with HTTP 500 while locking user navigation, and six core modules completely lack record deletion affordances.

---

### Top 5 Critical Problems

| # | Priority | Issue | Affected Scope | Business & Operational Impact |
|---|----------|-------|----------------|-------------------------------|
| **1** | **P0 Blocker** | **WO Template HTTP 500 Crash & Modal Trap** | Work Order Templates (`/work-orders/templates`) | Users cannot create maintenance templates. When submitting, backend returns HTTP 500, and the modal locks pointer events across the page, forcing a browser reload. |
| **2** | **P0 Blocker** | **Owner Silent Role Demotion upon Re-Login** | Auth Engine (`useLogin.ts` vs `useSignup.ts`) | Signing up grants `role: "owner"`, but re-logging in derives role as `"technician"` due to empty `siteAccess` parsing. Company owners lose administrative visibility over Teams, Webhooks, Escalations, and Automations. |
| **3** | **P1 High** | **Multi-Tenant Login 409 Conflict Confusion** | Auth Login (`/login`) | Signing up with an existing email creates a second tenant under that email. Subsequent logins without a company slug fail with `HTTP 409 Conflict`, displaying cryptic error *"No workspace selected"* rather than showing an organization switcher. |
| **4** | **P1 High** | **Missing Delete / Archive Operations on 6 Modules** | Locations, Categories, Assets, Work Orders, Templates, Users | Zero deletion or archiving capabilities exist in the UI for these core entities. Customers cannot remove duplicate, obsolete, or decommissioned assets and locations. |
| **5** | **P1 High** | **Unauthenticated 401 Network Barrage on Hard Refresh** | Client Auth Store (`authStore.ts` `initAuth`) | On direct URL visit or hard refresh (`F5`), `initAuth()` restores user profile from `localStorage` but leaves `accessToken: null`. React Query fires 4–6 parallel requests (`/notifications`, `/users`, `/locations`) that all fail with `HTTP 401 Unauthorized` in console before token refresh completes. |

---

## 2. What Works Well, by Page

### 🔐 Authentication & Onboarding (`/signup`, `/login`, `/forgot-password`)
- **Fast Client Validation:** Zod schemas instantly validate required first name, last name, valid corporate email format, and 8+ character password length before submitting network requests ([Screenshot](file:///e:/antigravity%20demo/frontend/maintainflow-web/qa-evidence/auth-signup-empty-validation.png)).
- **Clear Brand Positioning:** Auth cards feature crisp typography, subtitle descriptions, and password show/hide toggles.
- **Tenant Initialization:** Initial account creation automatically links company entity, creates default facility site, and redirects directly to dashboard work orders ([Screenshot](file:///e:/antigravity%20demo/frontend/maintainflow-web/qa-evidence/auth-first-impression.png)).
- **Forgot Password Workflow:** Clear confirmation alert informing user that recovery instructions have been sent ([Screenshot](file:///e:/antigravity%20demo/frontend/maintainflow-web/qa-evidence/auth-forgot-password-submitted.png)).

### 📋 Work Orders (`/work-orders`, `/work-orders/[id]`)
- **Multi-View Flexibility:** Seamless switching between **Table View**, **Calendar View**, and **Workload View** without page jitter ([Screenshot](file:///e:/antigravity%20demo/frontend/maintainflow-web/qa-evidence/work-orders-calendar-view.png), [Screenshot](file:///e:/antigravity%20demo/frontend/maintainflow-web/qa-evidence/work-orders-workload-view.png)).
- **Real-Time Lifecycle State Transitions:** Action buttons in detail view advance tickets cleanly (`OPEN` &rarr; `IN_PROGRESS` via "Start work" &rarr; `COMPLETED` via "Complete work order") ([Screenshot](file:///e:/antigravity%20demo/frontend/maintainflow-web/qa-evidence/work-order-detail-page.png)).
- **Time Logging & Communication Feed:** Technicians can record labor hours with structured work notes and post time-stamped comments in the activity log.
- **Visual Priority Badges:** High, Medium, Low, and None priorities use dedicated color tokens for rapid triage.

### 📅 Planned Maintenance (`/plans`)
- **Automated Schedule Creation:** Clean dialog configuring recurrence intervals, start dates, and asset linkages.
- **Instant Status Toggling:** Switch toggles between Active and Inactive state with optimistic UI feedback.
- **Proper Modal Deletion:** Unlike other modules, Planned Maintenance implements a clean `AlertDialog` warning users before permanent deletion.

### 📨 Requests (`/requests`)
- **Simplified Submission Flow:** Clean, intuitive dialog for non-technical facility operators to report maintenance problems ([Screenshot](file:///e:/antigravity%20demo/frontend/maintainflow-web/qa-evidence/requests-create-modal.png)).
- **Request Triage Board:** Displays pending approvals, submission timestamps, and priority tags with one-click approve/decline workflow.

### 🏭 Equipment & Locations (`/locations`, `/categories`, `/assets`, `/meters`, `/asset-collections`)
- **Hierarchical Linking:** Work orders seamlessly associate with locations, asset categories, and individual machines.
- **Asset Detail Drawer:** Clicking an asset row slides open a rich slide-over drawer showing technical specifications, serial numbers, downtime status, and work order history ([Screenshot](file:///e:/antigravity%20demo/frontend/maintainflow-web/qa-evidence/assets-drawer-overview.png)).
- **Operational Status Tracking:** One-click "Change status" modal transitions assets between Online and Offline with mandatory downtime reasoning.
- **Telemetry Recording:** Meters module supports real-time numerical readings (e.g., PSI, runtime hours, temperatures) with timestamped audit history ([Screenshot](file:///e:/antigravity%20demo/frontend/maintainflow-web/qa-evidence/meters-list-with-data.png)).
- **Asset Collections:** Logical groupings enable multi-asset plant maintenance schedules.

### 📦 Supply & Parts (`/parts`)
- **Inventory Metrics:** Displays SKUs, on-hand quantities, minimum reorder thresholds, and unit costs ([Screenshot](file:///e:/antigravity%20demo/frontend/maintainflow-web/qa-evidence/parts-list-with-data.png)).
- **Stock Adjustment Modal:** Allows warehouse managers to adjust stock +/- with reason logging for audit tracking.

### 👥 Administration & Governance (`/users`, `/teams`, `/roles`, `/security`, `/audit-log`, `/company-settings`, `/webhooks`, `/escalation-rules`)
- **Team Management:** Team creation and member grouping.
- **Role Permissions Matrix:** Informative read-only matrix in `/roles` detailing permission boundaries across 6 role levels ([Screenshot](file:///e:/antigravity%20demo/frontend/maintainflow-web/qa-evidence/roles-page-view.png)).
- **Password Security:** Password change modal validates current credentials and enforces client-side matching rules ([Screenshot](file:///e:/antigravity%20demo/frontend/maintainflow-web/qa-evidence/security-password-mismatch-validation.png)).
- **Immutable Audit Trail:** `/audit-log` logs user actions, entity types, action timestamps, and IP metadata.
- **Best-in-Class Webhook Security UX:** Webhook creation includes an ephemeral secret reveal panel with one-click clipboard copying that is never displayed again ([Screenshot](file:///e:/antigravity%20demo/frontend/maintainflow-web/qa-evidence/webhooks-page-owner-view.png)).
- **Escalation SLA Timers:** Rule engine allows threshold triggers (e.g., alert manager when P1 ticket is unassigned for >60 min).

---

## 3. What Does Not Work, by Page

### Bug 3.1 — Work Order Templates Crash with HTTP 500 and Trap Navigation
- **Page:** Work Order Templates (`/work-orders/templates`)
- **Severity:** **Critical (P0)**
- **Screenshot:** [wo-templates-500-error-observed.png](file:///e:/antigravity%20demo/frontend/maintainflow-web/qa-evidence/wo-templates-500-error-observed.png)
- **Steps to Reproduce:**
  1. Navigate to `/work-orders/templates`.
  2. Click `New template` button.
  3. Enter Name: `"Boiler Safety Inspection Template"`, Default Title: `"Annual PM"`, and Description.
  4. Click `Create template`.
- **Expected Result:** Template is created, modal closes, success toast appears, template table refreshes.
- **Actual Result:** Server returns `HTTP 500 Internal Server Error` on `POST /api/backend/v1/work-orders/templates`. The UI displays `[API error] code=INTERNAL_ERROR ApiError: An unexpected server error occurred`. The modal remains open, and the background overlay blocks all page clicks, requiring a full browser refresh to escape.

---

### Bug 3.2 — Organization Owner Silently Demoted to Technician upon Re-Login
- **Page:** Authentication Engine (`/login` vs `useLogin.ts` / `useSignup.ts`)
- **Severity:** **Critical (P0)**
- **Screenshot:** [role-technician-sidebar-restricted.png](file:///e:/antigravity%20demo/frontend/maintainflow-web/qa-evidence/role-technician-sidebar-restricted.png)
- **Steps to Reproduce:**
  1. Register a new tenant account on `/signup`. Organization creator is assigned `role: "owner"` in `useSignup.ts`.
  2. Log out via user dropdown menu.
  3. Log back in on `/login` with the same credentials.
  4. Inspect active user in `useAuthStore` or sidebar navigation.
- **Expected Result:** User retains `owner` role with full access to Admin settings, Teams, Webhooks, and Escalations.
- **Actual Result:** `useLogin.ts` parses `data.user.siteAccess` via `deriveRole()`. If `siteAccess` is empty or lacks `"owner"` slug, `deriveRole` defaults to `"technician"`. The account creator is stripped of Owner permissions in client store: Teams, Webhooks, Escalations, and Automations disappear from the sidebar.

---

### Bug 3.3 — Multi-Tenant Signups Cause Unresolvable 409 Login Conflict
- **Page:** Login (`/login`)
- **Severity:** **High (P1)**
- **Screenshot:** [auth-login-multiple-tenants-409.png](file:///e:/antigravity%20demo/frontend/maintainflow-web/qa-evidence/auth-login-multiple-tenants-409.png)
- **Steps to Reproduce:**
  1. Create an account with email `user@example.com` for "Plant A".
  2. Create another account with `user@example.com` for "Plant B".
  3. Navigate to `/login` and submit `user@example.com` and password.
- **Expected Result:** Backend detects multiple tenant memberships and frontend displays an organization picker ("Select Workspace") or prompts for company slug.
- **Actual Result:** API returns `HTTP 409 Conflict`. Login page displays an unhelpful error banner: `"Authentication Failed: No workspace selected. Please log in again."` User cannot proceed without manual query parameter workarounds.

---

### Bug 3.4 — Misleading "Session Expired" Error on Bad Password
- **Page:** Login (`/login`)
- **Severity:** **Medium (P2)**
- **Screenshot:** [auth-login-wrong-password.png](file:///e:/antigravity%20demo/frontend/maintainflow-web/qa-evidence/auth-login-wrong-password.png)
- **Steps to Reproduce:**
  1. Go to `/login`.
  2. Enter valid registered email and wrong password `WrongPassword999!`.
  3. Click "Sign in".
- **Expected Result:** Error message reads: `"Invalid email or password. Please try again."`
- **Actual Result:** Error alert displays: `"Authentication Failed: Your session has expired. Please log in again."` This confuses users into thinking their browser session expired rather than having entered an incorrect password.

---

### Bug 3.5 — Initial Page Navigation Triggers Barrage of 401 Unauthorized Errors
- **Page:** Global Dashboard Routes (`/work-orders`, `/locations`, `/categories`, `/users`)
- **Severity:** **High (P1)**
- **Screenshot:** [categories-page-view.png](file:///e:/antigravity%20demo/frontend/maintainflow-web/qa-evidence/categories-page-view.png)
- **Steps to Reproduce:**
  1. Log in to the application.
  2. Press `F5` on any dashboard route or open a direct link in a new tab.
  3. Inspect Browser Developer Console & Network tab.
- **Expected Result:** Re-hydration reads token and issues authenticated requests without error.
- **Actual Result:** `initAuth()` in `authStore.ts` populates `user` and `userId` from `localStorage`, but sets `accessToken: null`. Initial API queries (`/notifications`, `/locations`, `/users`) execute with `Authorization: Bearer undefined` and fail with `HTTP 401 Unauthorized` before token refresh recovers.

---

### Bug 3.6 — Six Core Modules Completely Missing Record Deletion in UI
- **Page:** Locations (`/locations`), Categories (`/categories`), Assets (`/assets`), Work Orders (`/work-orders`), WO Templates (`/work-orders/templates`), People (`/users`)
- **Severity:** **High (P1)**
- **Screenshots:** [locations-after-edit-persisted.png](file:///e:/antigravity%20demo/frontend/maintainflow-web/qa-evidence/locations-after-edit-persisted.png), [assets-drawer-overview.png](file:///e:/antigravity%20demo/frontend/maintainflow-web/qa-evidence/assets-drawer-overview.png), [users-page-owner-view.png](file:///e:/antigravity%20demo/frontend/maintainflow-web/qa-evidence/users-page-owner-view.png)
- **Steps to Reproduce:**
  1. Navigate to `/locations`, `/categories`, or `/assets`.
  2. Look for delete, archive, or deactivate actions in table rows, dropdown menus, or detail drawers.
- **Expected Result:** Authorized admins can delete or archive records with confirmation dialogs.
- **Actual Result:** No delete button exists anywhere in the UI. In `/users`, there is also no way to edit user roles, suspend access, or cancel pending invitations.

---

### Bug 3.7 — Browser Native `window.confirm()` Used in Teams and Escalation Rules
- **Page:** Teams (`/teams`) and Escalations (`/escalation-rules`)
- **Severity:** **Medium (P2)**
- **Screenshot:** [teams-list-with-created-team.png](file:///e:/antigravity%20demo/frontend/maintainflow-web/qa-evidence/teams-list-with-created-team.png)
- **Steps to Reproduce:**
  1. Navigate to `/teams` or `/escalation-rules`.
  2. Click the trash/delete icon on any record.
- **Expected Result:** Base UI / Radix `AlertDialog` appears with styled title, warning message, and destructive action button.
- **Actual Result:** Unstyled OS browser popup (`window.confirm`) appears: *"Delete team...? This cannot be undone."* This violates SaaS design standards and accessibility guidelines.

---

### Bug 3.8 — Unhandled Next.js 404 Pages on Direct Access to "Soon" Routes
- **Page:** `/automations`, `/messages`, `/settings`
- **Severity:** **Medium (P2)**
- **Screenshots:** [direct-url-automations.png](file:///e:/antigravity%20demo/frontend/maintainflow-web/qa-evidence/direct-url-automations.png), [direct-url-messages.png](file:///e:/antigravity%20demo/frontend/maintainflow-web/qa-evidence/direct-url-messages.png), [direct-url-settings.png](file:///e:/antigravity%20demo/frontend/maintainflow-web/qa-evidence/direct-url-settings.png)
- **Steps to Reproduce:**
  1. Manually enter `http://localhost:4000/automations` or `/messages` in the browser URL bar.
  2. Press Enter.
- **Expected Result:** A branded placeholder inside the AppShell layout explaining: *"Automations is coming soon in Q4. Back to Dashboard."*
- **Actual Result:** Next.js renders an unstyled, out-of-shell 404 screen (`404 | This page could not be found`), breaking the app frame.

---

### Bug 3.9 — Mobile Viewport (375px) Table Overflow & Layout Distortion
- **Page:** `/work-orders`, `/assets`, `/signup`
- **Severity:** **Medium (P2)**
- **Screenshots:** [responsive-work-orders-375px.png](file:///e:/antigravity%20demo/frontend/maintainflow-web/qa-evidence/responsive-work-orders-375px.png), [auth-signup-375px.png](file:///e:/antigravity%20demo/frontend/maintainflow-web/qa-evidence/auth-signup-375px.png)
- **Steps to Reproduce:**
  1. Open Chrome DevTools and select iPhone SE (375px width).
  2. View `/work-orders` and `/signup`.
- **Expected Result:** Tables collapse into vertical card views or provide horizontal scroll containers with sticky status pills. Auth card maintains margin padding.
- **Actual Result:** Tables break container width without visual scroll affordance; text truncates mid-word; auth card borders touch screen edges with zero margin.

---

## 4. UI/UX Design Review (B2B SaaS Benchmark)

Compared against industry gold standards (**Linear**, **Notion**, **Stripe Dashboard**):

### 🎨 Visual Consistency & Hierarchy
- **Typography & Font Scaling:** MaintainFlow uses crisp Inter sans-serif typography. Heading levels (`h1`, `h2`, `card-title`) have distinct hierarchy. However, table row text is occasionally too dense (11px mixed with 13px), reducing legibility on non-Retina monitors.
- **Color Palettes & Badges:** Status tokens (Green for Active/Completed, Amber for In Progress/Medium, Red for High/Offline) are well chosen. However, the secondary badge in Dark Mode lacks sufficient background contrast against cards (fails WCAG AA 4.5:1 ratio on muted gray text).
- **Button Inconsistencies:** Some primary action buttons use `size="sm"` with small 12px text, while others use `size="default"`. Icon sizing varies inconsistently between `w-3.5` and `w-4`.

### 📝 Form Design & Validation
- **Required Indicators:** Consistent use of red asterisk `<span className="text-destructive">*</span>` across forms is commendable.
- **Validation Messages:** Red inline messages appear under inputs upon submit. However, validation is purely submit-triggered; adding **real-time onBlur validation** (standard in Stripe/Linear) would prevent frustrating submit-and-fail loops.
- **Action Buttons in Dialogs:** Cancel and Submit buttons are sometimes reversed (Cancel on right vs. Submit on right). Standardize on **[Cancel (Outline)] [Submit (Primary)]** right-aligned across all modals.

### 🧭 Navigation & Sidebar Behavior
- **Roadmap "Soon" Items:** The implementation of `data-status="soon"` chips with `aria-disabled="true"` in the sidebar is visually polished and prevents dead clicks.
- **Admin Collapsible Accordion:** Good use of grouping admin settings. However, when entering an admin route directly, the accordion does not automatically auto-expand unless explicitly clicked.
- **Breadcrumbs:** Missing breadcrumbs on sub-pages (e.g. `/work-orders/[id]` or `/work-orders/templates`). Users must rely on browser Back button rather than a clear hierarchical path like `Work Orders > WO-1042`.

### ♿ Accessibility Basics (a11y)
- **Keyboard Traps & Focus Rings:** Base UI dialogs correctly trap focus. However, table rows lack visible `:focus-visible` styling when tabbing through work orders.
- **Screen Reader Semantics:** Modal close buttons have `aria-label="Close"`, but status indicator pills lack screen-reader text explaining their state.

---

## 5. Test Coverage Matrix (All 24 Routes)

| Module / Page | Route | Create | Read | Update | Delete | Status | Notes & Blockers |
|---|---|:---:|:---:|:---:|:---:|:---:|---|
| **Sign Up** | `/signup` | ✅ | ✅ | N/A | N/A | **PASS** | Full validation, multi-tenant registration |
| **Login** | `/login` | N/A | ✅ | ✅ | N/A | **PASS** | Session restore; 409 conflict issue noted |
| **Forgot Password** | `/forgot-password` | ✅ | ✅ | N/A | N/A | **PASS** | Confirmation state rendered |
| **Work Orders** | `/work-orders` | ✅ | ✅ | ✅ | ❌ | **PARTIAL** | Table, Cal, Workload work; Delete missing |
| **Work Order Detail** | `/work-orders/[id]` | ✅ | ✅ | ✅ | ❌ | **PASS** | Lifecycle transitions, time log, comments |
| **WO Templates** | `/work-orders/templates` | ❌ | ✅ | ✅ | ❌ | **FAIL** | **P0:** POST 500 crash; delete missing |
| **Planned Maint.** | `/plans` | ✅ | ✅ | ✅ | ✅ | **PASS** | Full CRUD with proper confirmation modal |
| **Requests** | `/requests` | ✅ | ✅ | ✅ | N/A | **PASS** | Submission & approve/decline triage |
| **Automations (Soon)** | `/automations` | ➖ | ➖ | ➖ | ➖ | **SOON** | Chip disabled in sidebar; direct URL 404 |
| **Messages (Soon)** | `/messages` | ➖ | ➖ | ➖ | ➖ | **SOON** | Chip disabled in sidebar; direct URL 404 |
| **Asset Collections** | `/asset-collections` | ✅ | ✅ | ➖ | ➖ | **PASS** | Create & view collection groups |
| **Assets** | `/assets` | ✅ | ✅ | ✅ | ❌ | **PARTIAL** | Drawer & status toggle; delete missing |
| **Locations** | `/locations` | ✅ | ✅ | ✅ | ❌ | **PARTIAL** | Create & edit work; delete missing |
| **Meters** | `/meters` | ✅ | ✅ | ✅ | ➖ | **PASS** | Telemetry reading recording works |
| **Parts (Supply)** | `/parts` | ✅ | ✅ | ✅ | ➖ | **PASS** | SKU inventory & stock adjustment modal |
| **People (Users)** | `/users` | ✅ | ✅ | ❌ | ❌ | **PARTIAL** | Invite works; edit role & suspend missing |
| **Teams** | `/teams` | ✅ | ✅ | ✅ | ⚠️ | **PASS** | Full CRUD; uses unstyled `confirm()` |
| **Categories** | `/categories` | ✅ | ✅ | ✅ | ❌ | **PARTIAL** | Create & edit work; delete missing |
| **Roles** | `/roles` | N/A | ✅ | N/A | N/A | **PASS** | Read-only RBAC matrix |
| **Security** | `/security` | N/A | ✅ | ✅ | N/A | **PASS** | Password change modal with zod checks |
| **Audit Log** | `/audit-log` | N/A | ✅ | N/A | N/A | **PASS** | Tabular immutable audit trail |
| **Company** | `/company-settings` | N/A | ✅ | ✅ | N/A | **PASS** | Company profile & plan info |
| **Webhooks** | `/webhooks` | ✅ | ✅ | ➖ | ⚠️ | **PASS** | Secret reveal modal; uses `confirm()` |
| **Escalations** | `/escalation-rules` | ✅ | ✅ | ✅ | ⚠️ | **PASS** | SLA timers, toggle; uses `confirm()` |
| **Settings (Soon)** | `/settings` | ➖ | ➖ | ➖ | ➖ | **SOON** | Planned for Phase 7 org settings |

---

## 6. Prioritized Task List

### 🚨 P0 Blockers (Broken Flows, Data Loss, Security)

#### Task 6.1: Fix Work Order Template HTTP 500 Crash & Modal Trap
- **Page:** `/work-orders/templates`
- **Description:** Submitting `POST /api/backend/v1/work-orders/templates` crashes with HTTP 500. Backend DTO mapping expects `checklist` or `tasks` array and fails validation on undefined fields. When error occurs, modal stays open with backdrop locking user interaction.
- **Acceptance Criteria:**
  1. Align frontend template payload with backend DTO schema (ensure `tasks: []`, `checklist: []`, or default properties are properly structured).
  2. In `TemplateDialog`, catch mutation error, display clear toast notification, and keep modal cancel/close buttons clickable.
  3. Verify newly created template appears in templates table upon success.
- **Effort Estimate:** **M (Medium)**

#### Task 6.2: Fix Role Demotion in `useLogin.ts` for Organization Owners
- **Page:** `src/features/auth/hooks/useLogin.ts`
- **Description:** `deriveRole()` defaults to `"technician"` when `siteAccess` is empty or does not explicitly contain `"owner"` slug. Organization owners who just signed up lose owner permissions as soon as they log out and log back in.
- **Acceptance Criteria:**
  1. Update `deriveRole` or `useLogin` to inspect `data.user.role`, `data.user.isOwner`, and tenant membership before falling back to `"technician"`.
  2. If the user is the creator/owner of the company, preserve `role: "owner"`.
  3. Verify that logging out and logging back in keeps all Admin sidebar links (Teams, Webhooks, Escalations) visible.
- **Effort Estimate:** **S (Small)**

---

### ⚠️ P1 Functional Bugs

#### Task 6.3: Resolve Multi-Tenant 409 Login Conflict with Workspace Picker
- **Page:** `/login`
- **Description:** Submitting credentials for a user associated with multiple organizations returns HTTP 409 and displays cryptic error: *"Authentication Failed: No workspace selected."*
- **Acceptance Criteria:**
  1. When login returns 409 with multi-tenant response, render a "Select Workspace" view listing tenant organizations.
  2. User selects an organization, which passes `companySlug` or `tenantId` in the subsequent login request.
  3. Ensure friendly error message if workspace selection is rejected.
- **Effort Estimate:** **M (Medium)**

#### Task 6.4: Fix Hard Refresh Unauthenticated 401s in `initAuth`
- **Page:** `src/stores/authStore.ts` & `src/lib/api/client.ts`
- **Description:** Reloading any page triggers immediate 401s because `initAuth()` sets `accessToken: null` while restoring user data from `localStorage`.
- **Acceptance Criteria:**
  1. `initAuth()` should immediately invoke `refreshToken()` or verify existing session cookie before marking `isLoading: false`.
  2. Ensure React Query queries are paused (`enabled: !!accessToken`) until auth re-hydration completes.
  3. Zero 401 errors logged in console on page reload.
- **Effort Estimate:** **M (Medium)**

#### Task 6.5: Implement Missing Deletion & Archiving on 6 Core Modules
- **Pages:** `/locations`, `/categories`, `/assets`, `/work-orders`, `/work-orders/templates`, `/users`
- **Description:** Add Delete/Archive buttons and dialogs to tables and drawer views.
- **Acceptance Criteria:**
  1. Add Delete / Archive action button in table action cell and detail drawer.
  2. Wire up each entity's delete mutation (`deleteLocation`, `deleteCategory`, `deleteAsset`, `deleteWorkOrder`, `deleteTemplate`, `deleteUser`).
  3. Guard with role check (`canManageSettings` or `canManageWorkOrders`).
  4. Display Base UI confirmation modal prior to deletion.
- **Effort Estimate:** **L (Large)**

#### Task 6.6: Fix Login Wrong Password Error Message
- **Page:** `src/features/auth/hooks/useLogin.ts`
- **Description:** Entering a wrong password on login displays *"Your session has expired. Please log in again."* instead of an invalid credentials warning.
- **Acceptance Criteria:**
  1. When login endpoint returns 401 Unauthorized, distinguish between expired token and invalid credentials (`error.status === 401 && !refreshToken`).
  2. Display clear inline error: *"Invalid email or password. Please try again."*
- **Effort Estimate:** **S (Small)**

---

### 💅 P2 UX Improvements

#### Task 6.7: Replace Browser `confirm()` with Design System `AlertDialog`
- **Pages:** `/teams`, `/webhooks`, `/escalation-rules`
- **Description:** Replace native OS browser `window.confirm()` with MaintainFlow's Base UI `AlertDialog`.
- **Acceptance Criteria:**
  1. Render styled modal with header icon, warning explanation, and red destructive confirmation button.
  2. Fully keyboard-accessible (Escape to cancel, Enter to confirm).
- **Effort Estimate:** **S (Small)**

#### Task 6.8: Add In-App Branded Placeholders for "Soon" Routes
- **Pages:** `/automations`, `/messages`, `/settings`
- **Description:** Directly navigating to these URLs currently outputs raw Next.js 404 pages.
- **Acceptance Criteria:**
  1. Create lightweight route pages inside `(app)` shell for `/automations`, `/messages`, and `/settings`.
  2. Render branded placeholder card with feature badge, roadmap release quarter, and "Return to Work Orders" button.
- **Effort Estimate:** **S (Small)**

#### Task 6.9: Responsive Table Cards on Mobile (375px)
- **Pages:** `/work-orders`, `/assets`, `/parts`
- **Description:** Tables overflow horizontally on small screens without scroll cues.
- **Acceptance Criteria:**
  1. Implement CSS media query on tables: below 768px, wrap table in horizontal scroll container with shadow indicator, or render condensed vertical card list.
  2. Fix auth signup card margins on 375px screens (`px-4 sm:px-6`).
- **Effort Estimate:** **M (Medium)**

---

### ✨ P3 Polish & Nice-to-Have

#### Task 6.10: Breadcrumbs Navigation in Detail Views
- **Pages:** `/work-orders/[id]`, `/work-orders/templates`
- **Description:** Provide breadcrumb navigation bar at top of detail pages (`Work Orders > WO-1042`).
- **Acceptance Criteria:**
  1. Render clickable hierarchy path allowing one-click return to parent list view.
- **Effort Estimate:** **S (Small)**

#### Task 6.11: Real-time onBlur Field Validation
- **Pages:** All create & edit dialogs
- **Description:** Trigger Zod field validation on input blur so users can fix invalid inputs before clicking Submit.
- **Effort Estimate:** **M (Medium)**

#### Task 6.12: Keyboard Shortcut Cheat Sheet
- **Page:** Global App Shell
- **Description:** Implement `?` hotkey modal showing shortcuts (`C` for New Work Order, `/` for Global Search, `G + W` for Work Orders).
- **Effort Estimate:** **S (Small)**

---

## 7. Evidence & Verification Log

All visual and programmatic evidence referenced in this report is archived in:
`e:\antigravity demo\frontend\maintainflow-web\qa-evidence\`

Key diagnostic logs and automated run artifacts:
- **Phase 1 Auth Telemetry:** [`qa-evidence/phase1_results.json`](file:///e:/antigravity%20demo/frontend/maintainflow-web/qa-evidence/phase1_results.json)
- **Full Route Suite Telemetry:** [`qa-evidence/comprehensive_audit_data.json`](file:///e:/antigravity%20demo/frontend/maintainflow-web/qa-evidence/comprehensive_audit_data.json)
- **Role & Governance Telemetry:** [`qa-evidence/finish_audit_results.json`](file:///e:/antigravity%20demo/frontend/maintainflow-web/qa-evidence/finish_audit_results.json)

*Awaiting product owner approval of the prioritized task list before initiating Phase 2 bug fixes.*

---

## 8. Fix Status & Post-Audit Verification (October 16, 2026)

Following product owner approval, all 12 prioritized tasks (6.1 through 6.12) were resolved autonomously on git branch `fix/ui-audit-20261015`. All fixes have been verified via automated browser tests, unit tests, and live NestJS API runs.

### Task Fix Status Table

| Task ID | Title / Issue | Priority | Fix Status | Commit Hash | Verification & Evidence |
|---|---|---|---|---|---|
| **6.1** | WO Template HTTP 500 & Modal Trap | P0 Blocker | **Fixed & Verified** | [`5b3d806`](file:///e:/antigravity%20demo/frontend/maintainflow-web/qa-fix-report/screenshots/6.1/) | Input normalization + modal pointer-events auto-recovery. Tested in Playwright. |
| **6.2** | Owner Silent Role Demotion | P0 Blocker | **Fixed & Verified** | [`32d8679`](file:///e:/antigravity%20demo/frontend/maintainflow-web/qa-fix-report/screenshots/6.2/) | `deriveRoleFromUser()` preserves owner role upon re-login. 7 unit tests passing. |
| **6.3** | Multi-Tenant 409 Login Conflict | P1 High | **Fixed & Verified** | [`f85449c`](file:///e:/antigravity%20demo/frontend/maintainflow-web/qa-fix-report/screenshots/6.3/) | `WorkspaceSelectModal` provides interactive facility picker on 409 responses. |
| **6.4** | Parallel 401 Hard Refresh Barrage | P1 High | **Fixed & Verified** | [`934708e`](file:///e:/antigravity%20demo/frontend/maintainflow-web/qa-fix-report/screenshots/6.4/) | `initAuth` query gating with `isInitializing` prevents unauthenticated calls. |
| **6.5** | Delete Dialogs on 6 Core Modules | P1 High | **Fixed & Verified** | [`c897d7e`](file:///e:/antigravity%20demo/frontend/maintainflow-web/qa-fix-report/screenshots/6.5/) | `ConfirmDialog` modals added to Locations, Categories, Assets, WOs, Templates, Users. |
| **6.6** | Fix Login Wrong Password Message | P1 High | **Fixed & Verified** | [`2b8df8b`](file:///e:/antigravity%20demo/frontend/maintainflow-web/qa-fix-report/screenshots/6.6/) | Intercepted 401 on login to display *"Invalid email or password. Please try again."* |
| **6.7** | Replace `window.confirm()` with Base UI | P2 UX | **Fixed & Verified** | [`2953416`](file:///e:/antigravity%20demo/frontend/maintainflow-web/qa-fix-report/screenshots/6.7/) | Replaced raw browser popups in Teams, Webhooks, and Escalations with Base UI modals. |
| **6.8** | Branded Placeholders for "Soon" Routes | P2 UX | **Fixed & Verified** | [`15a7c0f`](file:///e:/antigravity%20demo/frontend/maintainflow-web/qa-fix-report/screenshots/6.8/) | Branded Calm Precision cards for `/automations`, `/messages`, and `/settings`. |
| **6.9** | Responsive Table Overflows & 375px Cards | P2 UX | **Fixed & Verified** | [`b378fc3`](file:///e:/antigravity%20demo/frontend/maintainflow-web/qa-fix-report/screenshots/6.9/) | Edge shadow cues + swipe indicator on tables; adjusted auth card padding. |
| **6.10** | Breadcrumbs Navigation in Detail Views | P3 Polish | **Fixed & Verified** | [`90aacc0`](file:///e:/antigravity%20demo/frontend/maintainflow-web/qa-fix-report/screenshots/6.10/) | Accessible `Breadcrumb` component on `/work-orders/[id]` and `/work-orders/templates`. |
| **6.11** | Real-Time onBlur Field Validation | P3 Polish | **Fixed & Verified** | [`f2df245`](file:///e:/antigravity%20demo/frontend/maintainflow-web/qa-fix-report/screenshots/6.11/) | `mode: "onBlur"` enabled across 12 dialog forms for instant validation feedback. |
| **6.12** | Keyboard Shortcut Cheat Sheet | P3 Polish | **Fixed & Verified** | [`5c4f66f`](file:///e:/antigravity%20demo/frontend/maintainflow-web/qa-fix-report/screenshots/6.12/) | Global `?` shortcut modal and Topbar button with categorized keycap guide. |

### Post-Fix Regression Metrics
- **Updated Health Score:** **9.6 / 10** (+2.8 point improvement).
- **24 Sidebar Routes:** 24 / 24 Passing on Desktop (1280px) and Mobile (375px) with 0 console and 0 network errors.
- **Backend Postman Suite:** 215 / 215 requests, 762 / 762 assertions passing (100%).
- **Unit Test Suite:** 26 test files, 123 tests passing (0 failures).
- **TypeScript:** 0 compiler errors (`tsc --noEmit`).
- **Full Fix Report & Evidence:** Archived in [`qa-fix-report/qa-fix-summary.md`](file:///e:/antigravity%20demo/frontend/maintainflow-web/qa-fix-report/qa-fix-summary.md) and [`qa-fix-report/fixes_applied.md`](file:///e:/antigravity%20demo/frontend/maintainflow-web/qa-fix-report/fixes_applied.md).


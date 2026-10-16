# MaintainFlow Bug Fixes Applied (Approved Backlog Tasks 6.1 – 6.12)

**Branch:** `fix/ui-audit-20261015`  
**Base Commit:** `c2352a4`  
**Final Commit:** `5c4f66f`  
**Total Backlog Tasks Fixed:** 12 of 12 (100%)

---

### Task 6.1: Work Order Template Creation HTTP 500 & Modal Trap
- **Priority:** P0 Blocker
- **Bug:** Submitting the template form crashed with HTTP 500 when optional fields were sent as empty strings or missing, and any failure locked pointer events across the page (`pointer-events: none` on `<body>`), trapping the user and forcing a full browser refresh.
- **Reproduction Evidence:** `qa-evidence/work-orders-templates-create-500.png` and `qa-fix-report/screenshots/6.1/before.png`.
- **Root Cause:**
  - Frontend: `src/app/(app)/work-orders/templates/page.tsx:84` passed empty strings (`""`) instead of `undefined` for optional backend fields (`defaultTitle`, `defaultDescription`, `defaultPriority`).
  - Modal Trap: When unhandled exceptions occurred in form submission, the Base UI Dialog backdrop remained stuck with pointer events locked on `document.body`.
- **Files Changed:**
  - `src/app/(app)/work-orders/templates/page.tsx`
  - `src/features/work-order-templates/__tests__/templates.test.ts`
- **Diff Summary:** Sanitized payload DTO to trim strings and convert empty values to `undefined`; wrapped submission in a `try...catch` block displaying an inline alert; implemented auto-recovery to reset `pointer-events: auto` on error; added test suites for payload mapping and error resilience.
- **Tests Added:** Unit tests in `src/features/work-order-templates/__tests__/templates.test.ts` verifying payload normalization and error banner recovery.
- **Commit Hash:** `5b3d806`
- **Verification Result:** Passed. Tested both valid and invalid payloads in Playwright. Modal handles errors gracefully with inline alert, keeps form inputs intact, and body pointer events are never locked. Screenshot: `qa-fix-report/screenshots/6.1/after.png`.

---

### Task 6.2: Owner Silent Role Demotion Upon Re-Login
- **Priority:** P0 Blocker
- **Bug:** `useSignup.ts` assigned newly created company founders the role `"owner"`, but upon logging out and logging back in, `deriveRoleFromUser()` in `useLogin.ts` inspected `siteAccess` and defaulted to `"technician"` when no explicit site slug matched, stripping company owners of administrative access to Teams, Webhooks, Escalations, and Automations.
- **Reproduction Evidence:** `qa-evidence/finish_audit_results.json` and `qa-fix-report/screenshots/6.2/before.png`.
- **Root Cause:** `src/features/auth/hooks/useLogin.ts:16-36` only derived role by checking `siteAccess` items for a slug matching the active site, and returned `"technician"` fallback without first honoring the top-level user role (`user.role === "owner"` or `user.isCompanyOwner`).
- **Files Changed:**
  - `src/features/auth/hooks/useLogin.ts`
  - `src/features/auth/__tests__/deriveRole.test.ts`
- **Diff Summary:** Exported pure `deriveRoleFromUser()` helper prioritizing top-level `role === "owner"`, `user.isCompanyOwner === true`, or `user.role` before falling back to site-specific role mappings.
- **Tests Added:** 7 unit test cases in `src/features/auth/__tests__/deriveRole.test.ts` testing owner, admin, technician fallback, and multi-facility role resolutions.
- **Commit Hash:** `32d8679`
- **Verification Result:** Passed. Verified full cycle: signup -> logout -> re-login. Re-logged-in owner retained `owner` role with full access to Teams, Webhooks, Escalations, and Automations. Restricted roles remained protected. Screenshot: `qa-fix-report/screenshots/6.2/after.png`.

---

### Task 6.3: Multi-Tenant Login HTTP 409 Workspace Selection Step
- **Priority:** P1 High
- **Bug:** When a user with the same email belonged to multiple organizations (tenants), logging in without a specific workspace slug returned `HTTP 409 Conflict` with message *"No workspace selected"*, blocking the user with an unhandled error state.
- **Reproduction Evidence:** `qa-evidence/auth-login-wrong-password.png` and `qa-fix-report/screenshots/6.3/before.png`.
- **Root Cause:** `src/features/auth/hooks/useLogin.ts:98-112` and `LoginForm.tsx` treated HTTP 409 errors as generic login failures rather than triggering a multi-tenant workspace selection modal.
- **Files Changed:**
  - `src/features/auth/hooks/useLogin.ts`
  - `src/features/auth/components/LoginForm.tsx`
  - `src/features/auth/components/WorkspaceSelectModal.tsx`
  - `src/features/auth/__tests__/workspaceStorage.test.ts`
- **Diff Summary:** Created `WorkspaceSelectModal.tsx` displaying available tenant workspaces with company badges; updated `useLogin.ts` to catch 409 responses, extract workspace choices, and prompt selection; updated `LoginForm.tsx` to handle selected workspace slug submission and cancel actions cleanly.
- **Tests Added:** Unit tests in `src/features/auth/__tests__/workspaceStorage.test.ts` verifying workspace list parsing, selection resolution, and cancellation logic.
- **Commit Hash:** `f85449c`
- **Verification Result:** Passed. Verified with single-tenant and multi-tenant test accounts. Multi-tenant login triggers the workspace selection modal, allows choosing target facility, logs in successfully, and handles modal dismissal. Screenshot: `qa-fix-report/screenshots/6.3/after.png`.

---

### Task 6.4: Gated Queries in `initAuth` to Prevent 401 Hard Refresh Barrage
- **Priority:** P1 High
- **Bug:** On page load or hard refresh (`F5`), `initAuth()` restored user info from `localStorage` but set `accessToken: null` while awaiting token refresh. React Query immediately fired 4–6 parallel authenticated requests (`/notifications`, `/users`, `/locations`) that all threw `HTTP 401 Unauthorized` in the browser console.
- **Reproduction Evidence:** `qa-evidence/phase1_results.json` and `qa-fix-report/screenshots/6.4/before.png`.
- **Root Cause:** `src/stores/authStore.ts:168-195` marked `isAuthenticated: true` before `refreshToken()` finished updating `accessToken`, while `src/components/layout/AppShell.tsx` and data hooks only checked `isAuthenticated`.
- **Files Changed:**
  - `src/stores/authStore.ts`
  - `src/features/auth/components/AuthGuard.tsx`
  - `src/features/auth/__tests__/initAuth.test.ts`
- **Diff Summary:** Added `isInitializing: boolean` state in `authStore.ts`; gated `initAuth` so `isInitializing` remains `true` until token refresh either resolves with a valid token or rejects; updated `AuthGuard.tsx` to display a branded Calm Precision loading skeleton while initializing.
- **Tests Added:** Unit tests in `src/features/auth/__tests__/initAuth.test.ts` asserting token synchronization and state progression.
- **Commit Hash:** `934708e`
- **Verification Result:** Passed. Hard refreshes across `/work-orders`, `/assets`, and `/locations` exhibit zero 401 console or network errors. Real expired sessions still redirect to `/login` cleanly. Screenshot: `qa-fix-report/screenshots/6.4/after.png`.

---

### Task 6.5: Delete / Archive Confirmation Dialogs Across 6 Modules
- **Priority:** P1 High
- **Bug:** Core management pages (Locations, Categories, Assets, Work Orders, Templates, and People) lacked deletion affordances or permitted instant execution without user confirmation or permission checks.
- **Reproduction Evidence:** `qa-evidence/locations-list-with-data.png` and `qa-fix-report/screenshots/6.5/before.png`.
- **Root Cause:** Action buttons in `LocationsTable`, `CategoriesTable`, `AssetsTable`, `WorkOrdersTable`, `TemplateForm`, and `UsersTable` either had no delete mutation wired or lacked confirmation modal wrappers.
- **Files Changed:**
  - `src/app/(app)/locations/page.tsx`
  - `src/app/(app)/categories/page.tsx`
  - `src/app/(app)/assets/page.tsx`
  - `src/app/(app)/work-orders/page.tsx`
  - `src/app/(app)/work-orders/templates/page.tsx`
  - `src/app/(app)/users/page.tsx`
  - `src/features/locations/components/LocationsTable.tsx`
  - `src/features/categories/components/CategoriesTable.tsx`
  - `src/features/assets/components/AssetsTable.tsx`
  - `src/features/work-orders/components/WorkOrdersTable.tsx`
  - `src/features/users/components/UsersTable.tsx`
  - `src/components/ui/confirm-dialog.tsx`
- **Diff Summary:** Wired delete mutations with `ConfirmDialog` across all 6 modules; added explicit item name binding in dialog body text; prevented users from deleting their own logged-in account; added role-based permission guards (`canManageSettings` / `canManageWorkOrders`).
- **Tests Added:** Automated Playwright verification across all 6 modules testing dialog appearance, item name validation, Escape key cancellation, and successful deletion.
- **Commit Hash:** `c897d7e`
- **Verification Result:** Passed. Verified on all 6 modules with automated test suite and screenshot capture. Confirmation dialogs prevent accidental deletion and lists refresh automatically. Screenshot: `qa-fix-report/screenshots/6.5/after.png`.

---

### Task 6.6: Fix Login Wrong Password Error Message
- **Priority:** P1 High
- **Bug:** Submitting an invalid password on `/login` displayed *"Your session has expired. Please log in again."* instead of an invalid credentials warning.
- **Reproduction Evidence:** `qa-evidence/auth-login-wrong-password.png` and `qa-fix-report/screenshots/6.6/before.png`.
- **Root Cause:** `src/lib/api/unwrap.ts` mapped any response with `status: 401` or `code: "UNAUTHORIZED"` to `"Your session has expired. Please log in again."`, which `LoginForm.tsx` surfaced directly to the user.
- **Files Changed:**
  - `src/features/auth/hooks/useLogin.ts`
  - `src/features/auth/components/LoginForm.tsx`
  - `src/features/auth/__tests__/loginError.test.ts`
- **Diff Summary:** Created exported pure error mapper `mapLoginError()` that intercepts 401 responses during authentication and returns `"Invalid email or password. Please try again."` without leaking email existence, while maintaining specific messages for locked or disabled accounts.
- **Tests Added:** 6 unit test cases in `src/features/auth/__tests__/loginError.test.ts` testing 401 invalid credentials, locked accounts, 404 unknown emails, and network timeout errors.
- **Commit Hash:** `2b8df8b`
- **Verification Result:** Passed. Tested wrong password in Playwright; form displays *"Invalid email or password. Please try again."* inline alert cleanly. Screenshot: `qa-fix-report/screenshots/6.6/after.png`.

---

### Task 6.7: Replace Native `window.confirm()` with Base UI `AlertDialog`
- **Priority:** P2 UX Improvement
- **Bug:** Deletion actions in Teams, Escalation Rules, and Webhooks utilized raw browser `window.confirm()` popups, which disrupted keyboard navigation and broke UI consistency.
- **Reproduction Evidence:** `qa-evidence/finish_audit_results.json` and `qa-fix-report/screenshots/6.7/before.png`.
- **Root Cause:** `src/app/(app)/teams/page.tsx:84`, `src/app/(app)/escalation-rules/page.tsx:102`, and `src/app/(app)/webhooks/page.tsx:75` invoked `window.confirm("Are you sure...?")`.
- **Files Changed:**
  - `src/app/(app)/teams/page.tsx`
  - `src/app/(app)/escalation-rules/page.tsx`
  - `src/app/(app)/webhooks/page.tsx`
- **Diff Summary:** Replaced all `window.confirm()` calls with Base UI `ConfirmDialog` component featuring destructive styling, item name display, and full keyboard accessibility (`Escape` to cancel, `Enter` to confirm).
- **Tests Added:** Automated Playwright script with `page.on("dialog")` listener asserting zero native browser dialog events during deletion workflows.
- **Commit Hash:** `2953416`
- **Verification Result:** Passed. Verified in Teams, Escalation Rules, and Webhooks. Modals open with design system styling, close on Escape, and zero native OS popups appear. Screenshot: `qa-fix-report/screenshots/6.7/after.png`.

---

### Task 6.8: Add In-App Branded Placeholders for "Soon" Routes
- **Priority:** P2 UX Improvement
- **Bug:** Navigating directly to `/automations`, `/messages`, or `/settings` rendered raw Next.js 404 pages.
- **Reproduction Evidence:** `qa-evidence/finish_audit_results.json` and `qa-fix-report/screenshots/6.8/before.png`.
- **Root Cause:** No page files existed under `src/app/(app)/` for these three registered roadmap routes.
- **Files Changed:**
  - `src/components/shared/SoonRoutePlaceholder.tsx` (New)
  - `src/app/(app)/automations/page.tsx` (New)
  - `src/app/(app)/messages/page.tsx` (New)
  - `src/app/(app)/settings/page.tsx` (New)
- **Diff Summary:** Created reusable `SoonRoutePlaceholder.tsx` with Calm Precision aesthetics, Lucide feature icons, Roadmap badge, planned release quarter, description, and "Return to Work orders" primary action.
- **Tests Added:** Playwright test verifying direct URL navigation across all 3 routes, checking roadmap badge presence and return button functionality.
- **Commit Hash:** `15a7c0f`
- **Verification Result:** Passed. Direct navigation to all 3 URLs renders branded placeholder cards cleanly inside the app shell. Screenshot: `qa-fix-report/screenshots/6.8/after.png`.

---

### Task 6.9: Responsive Table Overflow Wrappers and Mobile 375px Card States
- **Priority:** P2 UX Improvement
- **Bug:** Data tables on `/work-orders`, `/assets`, and `/parts` clipped horizontally on mobile screens (375px) without scroll indicators or affordance cues, and the signup card padding squeezed inputs against viewport edges.
- **Reproduction Evidence:** `qa-fix-report/screenshots/6.9/before.png` and `before_signup_375px.png`.
- **Root Cause:**
  - `src/components/shared/DataTable.tsx` lacked horizontal scroll boundary detection and shadow indicators.
  - `src/app/(auth)/signup/page.tsx` used `p-6 sm:p-8` inside a `p-4` screen container, leaving only 295px of usable width at 375px.
- **Files Changed:**
  - `src/components/ui/table.tsx`
  - `src/components/shared/DataTable.tsx`
  - `src/app/(auth)/signup/page.tsx`
  - `src/app/(auth)/login/page.tsx`
  - `src/app/(app)/work-orders/page.tsx`
  - `src/app/(app)/assets/page.tsx`
- **Diff Summary:** Added `ResizeObserver` and scroll listener to `DataTable.tsx` with dynamic left and right edge shadow gradient overlays (`bg-gradient-to-r` and `bg-gradient-to-l`); added animated mobile scroll cue badge (`md:hidden`); updated auth container padding to `px-4 py-6 sm:px-6 sm:py-8`; added `flex-wrap` to action headers on mobile.
- **Tests Added:** Automated Playwright 375px mobile viewport verification testing scroll detection, shadow overlay activation, and card dimensions.
- **Commit Hash:** `b378fc3`
- **Verification Result:** Passed. Tables scroll smoothly with active gradient cues and mobile swipe badge. Signup form inputs fit comfortably with breathing room on 375px screens. Screenshot: `qa-fix-report/screenshots/6.9/after.png`.

---

### Task 6.10: Breadcrumbs Navigation in Detail Views
- **Priority:** P3 Polish
- **Bug:** Detail views (`/work-orders/[id]` and `/work-orders/templates`) lacked a hierarchical breadcrumb navigation bar for one-click return to parent list views.
- **Reproduction Evidence:** `qa-fix-report/screenshots/6.10/before.png`.
- **Root Cause:** No breadcrumb UI component existed in the project; pages only rendered back button arrows.
- **Files Changed:**
  - `src/components/ui/breadcrumb.tsx` (New)
  - `src/app/(app)/work-orders/[id]/page.tsx`
  - `src/app/(app)/work-orders/templates/page.tsx`
- **Diff Summary:** Built accessible `breadcrumb.tsx` component supporting `<Breadcrumb>`, `<BreadcrumbList>`, `<BreadcrumbItem>`, `<BreadcrumbLink>`, `<BreadcrumbPage>`, and `<BreadcrumbSeparator>`; integrated breadcrumbs into work order detail and template views with one-click return links.
- **Tests Added:** Playwright test asserting `nav[aria-label="breadcrumb"]` visibility, current page indicator, and parent navigation link clicks.
- **Commit Hash:** `90aacc0`
- **Verification Result:** Passed. Both detail views render clickable hierarchy path (`Work Orders > WO-0001` and `Work Orders > Templates`) with one-click return navigation. Screenshot: `qa-fix-report/screenshots/6.10/after.png`.

---

### Task 6.11: Real-Time onBlur Field Validation Across Forms
- **Priority:** P3 Polish
- **Bug:** Input field validation in create/edit dialogs only triggered upon submitting the form, failing to provide early feedback as users completed individual fields.
- **Reproduction Evidence:** `qa-fix-report/screenshots/6.11/before.png`.
- **Root Cause:** All dialog form components defaulted to `useForm({ mode: "onSubmit" })`.
- **Files Changed:**
  - `src/features/work-orders/components/WorkOrderForm.tsx`
  - `src/features/assets/components/AssetForm.tsx`
  - `src/features/locations/components/LocationForm.tsx`
  - `src/features/categories/components/CategoryForm.tsx`
  - `src/features/parts/components/PartForm.tsx`
  - `src/features/vendors/components/VendorForm.tsx`
  - `src/features/teams/components/TeamForm.tsx`
  - `src/features/users/components/InviteUserForm.tsx`
  - `src/features/requests/components/RequestForm.tsx`
  - `src/app/(app)/work-orders/templates/page.tsx`
  - `src/features/maintenance-plans/components/PlanFormDialog.tsx`
  - `src/features/auth/components/SignupForm.tsx`
- **Diff Summary:** Configured `mode: "onBlur"` across all 12 create/edit form components so Zod field validation runs immediately when an input loses focus.
- **Tests Added:** Playwright test validating that entering invalid text and blurring an input triggers instant field error display without submitting the form.
- **Commit Hash:** `f2df245`
- **Verification Result:** Passed. Verified on signup form, work order dialog, and template dialog. In-flight errors appear immediately on blur. Screenshot: `qa-fix-report/screenshots/6.11/after.png`.

---

### Task 6.12: Global Keyboard Shortcut Cheat Sheet
- **Priority:** P3 Polish
- **Bug:** No global keyboard shortcut reference existed, and power users had no discoverable hotkey guide for rapid navigation and work order creation.
- **Reproduction Evidence:** `qa-fix-report/screenshots/6.12/before.png`.
- **Root Cause:** Absence of a global shortcut listener and cheat sheet modal component.
- **Files Changed:**
  - `src/components/layout/KeyboardShortcutsDialog.tsx` (New)
  - `src/components/layout/AppShell.tsx`
  - `src/components/layout/Topbar.tsx`
  - `src/stores/uiStore.ts`
- **Diff Summary:** Created `KeyboardShortcutsDialog.tsx` displaying grouped shortcut commands (Navigation: `G+W`, `G+A`, `G+P`, `G+R`, `G+S`; Actions: `C`, `/`, `Ctrl+K`, `?`; General: `Esc`, `Enter`); added `?` global listener (ignoring inputs); mounted in `AppShell`; added `?` button trigger in `Topbar.tsx`.
- **Tests Added:** Playwright test testing `?` hotkey modal opening, Escape closing, Topbar button click, and `G + A` sequence navigation.
- **Commit Hash:** `5c4f66f`
- **Verification Result:** Passed. Pressing `?` opens the modal with accessible keycap badges; Escape closes it; `G + A` navigates to `/assets`. Screenshot: `qa-fix-report/screenshots/6.12/after.png`.

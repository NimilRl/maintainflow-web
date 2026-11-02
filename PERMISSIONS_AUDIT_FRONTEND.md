# MaintainFlow Frontend Permissions & Site Scoping Audit

**Document Version:** 1.0.0  
**Date:** November 1, 2026  
**Auditor:** Senior Next.js/React Reviewer  
**Repository:** `maintainflow-web` (`E:\antigravity demo\frontend\maintainflow-web`)  
**Scope:** Permissions, Role-Based Access Control (RBAC), and Facility Site Scoping (`X-Site-Id`) in the Frontend UI  

---

## 1. Executive Summary

### 1.1 Root Cause of the 403 "Permission denied: messages.read required" Trigger
The investigation examined why navigating to `/messages` produces red 403 network errors with the specific message:
```json
{
  "error": {
    "code": "FORBIDDEN",
    "message": "Permission denied: messages.read required"
  },
  "request_id": "..."
}
```
while `/auth/refresh` and `/notifications` succeed, despite the backend database showing `admin@demo.com` holds `system-role-admin` (which has `messages.read` on `demo-site-001`).

Our code trace and live reproduction revealed two interlocking root causes across the frontend and backend:

1. **Exact String Provenance (Backend Defect):**
   Across the entire codebase (frontend and backend), the exact string `"Permission denied: messages.read required"` appears in only one location:  
   `backend/src/modules/messages/conversations.service.ts` at line 1130 inside `getDirectory()`:
   ```typescript
   if (!caller.permissions?.includes('messages.read')) {
     throw new ForbiddenException('Permission denied: messages.read required');
   }
   ```
   In NestJS Passport JWT authentication, `caller` is `req.user` populated by `JwtStrategy.validate()`. The backend `JwtStrategy` selects only `id`, `tenantId`, `email`, `firstName`, `lastName`, `status`, `avatarUrl`, and `siteAccess`. **It never populates `req.user.permissions`.**  
   While `PermissionsGuard` computes permissions and attaches them to `req.userPermissions`, `getDirectory` checks `caller.permissions` (`req.user.permissions`), which is permanently `undefined`. Consequently, `!caller.permissions?.includes('messages.read')` **always evaluates to `true`**, unconditionally throwing a 403 error on every call to `GET /api/v1/messages/directory`, even for Tenant Owners and Admins.

2. **Frontend Contribution (Unconditional Component Mount & Query Execution):**
   In `src/features/messages/components/MessagesShell.tsx` (line 129), `<NewMessageDialog>` is mounted unconditionally on page load:
   ```tsx
   <NewMessageDialog
     open={dialogOpen}
     onOpenChange={setDialogOpen}
     initialMode={dialogInitialMode}
     onSelectConversation={handleSelectConversation}
   />
   ```
   Inside `src/features/messages/components/NewMessageDialog.tsx` (line 104), the query hook `useInfiniteDirectory` is called **without** `enabled: open`:
   ```tsx
   const { data: directoryData, ... } = useInfiniteDirectory({
     search: debouncedSearch || undefined,
   });
   ```
   Because `enabled` defaults to `true`, simply loading `/messages` immediately fires `GET /api/v1/messages/directory`. This triggers the backend 403 error described above.

3. **Frontend Side-Effect (Data Loss on 403):**
   In `src/features/messages/client.ts` (line 105), the client intercepts every 403 response:
   ```typescript
   if (response.status === 403) {
     const tenantId = user?.tenantId;
     if (tenantId && userId) {
       clearMessagesUserData(tenantId, userId);
     }
   }
   ```
   When the background directory query fails with 403, `clearMessagesUserData` executes immediately, wiping the user's stored delta sync cursor and local message drafts from `localStorage`.

4. **Status of Other Endpoints:**
   - `GET /api/v1/conversations`: Succeeds with `200 OK` when `X-Site-Id: demo-site-001` is attached. (If `X-Site-Id` points to an unauthorized or stale site, backend `PermissionsGuard` throws `403 "You do not have access to this site"`, not `"Permission denied: messages.read required"`).
   - `GET /api/v1/messages/unread-count`: Guarded only by `JwtAuthGuard`, not `PermissionsGuard`. Always succeeds with `200 OK` for authenticated users.
   - `GET /api/v1/notifications` and `POST /api/v1/auth/refresh`: Do not use `PermissionsGuard` or require `X-Site-Id`, so they always succeed with valid credentials.

---

## 2. API Client Headers & Dev Proxy Audit

The frontend codebase contains 4 locations where HTTP requests are dispatched to the backend, plus the Next.js dev proxy rewrite configuration.

### 2.1 Per-Client Header Table

| Client Location | Purpose | Sends `Authorization` | Sends `X-Site-Id` | Proxy Route Used | Architectural Gaps & Vulnerabilities |
| :--- | :--- | :---: | :---: | :---: | :--- |
| **`src/lib/api/client.ts`**<br/>(`customInstance`) | Core client for all Orval-generated queries/mutations (Work Orders, Assets, Parts, Roles, etc.) | **YES**<br/>(`Bearer <token>`) | **YES**<br/>(Reads `activeSiteId` from `siteStore`) | `/api/backend/v1/*`<br/>(Rewritten via Next dev proxy) | 1. Handles 401 with singleton token refresh and request retry.<br/>2. In SSR, bypasses proxy and targets `NEXT_PUBLIC_API_BASE_URL`.<br/>3. Does not invalidate TanStack Query cache when `activeSiteId` changes. |
| **`src/features/messages/client.ts`**<br/>(`request<T>`) | Dedicated client for Messages feature (conversations, messages, directory, sync, unread) | **YES**<br/>(`Bearer <token>`) | **YES**<br/>(Reads `activeSiteId` from `siteStore` or param) | **NO PROXY**<br/>(Direct cross-origin fetch to `NEXT_PUBLIC_API_URL` `http://localhost:3000/api/v1`) | 1. **No 401 refresh/retry logic**: Fails immediately on token expiry.<br/>2. **Destructive 403 handling**: Wipes drafts and sync cursors on any 403 error.<br/>3. Bypasses Next dev proxy rewrite rules. |
| **`src/stores/authStore.ts`**<br/>(`initAuth`) | Bootstrap token refresh on app launch / browser reload | **NO**<br/>(Body contains `refreshToken`) | **NO**<br/>(Auth route is site-agnostic) | `/api/backend/v1/auth/refresh`<br/>(Via Next dev proxy) | 1. Only refreshes access token; **never fetches `/auth/me` or `/users/me`**.<br/>2. Stored role in `localStorage` remains permanently stale after database role updates. |
| **`src/features/attachments/hooks/useAttachments.ts`** | Direct S3 / MinIO storage upload | **NO**<br/>(Presigned PUT URL) | **NO**<br/>(Site context not required for S3 PUT) | Direct S3 upload URL | Compliant with presigned PUT architecture. |
| **`next.config.ts`**<br/>(Dev Proxy Rewrite) | Next.js development reverse proxy | Passes through incoming headers | Passes through incoming headers | Rewrites `/api/backend/:path*` to `${BACKEND_BASE_URL}/api/:path*` | 1. Dev proxy preserves and forwards both `Authorization` and `X-Site-Id` correctly.<br/>2. Messages client does not use this proxy. |

---

## 3. Read-Only Reproduction & Network Trace

### 3.1 Trace of `GET /messages/unread-count`
- **Hook:** `useUnreadCount()` in `src/features/messages/hooks/useUnreadCount.ts`
- **Client Call:** `messagesClient.getUnreadCount()` in `src/features/messages/client.ts`
- **Transport:** `request<UnreadCountsResponse>("/messages/unread-count")`
- **Target URL:** `http://localhost:3000/api/v1/messages/unread-count`
- **Headers Attached by Frontend:**
  - `Content-Type: application/json`
  - `Authorization: Bearer <JWT_ACCESS_TOKEN>`
  - `X-Site-Id: demo-site-001`
- **Backend Route:** `@Controller('messages') @Get('unread-count')` in `unread.controller.ts`
- **Guards:** `@UseGuards(JwtAuthGuard)` (No `PermissionsGuard` attached)
- **Status & Body:** `200 OK`
  ```json
  {
    "data": {
      "total": 0,
      "conversations": [
        { "conversationId": "demo-dm-001", "unreadCount": 0, "muted": false },
        { "conversationId": "demo-channel-001", "unreadCount": 0, "muted": false }
      ]
    },
    "request_id": "1793576825333-qfym7zv"
  }
  ```

### 3.2 Network Behavior of All Requests Fired on `/messages` (as `admin@demo.com`)
When loading `http://localhost:4000/messages` as `admin@demo.com` with `X-Site-Id: demo-site-001`:

| Request URL | Method | Headers Sent (Names only) | `X-Site-Id` Value | Status | Response Summary |
| :--- | :---: | :--- | :---: | :---: | :--- |
| `/api/v1/conversations` | `GET` | `Content-Type`, `Authorization`, `X-Site-Id` | `demo-site-001` | **200 OK** | Returns array of user conversations |
| `/api/v1/messages/unread-count` | `GET` | `Content-Type`, `Authorization`, `X-Site-Id` | `demo-site-001` | **200 OK** | Returns `{ total: 0, conversations: [...] }` |
| `/api/v1/messages/directory` | `GET` | `Content-Type`, `Authorization`, `X-Site-Id` | `demo-site-001` | **403 Forbidden** | `{"error":{"code":"FORBIDDEN","message":"Permission denied: messages.read required"}}` |

### 3.3 Experimental Permutations of `X-Site-Id` Header

| Scenario | `GET /conversations` | `GET /messages/unread-count` | `GET /messages/directory` |
| :--- | :---: | :---: | :---: |
| **Valid `X-Site-Id: demo-site-001`** | **200 OK** | **200 OK** | **403 Forbidden** (`"Permission denied: messages.read required"`) |
| **Missing `X-Site-Id`** | **200 OK** *(falls back to `user.defaultSiteId`)* | **200 OK** | **403 Forbidden** (`"No site context — provide X-Site-Id header"`) |
| **Empty `X-Site-Id: ""`** | **200 OK** *(falls back to `user.defaultSiteId`)* | **200 OK** | **403 Forbidden** (`"No site context — provide X-Site-Id header"`) |
| **Invalid/Foreign `X-Site-Id`** | **403 Forbidden** (`"You do not have access to this site"`) | **200 OK** | **403 Forbidden** (`"You do not have access to this site"`) |

---

## 4. Frontend Permission Gating vs Backend Route Requirements

The frontend implements access control primarily through:
1. **Nav filtering** in `src/components/layout/navConfig.ts`.
2. **Coarse role checks** via `src/lib/permissions.ts` (`canManageWorkOrders`, `canManageSettings`, `canManageInventory`, `canManagePMPlans`).
3. **Component-level checks** in `MessageComposer.tsx` and `UsersTable.tsx`.
4. **Zero route-level guards**: `AuthGuard.tsx` only verifies `isAuthenticated`; any authenticated user can enter any route URL directly.

### 4.1 Permission Gating Mismatch Matrix

| Feature / UI Location | Frontend Check | Backend Route | Required Backend Permission | Mismatch Classification | Risk / Failure Mode |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Messages Navigation** (`navConfig.ts`) | `roles: ["owner", "admin", "manager", "technician", "requester", "operator", "viewer"]` (All roles allowed) | `GET /conversations` | `messages.read` | **UI Permissive, Backend Restrictive** | If a custom site role has `messages.read` revoked, the sidebar still displays "Messages". Clicking it throws a 403 on the page. |
| **Message Composer** (`MessageComposer.tsx`) | `(user as any).permissions?.includes("messages.send")`<br/>*Fallback:* `role !== "viewer" && accountType !== "Viewer"` | `POST /conversations/:id/messages` | `messages.send` + Participant membership | **UI Permissive, Backend Restrictive** | `user.permissions` is **never populated** in `authStore`. If a technician's role has `messages.send` revoked, composer remains enabled; send fails with 403. |
| **Users Table "Message" Action** (`UsersTable.tsx`) | `(currentUser as any).permissions?.includes("messages.send")`<br/>*Fallback:* `role !== "viewer" && accountType !== "Viewer"` | `POST /conversations` | `messages.manage_channels` or `messages.send` | **UI Permissive, Backend Restrictive** | Direct message button visible even when backend permission is absent. |
| **Roles Management** (`navConfig.ts`, `roles/page.tsx`) | `canManageSettings({ role })` (`role === "owner" \|\| role === "admin"`) | `GET /roles`<br/>`POST /roles`<br/>`PATCH /roles/:id` | `roles.manage` | **Coarse String Mismatch** | Custom roles with `roles.manage` granted are hidden by UI; users with synthetic role "admin" on other sites can see the UI but get 403 on API calls. |
| **Audit Log Page** (`navConfig.ts`, `audit-log/page.tsx`) | `canManageSettings` (`owner` or `admin`) | `GET /audit-logs` | `audit.read` | **Coarse String Mismatch** | A role holding `audit.read` (e.g. Compliance Auditor) is blocked by UI from accessing the page unless given full admin privileges. |
| **Webhooks Management** (`navConfig.ts`, `webhooks/page.tsx`) | `canManageSettings` (`owner` or `admin`) | `GET /webhooks`<br/>`POST /webhooks` | `webhooks.manage` | **Coarse String Mismatch** | Same as above. |
| **Escalation Rules** (`navConfig.ts`, `escalation-rules/page.tsx`) | `canManageSettings` (`owner` or `admin`) | `GET /escalation-rules` | `escalation.manage` | **Coarse String Mismatch** | Same as above. |
| **Work Orders Creation** (`WorkOrderCreateDialog.tsx`) | `canManageWorkOrders` (`role !== "operator" && accountType !== "Viewer"`) | `POST /work-orders` | `work_orders.create` | **Coarse Mismatch** | If `work_orders.create` is revoked on a technician, UI still presents the creation dialog; form submission fails with 403. |
| **Inventory Restock / Parts** (`parts/page.tsx`) | `canManageInventory` (`["owner", "admin", "manager", "technician"]`) | `POST /inventory`<br/>`PATCH /inventory/:id` | `inventory.create`<br/>`inventory.update` | **Coarse Mismatch** | Lacks fine-grained distinction between read, consume, and restock. |
| **Directory Search** (`NewMessageDialog.tsx`) | None (unconditional execution) | `GET /messages/directory` | `messages.read` | **UI Defect** | Hook fires on mount even when dialog is closed. Fails with 403 due to backend bug. |

---

## 5. Roles & Permissions Admin Pages Inventory

### 5.1 Screen Inventory

1. **Roles Page (`src/app/(app)/roles/page.tsx`):**
   - **Data Source:** `useRoles()` hook (`GET /roles`).
   - **Form Schema:**
     ```typescript
     const roleSchema = z.object({
       name: z.string().min(1, "Name required").max(100),
       description: z.string().max(500).optional(),
     });
     ```
   - **What it Edits:** Name and description only.
   - **Permission Keys Support:** **ZERO.** The UI provides no checkboxes, toggles, or tree controls for permission keys. It does not display or submit `permissionKeys`.
   - **Critical Consequence:** The backend `roles.service.ts` creates roles with an empty `permissionIds` list if omitted. Consequently, **every custom role created through the UI has 0 permissions in the database.** Any user assigned a custom role created through this page is locked out of all actions with 403 errors.
   - **Session Refresh:** `updateRole` only invalidates `getRolesControllerGetRolesQueryKey()`. It does not refresh the logged-in user's session or permissions.

2. **Teams Page (`src/app/(app)/teams/page.tsx`):**
   - **Data Source:** `useTeams()` hook (`GET /teams`).
   - **What it Edits:** Team name, description, and user member assignments.
   - **Permissions:** Teams in MaintainFlow are grouping containers for work order routing; they do not carry RBAC permissions.

3. **People / User Invitation (`src/features/users/components/InviteUserForm.tsx`):**
   - **Data Source:** Roles list (`GET /roles`) and Sites list (`GET /sites`).
   - **What it Edits:** User email, first name, last name, assigned `roleId`, and primary `siteId`.
   - **Permissions:** Does not display granular permissions. If an admin assigns one of the custom roles created in the Roles page, the invited user will have 0 permissions upon login.

---

## 6. Security Review

### 6.1 Client-Side-Only Gating
All UI checks (`canManageSettings`, `canManageWorkOrders`, `roles` array in `navConfig.ts`) are purely cosmetic. They conditionally hide or disable buttons and navigation items. This correctly adheres to defense-in-depth provided the backend enforces security. However, because the frontend does not know the actual permissions granted by the backend, it frequently presents controls that result in 403 errors upon interaction.

### 6.2 Permission Data Trusted from `localStorage`
- The client persists `maintainflow_user` in `localStorage` as an unverified JSON object.
- On browser reload, `initAuth()` reads `maintainflow_user` from `localStorage` and immediately sets `user: storedUser` in `authStore`.
- A user can edit `maintainflow_user` in DevTools, set `role: "owner"`, and reload. The UI will instantly reveal all administrative navigation links (Roles, Audit Log, Webhooks, Escalations). While backend requests will fail with 403, the interface displays restricted UI elements.

### 6.3 Multi-Site Role Pollution
In `src/features/auth/hooks/useLogin.ts`:
```typescript
export function deriveRole(siteAccess?: LoginResponseData["user"]["siteAccess"]): AuthUser["role"] {
  // Scans ALL siteAccess entries across all sites
  if (tokens.some((t) => t.includes("owner") || t === "system-role-admin" || t.includes("admin"))) {
    return "owner";
  }
  ...
}
```
If a user is an `Admin` at Facility A, but only a `Technician` at Facility B, `deriveRole` permanently stamps them as `"owner"` globally in `authStore`. When they switch facility scope to Facility B in the `Topbar` facility selector, the UI continues treating them as an Owner, presenting buttons that backend `PermissionsGuard` will reject with 403.

### 6.4 Token & Site Storage Scoping
- `maintainflow_refresh_token` and `maintainflow_user_id` are stored globally in `localStorage`.
- `maintainflow_site_storage` persists `activeSiteId` globally without tenant or user isolation. If multiple users share a machine, User B may inherit User A's `activeSiteId`.
- Message drafts and delta sync cursors in `src/features/messages/keys.ts` are properly scoped by `tenantId` and `userId` (`maintainflow:messages:<type>:<tenantId>:<userId>`).

### 6.5 Error Handling Behavior on 401 & 403
- **401 Unauthorized:**
  - `src/lib/api/client.ts` correctly catches 401, invokes a singleton `refreshAccessToken()` promise, updates tokens, and retries the failed request.
  - `src/features/messages/client.ts` has **no 401 retry handler**. Any request to messages failing with 401 immediately fails without attempting token refresh.
- **403 Forbidden:**
  - `src/lib/api/client.ts` parses the 403 into an `ApiError` and renders standard `ErrorState` components.
  - `src/features/messages/client.ts` catches any 403 and immediately runs `clearMessagesUserData(tenantId, userId)`, purging the user's stored drafts and delta sync cursor. This produces unintended data loss when non-critical requests (such as directory search) fail.

### 6.6 Stale TanStack Query Caches on Site Switching
When switching sites via the dropdown in `src/components/layout/Topbar.tsx`:
```typescript
onClick={() => setActiveSiteId(site.id)}
```
The application updates `activeSiteId` in `useSiteStore`. However:
1. It **does not invalidate TanStack Query cache**.
2. It **does not refetch user permissions** for the new site.
All queries (Work Orders, Assets, Messages) remain cached with data from the previous site until manual interaction or cache TTL expiry.

---

## 7. Findings Ranked by Severity

### Critical
1. **CRITICAL-1 (Backend Defect): `getDirectory` checks nonexistent `caller.permissions`**  
   *File:* `backend/src/modules/messages/conversations.service.ts:1129`  
   *Impact:* Every call to `GET /api/v1/messages/directory` returns `403 Forbidden: "Permission denied: messages.read required"` because `caller` (`req.user`) lacks `permissions`.
2. **CRITICAL-2 (Frontend Messages Shell): Unconditional Mount of `NewMessageDialog`**  
   *File:* `src/features/messages/components/MessagesShell.tsx:129` & `NewMessageDialog.tsx:104`  
   *Impact:* `MessagesShell` mounts `NewMessageDialog` on initial load, which immediately runs `useInfiniteDirectory` without checking `enabled: open`. This produces the visible red 403 error on `/messages`.
3. **CRITICAL-3 (Frontend Messages Client): Unintended Data Loss on 403**  
   *File:* `src/features/messages/client.ts:105`  
   *Impact:* Catching any 403 error triggers `clearMessagesUserData()`, wiping valid user drafts and sync cursors whenever the directory query fails.

### High
4. **HIGH-1: Custom Roles Created with 0 Permissions**  
   *File:* `src/app/(app)/roles/page.tsx:25-90`  
   *Impact:* The Roles dialog does not support selecting permissions and omits `permissionKeys` on creation. Custom roles are persisted in the database with 0 permissions, breaking any user assigned to them.
5. **HIGH-2: Global Multi-Site Role Pollution**  
   *File:* `src/features/auth/hooks/useLogin.ts:40-67`  
   *Impact:* `deriveRole()` flattens role access across all sites into a single global role, ignoring the active site scope.
6. **HIGH-3: Missing 401 Refresh in Messages API Client**  
   *File:* `src/features/messages/client.ts:60-120`  
   *Impact:* Messages client does not retry on 401 or refresh expired tokens, unlike `src/lib/api/client.ts`.
7. **HIGH-4: Frontend Never Fetches `/auth/me` with `X-Site-Id`**  
   *File:* `src/stores/authStore.ts:90-150`  
   *Impact:* The backend endpoint `GET /auth/me` returns `activePermissions` for the specified `X-Site-Id`, but the frontend never calls it on login, reload, or site switch.

### Medium
8. **MEDIUM-1: Site Switcher Does Not Invalidate TanStack Query Cache**  
   *File:* `src/components/layout/Topbar.tsx:110`  
   *Impact:* Switching sites leaves stale data from the previous facility visible in the UI.
9. **MEDIUM-2: Phantom Permission Property in Components**  
   *File:* `src/features/messages/components/MessageComposer.tsx:55` & `src/features/users/components/UsersTable.tsx:100`  
   *Impact:* Components attempt to read `user.permissions`, which does not exist in `authStore`.
10. **MEDIUM-3: Zero Route-Level Authorization Guards**  
    *File:* `src/features/auth/components/AuthGuard.tsx`  
    *Impact:* Authenticated non-admin users can access admin route URLs directly.

### Low
11. **LOW-1: Storage Scoping for Site and Auth Tokens**  
    *File:* `src/stores/authStore.ts` & `src/stores/siteStore.ts`  
    *Impact:* Auth tokens and active site ID are stored in global `localStorage` keys without user or tenant namespaces.

---

## 8. Prioritized Fix Plan

> **Note:** Per audit instructions, **no code has been modified**. The following prioritized plan outlines the exact files and smallest safe changes required to resolve the issues.

### Step 1: Frontend Immediate Hotfix (Prevent Unintended 403 & Data Wipe)
*Smallest safe change, frontend repo only.*

1. **Gate Directory Query by Modal Open State:**
   - **File:** `src/features/messages/components/NewMessageDialog.tsx`
   - **Change:** Pass `enabled: open` to `useInfiniteDirectory`:
     ```typescript
     const { data: directoryData, ... } = useInfiniteDirectory({
       search: debouncedSearch || undefined,
       enabled: open,
     });
     ```
   - **Result:** Stops the background query from executing when `/messages` loads. Eliminates the red 403 request on page load.

2. **Restrict Destructive 403 Storage Cleanup:**
   - **File:** `src/features/messages/client.ts`
   - **Change:** Only trigger `clearMessagesUserData()` if the 403 occurs on critical session or sync endpoints (`/messages/sync` or conversation thread access), **not** on secondary queries like `/messages/directory`.
   - **Result:** Prevents drafting loss and sync cursor resets.

3. **Add 401 Token Refresh to Messages Client:**
   - **File:** `src/features/messages/client.ts`
   - **Change:** Align `request<T>` with `src/lib/api/client.ts` by handling 401 status with token refresh and retry before throwing.

### Step 2: Backend Bug Fix Request
*Requires backend repo adjustment.*

- **File:** `backend/src/modules/messages/conversations.service.ts` (line 1129)
- **Problem:** `caller.permissions?.includes('messages.read')` checks `req.user.permissions`, which is `undefined`.
- **Solution:** Change to check permissions attached by `PermissionsGuard` or resolve permissions via `userSiteAccess`:
  ```typescript
  // Check req.userPermissions (attached by PermissionsGuard) or caller permissions if set
  const hasPerm = caller.permissions?.includes('messages.read') || (req as any).userPermissions?.has('messages.read');
  ```

### Step 3: Frontend Site-Aware Session & Permission Hydration
*Architectural alignment with backend RBAC.*

1. **Hydrate Permissions from `GET /auth/me`:**
   - **File:** `src/stores/authStore.ts`
   - **Change:** In `initAuth()` and after `authControllerLogin()`, invoke `GET /auth/me` with `X-Site-Id: activeSiteId`.
   - **Store:** Save `activePermissions: string[]` in `authStore`.
2. **Invalidate Cache on Facility Switch:**
   - **File:** `src/components/layout/Topbar.tsx`
   - **Change:** In `setActiveSiteId(site.id)`, call `queryClient.invalidateQueries()` and refetch `/auth/me` to update active site permissions.
3. **Align Permission Helpers:**
   - **File:** `src/lib/permissions.ts`, `MessageComposer.tsx`, `UsersTable.tsx`
   - **Change:** Check `authStore.getState().activePermissions.includes('messages.send')` instead of relying on synthetic role string fallbacks.

### Step 4: Settings > Roles Page Enhancement
*Enable real RBAC role creation.*

- **File:** `src/app/(app)/roles/page.tsx`
- **Change:** Expand `RoleDialog` to fetch all available permissions and render categorized permission checkboxes (Work Orders, Messages, Inventory, Admin). Submit `permissionKeys: string[]` in `CreateRoleDto` and `UpdateRoleDto`.


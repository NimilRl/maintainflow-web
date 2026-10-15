# Role & Permission Management: Feature Plan & API Specification Audit

> **Status:** Phase 0 Completed — CHECKPOINT 0  
> **Source of Truth:** Live OpenAPI Spec at `https://eliteserver.tail46b86c.ts.net:8443/api/docs-json` (`docs/audit/api/roles-spec.json`)  
> **Repository:** `NimilRl/maintainflow-web`  

---

## 1. Specification & Operations Matrix

This matrix documents every operation related to roles, permissions, user role assignments, and site access in the live backend spec.

| Method | Path | Summary & Purpose | Permission Required | Request Schema | Response Schema | Success Code | Documented Error Codes |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **GET** | `/api/v1/roles` | List all system and tenant custom roles with full permission lists | `users.read` | *None* | `RoleResponseDto[]` | `200 OK` | `401` Unauthorized<br>`403` Forbidden (`users.read`) |
| **POST** | `/api/v1/roles` | Create a new custom role with name, description, and permissions | `roles.manage` | `CreateRoleDto` | `RoleResponseDto` | `201 Created` | `400` Validation error<br>`401` Unauthorized<br>`403` Forbidden (`roles.manage`) |
| **PATCH** | `/api/v1/roles/{id}` | Update custom role name, description, or permissions | `roles.manage` | `UpdateRoleDto` | `RoleResponseDto` | `200 OK` | `400` System role / Validation error<br>`401` Unauthorized<br>`403` Forbidden (`roles.manage`)<br>`404` Role not found |
| **DELETE** | `/api/v1/roles/{id}` | Delete a custom role (must not be system or currently assigned) | `roles.manage` | *None* (path param `id`) | *None* (Empty body) | `204 No Content` | `400` System / Assigned role cannot be deleted<br>`401` Unauthorized<br>`403` Forbidden (`roles.manage`)<br>`404` Role not found |
| **GET** | `/api/v1/users/roles` | *(Deprecated in favor of GET /roles)* List system & custom roles | `USERS_READ` | *None* | `RoleWithPermissionsResponseDto[]` | `200 OK` | `401` Unauthorized<br>`403` Forbidden (`USERS_READ`) |
| **POST** | `/api/v1/users/{id}/site-access` | Grant or update site access for user with role ID | `USERS_UPDATE` | `GrantSiteAccessDto` | `UserActionMessageResponseDto` | `200 OK` | `400` Validation failed on siteId/roleId<br>`401` Unauthorized<br>`403` Forbidden (`USERS_UPDATE`)<br>`404` User not found |
| **DELETE** | `/api/v1/users/{id}/site-access/{siteId}` | Revoke site access for a specific site from a user | `USERS_UPDATE` | *None* (path params `id`, `siteId`) | *None* (Empty body) | `204 No Content` | `401` Unauthorized<br>`403` Forbidden (`USERS_UPDATE`) |
| **POST** | `/api/v1/users/invite` | Invite new user to tenant with primary site and role ID | `USERS_INVITE` | `InviteUserDto` | `InviteUserResponseDto` | `201 Created` | `400` Validation failed<br>`401` Unauthorized<br>`403` Forbidden (`USERS_INVITE`)<br>`409` User email exists |
| **PATCH** | `/api/v1/users/{id}` | Update user profile fields (firstName, lastName, phone, avatarUrl) | `USERS_UPDATE` | `UpdateUserDto` | `UserResponseDto` | `200 OK` | `400` Validation failed<br>`401` Unauthorized<br>`403` Forbidden (`USERS_UPDATE`)<br>`404` User not found |
| **GET** | `/api/v1/auth/me` | Fetch authenticated user profile with site access array | *Authenticated* | *None* | `UserMeResponseDto` | `200 OK` | `401` Missing or invalid token |

---

## 2. Detailed Data Contracts (Schemas & DTOs)

### `RoleResponseDto`
Returned by `GET /api/v1/roles`, `POST /api/v1/roles`, `PATCH /api/v1/roles/{id}`:
```typescript
interface RoleResponseDto {
  id: string; // Slug for system roles (e.g. "admin", "technician"); UUID for custom roles
  name: string;
  isSystemRole: boolean;
  tenantId?: string | null; // null for system roles; tenant UUID for custom roles
  rolePermissions: Array<{
    permission: {
      id: string; // Permission UUID
      key: string; // e.g. "work_orders.read", "roles.manage"
      description: string; // e.g. "View work orders and procedures"
    };
  }>;
}
```

### `CreateRoleDto`
Payload for `POST /api/v1/roles`:
```typescript
interface CreateRoleDto {
  name: string; // Required. string, maxLength: 100, trimmed
  description?: string; // Optional. string
  permissionKeys?: string[]; // Optional. Array of permission keys, e.g. ["work_orders.read", "work_orders.create"]
  permissionIds?: string[]; // Optional. Array of permission UUIDs
}
```

### `UpdateRoleDto`
Payload for `PATCH /api/v1/roles/{id}`:
```typescript
interface UpdateRoleDto {
  name?: string; // Optional. string, maxLength: 100
  description?: string; // Optional. string
  permissionKeys?: string[]; // Optional. Array of permission keys
  permissionIds?: string[]; // Optional. Array of permission UUIDs
}
```

### `GrantSiteAccessDto`
Payload for `POST /api/v1/users/{id}/site-access`:
```typescript
interface GrantSiteAccessDto {
  siteId: string; // Required. UUID format
  roleId: string; // Required. Role ID (system slug or custom UUID)
}
```

### `InviteUserDto`
Payload for `POST /api/v1/users/invite`:
```typescript
interface InviteUserDto {
  email: string; // Required. Email format
  firstName: string; // Required. Min 1, max 50
  lastName: string; // Required. Min 1, max 50
  phone?: string; // Optional
  siteId: string; // Required. Primary site UUID
  roleId: string; // Required. System role slug or custom UUID
}
```

### `UserMeResponseDto`
Returned by `GET /api/v1/auth/me`:
```typescript
interface UserMeResponseDto {
  id: string;
  tenantId: string;
  email: string;
  firstName: string;
  lastName: string;
  phone?: string | null;
  avatarUrl?: string | null;
  status: string;
  lastLoginAt?: string | null;
  createdAt: string;
  siteAccess: Array<{
    id: string;
    siteId: string;
    roleId: string;
    site: { id: string; name: string };
    role: { id: string; name: string };
  }>;
}
```

---

## 3. System Role Identification & Immutability Rules

From the response schema and endpoint behavior in the live OpenAPI spec:
1. **`isSystemRole` Flag**: `RoleResponseDto.isSystemRole === true` definitively marks a role as a built-in system role. Custom tenant roles have `isSystemRole === false`.
2. **`tenantId` Isolation**: System roles have `tenantId: null` because they exist globally across all tenants. Custom roles have `tenantId: "<caller-tenant-uuid>"`.
3. **Role ID Format**: System role IDs are permanent lowercase slug identifiers (`"admin"`, `"manager"`, `"technician"`, `"requester"`, `"viewer"`). Custom role IDs are standard UUIDs generated at creation (e.g. `"dddddddd-dddd-4ddd-8ddd-dddddddddddd"`).
4. **Backend Enforcement**:
   - `PATCH /api/v1/roles/{id}` explicitly returns `400 Bad Request` with message `"System role cannot be modified or validation failed"` when called on a system role ID.
   - `DELETE /api/v1/roles/{id}` explicitly returns `400 Bad Request` with message `"System role or currently assigned role cannot be deleted"` when called on a system role ID.
5. **Frontend UI Contract**:
   - System roles are strictly **read-only**: display lock icon, `"System"` badge, and `"Read-only"` tooltip.
   - Only action available on system roles is **View** (opens read-only inspector) and **Duplicate** (pre-fills create form with name `"Copy of <name>"` and the same permissions).
   - System roles NEVER display Edit or Delete controls.

---

## 4. Backend Gaps & Proposed Solutions

### Gap 1: No Endpoint for Permission Catalog (`GET /permissions`)
- **Finding:** The backend provides no `GET /permissions` or permission catalog endpoint. All available permissions exist only inside the `rolePermissions` array of existing roles returned by `GET /api/v1/roles`.
- **Proposed Backend Addition:**
  - Endpoint: `GET /api/v1/permissions`
  - Method: `GET`
  - Permission: `roles.manage` or `users.read`
  - Response: `Array<{ id: string; key: string; module: string; description: string }>`
- **Frontend Temporary Strategy (Per Prompt Instructions):**
  - Derive the permission catalog dynamically from the union of all `rolePermissions` returned by `GET /api/v1/roles`.
  - Extract module name from key prefix (e.g., `work_orders.read` -> module `work_orders`, action `read`).
  - Generate a human-readable title from the key (e.g., `work_orders.create` -> "Create work orders") and use `permission.description` if present.
  - This derived catalog is clearly marked in `src/features/roles/utils/permissionCatalog.ts` as a temporary frontend derivation until `GET /api/v1/permissions` is added.

### Gap 2: Current User Permissions in `GET /auth/me`
- **Finding:** `GET /api/v1/auth/me` returns `siteAccess: Array<{ siteId, roleId, role: { id, name } }>`. The role object in `auth/me` does **not** include the role's permissions or permission keys.
- **Frontend Strategy:**
  - Build a reactive permission-checker hook/helper: `can(permissionKey: string)`.
  - Look up the user's active site from `useSiteStore.getState().activeSiteId`.
  - Find the matching `siteAccess` record to get the user's active `roleId`.
  - Correlate `roleId` with the roles list cached from `GET /api/v1/roles` to retrieve the active permissions for that role.
  - When a user's role is updated or modified, invalidate both `["auth", "me"]` and `["roles"]` queries so permissions refresh instantly without requiring a re-login.

### Gap 3: Role Usage Count
- **Finding:** `RoleResponseDto` has no `userCount` or `assignedUserCount` field.
- **Frontend Strategy:**
  - Per prompt: "do not compute it from unrelated calls unless the spec has no field and I approve".
  - In the delete dialog, show the role name and note that roles assigned to users cannot be deleted.
  - If the server answers `400` or `409` indicating the role is in use, surface: `"This role is still assigned to users. Reassign them first."` with a direct link/button to the People & Users page (`/users`).

### Gap 4: Error Status Code for In-Use Role Deletion
- **Finding:** The spec documents `400` (`"System role or currently assigned role cannot be deleted"`), whereas standard REST and prompt mention `409 Conflict`.
- **Frontend Strategy:**
  - Handle both `400` (matching the message substring `"assigned"`) and `409 Conflict` gracefully to present the specialized reassignment guidance.

---

## 5. Existing Frontend Code Audit

| File | Lines | Current Status | Issues & Deficiencies |
| :--- | :--- | :--- | :--- |
| `src/app/(app)/roles/page.tsx` | 24, 112 | Broken | Uses legacy `canManageSettings({ role: user?.role })` with hardcoded role name instead of `can("roles.manage")`. Direct URL access lacks a permission-denied guard. |
| `src/app/(app)/roles/page.tsx` | 27–106 | Broken / Incomplete | `RoleDialog` only supports editing `name` and `description`. Zero permission selection UI. System roles lack View and Duplicate actions. Custom roles lack View and Duplicate actions. Uses native `confirm()` for delete. |
| `src/features/roles/hooks/useRoles.ts` | 29–65 | Incomplete | Invalidation only targets `roles`. Fails to invalidate user lists, role pickers, or current user permissions when roles are mutated. |
| `src/features/roles/__tests__/roles.test.ts` | 1–81 | Existing | Tests HTTP calls for Orval-generated functions, but lacks component tests, permission tree tests, and edge-case handling. |
| `src/components/layout/navConfig.ts` | 265–272 | Broken | Gated on `roles: ["owner", "admin"]` (hardcoded legacy role strings) instead of permission-based gating (`roles.manage`). |
| `src/lib/permissions.ts` | 8–57 | Outdated | Exclusively role-string based (`"owner" \| "admin" \| ...`). Missing unified `can(permissionKey)` permission checker. |
| `src/stores/authStore.ts` | 9–20 | Incomplete | `AuthUser` stores a single static role string rather than multi-site access context. |
| `src/features/users/components/InviteUserForm.tsx` | 41–45, 70–73 | Broken | Looks for nonexistent ID `"system-role-technician"` instead of slug `"technician"`. Role select is an un-grouped flat select lacking permission tooltips. |
| `src/features/users/types.ts` | 4–6 | Outdated | Mentions deprecated `GET /api/v1/users/roles`. |
| `src/app/(app)/users/page.tsx` | 1–161 | Incomplete | Displays users and roles in table, but row click does not open user detail/edit drawer to manage site-access and role assignment via `POST /users/{id}/site-access`. |

---

## 6. Implementation Architecture & Phased Roadmap

### Phase 1: Data Layer & Typed Roles API
- Create robust, spec-compliant roles module in `src/features/roles/api/rolesApi.ts` and enhanced `useRoles` hook.
- Implement comprehensive cache invalidation: invalidate `roles`, `users`, site-access queries, and `["auth", "me"]`.
- Implement dynamic permission catalog derivation (`derivePermissionCatalog(roles)`).
- Add unit tests verifying payloads, slug-based system role IDs, and 204 DELETE handling.

### Phase 2: Roles List Page (`/roles`)
- Secure route with `can("roles.manage")` / `can("users.read")` permission guard. Show accessible Permission Denied state on unauthorized direct access.
- Build search and sortable role list: Name, Description, Type Badge (System Lock / Custom), Permission Count, and Actions.
- System roles: Lock icon, "Read-only" tooltip, View & Duplicate buttons.
- Custom roles: View, Edit, Duplicate, Delete buttons.
- Responsive design, loading skeleton, empty state, error state with retry.

### Phase 3: Role Editor (Drawer / Modal)
- Unified editor with 4 modes: View (read-only with banner), Edit, Create, Duplicate (pre-filled with `"Copy of <name>"`).
- Permission selector:
  - Grouped by module prefix with collapsible sections.
  - Module header checkbox with indeterminate (`aria-checked="mixed"`), checked, and unchecked states.
  - Permission search filter across all groups.
  - "Select all" and "Clear all" bulk actions.
  - Sticky summary bar with selected count and action buttons.
  - Escalation protection: if user cannot manage specific permissions, display tooltip.
  - Unsaved-changes tracker with dirty confirmation guard.

### Phase 4: Delete Flow
- Accessible confirmation dialog for custom roles.
- Prevent triggering delete on system roles.
- Handle `400` / `409` assigned role response with friendly message: *"This role is still assigned to users. Reassign them first."* and link to `/users`.
- Invalidate query cache upon successful 204 deletion.

### Phase 5: End-to-End Role Integration
- **User Invite**: Group roles (System vs Custom) in `InviteUserForm` with permission count badges and hover tooltips. Ensure role slug/UUID is passed directly.
- **User Detail & Site Access**: Add site-access management (`POST /users/{id}/site-access` and `DELETE /users/{id}/site-access/{siteId}`).
- **Permission-aware UI**: Implement `can(permissionKey)` and migrate hardcoded `role === "admin"` checks to granular permissions across navigation and views. Refresh current user permissions immediately if user's own role changes.

### Phase 6: Quality, Accessibility & Verification
- Full WCAG AA keyboard navigation, `aria-expanded`, focus management in dialogs/drawers.
- Unit and component tests for permission selector, indeterminate state, unsaved changes guard, and delete dialog.
- Static checks: `npm run type-check`, `npm run lint`, `npm run build`, `npm test`.

### Phase 7: Live Verification
- Execute automated/scripted live API verification against `https://eliteserver.tail46b86c.ts.net:8443` if test credentials are provided.

---

## 7. Checkpoint 0: Questions for User

1. **Permission Gating for `/roles`:**
   - In the spec, `GET /roles` requires `users.read`, while `POST /roles`, `PATCH /roles/{id}`, and `DELETE /roles/{id}` require `roles.manage`.
   - **Question:** Should users who have `users.read` but lack `roles.manage` be permitted to view the Roles list and view role details in read-only mode (with Create/Edit/Delete hidden), or should direct access to `/roles` strictly require `roles.manage`?
2. **Route Location:**
   - The route is currently mounted at `/roles` under the Admin navigation section. Is `/roles` the canonical URL, or would you prefer it relocated to `/settings/roles` (with `/roles` redirecting)?
3. **Usage Count on Role Cards:**
   - The spec does not return `userCount` on `RoleResponseDto`. Should we compute user counts client-side by cross-referencing `GET /api/v1/users`, or omit user counts from role cards and rely on the server's rejection if deleting an assigned role?
4. **Temporary Permission Catalog Approval:**
   - Since the backend does not provide `GET /permissions`, do you approve deriving the catalog dynamically from the union of permissions across all roles returned by `GET /api/v1/roles`?

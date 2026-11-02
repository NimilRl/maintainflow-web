# MaintainFlow — Out-of-Scope Architecture & RBAC Tickets

The following items were identified during the Frontend Permissions & Site Scoping Audit (`PERMISSIONS_AUDIT_FRONTEND.md`) and are cataloged here for subsequent scheduling outside of Milestone F-B.

---

### TICKET-001: Multi-Site Role Pollution in `deriveRole()`
- **File:** `src/features/auth/hooks/useLogin.ts` (lines 40–70)
- **Problem:** `deriveRole(siteAccess)` flattens roles across *all* sites assigned to the user into a single global role (`owner` | `admin` | `manager` | etc.). If a user is an Admin at Site A and a Technician at Site B, their client session permanently holds `"owner"`/`"admin"`.
- **Failure Mode:** When switching facility scope to Site B, the UI presents administrative controls, but backend requests with `X-Site-Id: site-b` fail with 403 Forbidden.
- **Proposed Solution:** Scope `deriveRole` to the currently active `siteId`, and re-derive `user.role` whenever `activeSiteId` in `siteStore` changes.

---

### TICKET-002: Session Permission Hydration via `GET /auth/me`
- **File:** `src/stores/authStore.ts`
- **Problem:** The backend provides `GET /auth/me` which accepts the `X-Site-Id` header and returns `{ activePermissions: string[], siteAccess: [...] }`. Currently, neither `initAuth()` nor `useLogin()` invokes `/auth/me`. The frontend `authStore` has zero knowledge of real backend permission keys (`messages.read`, `work_orders.create`, `roles.manage`, etc.).
- **Proposed Solution:** In `authStore.initAuth()` and after login, fetch `/auth/me` with `X-Site-Id: activeSiteId` and store `activePermissions: string[]` on `useAuthStore`.

---

### TICKET-003: TanStack Query Cache Invalidation on Site Switch
- **File:** `src/components/layout/Topbar.tsx` (line 110)
- **Problem:** The facility selector dropdown calls `setActiveSiteId(site.id)` in `siteStore`, but does not invalidate the TanStack Query cache.
- **Failure Mode:** Stale data (work orders, assets, messages, parts) from the previous facility remains visible in the UI until manual refresh or query TTL expiry.
- **Proposed Solution:** On site change, call `queryClient.invalidateQueries()` and refetch `/auth/me` to refresh active site permissions.

---

### TICKET-004: Roles Page Granular Permission Picker
- **File:** `src/app/(app)/roles/page.tsx`
- **Problem:** `RoleDialog` only inputs `name` and `description`. It completely lacks permission selection controls (checkboxes/tree) and omits `permissionKeys` from `CreateRoleDto` / `UpdateRoleDto`.
- **Critical Failure Mode:** The backend `roles.service.ts` creates custom roles with 0 permissions when `permissionKeys` is omitted. Any teammate assigned a custom role created through this page is locked out with 403 on all actions.
- **Proposed Solution:** Expand `RoleDialog` to fetch all available permission definitions and render categorized permission checkboxes (Work Orders, Messages, Inventory, Admin). Submit `permissionKeys: string[]` in the DTO.


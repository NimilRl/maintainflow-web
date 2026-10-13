# Frontend API Calls Inventory

**Generated:** 2026-10-13  
**Codebase:** `E:\antigravity demo\frontend\maintainflow-web`  
**Scope:** All HTTP calls made by the Next.js frontend to the NestJS CMMS backend.

---

## 1. HTTP Layer Description

### Architecture Overview

The frontend uses a **code-generated client** pattern driven by [Orval](https://orval.dev/) from the live OpenAPI spec at `https://eliteserver.tail46b86c.ts.net:8443/api/docs-json`. Generated hooks and fetch functions live in `src/lib/api/generated/`.

**Data flow:**
1. React component → feature hook (`src/features/<domain>/hooks/`)
2. Feature hook → Orval-generated React Query hook (`src/lib/api/generated/<domain>/<domain>.ts`) or direct `customInstance` call
3. Generated hook/`customInstance` → `src/lib/api/client.ts` (`customInstance` function)
4. `customInstance` → browser `fetch()` via Next.js proxy rewrite → NestJS backend

### `customInstance` (the HTTP transport)

**File:** `src/lib/api/client.ts`

Key behaviors:
- **Single entry point** for all HTTP calls (both generated hooks and manual calls share it).
- **Bearer token injection:** reads `accessToken` from `useAuthStore.getState()` and sets `Authorization: Bearer <token>` on every request.
- **URL rewriting:** in the browser, any path beginning with `/api/` is rewritten to `/api/backend/` before sending, so the Next.js proxy rule in `next.config.ts` routes it to the backend without CORS issues. On the server side, the full `NEXT_PUBLIC_API_BASE_URL` (or fallback `https://eliteserver.tail46b86c.ts.net:8443`) is prepended.
- **401 token refresh:** on a 401 response (excluding `/auth/login` and `/auth/refresh`), a singleton `activeRefreshPromise` is initiated calling `POST /api/v1/auth/refresh`. On success the request is retried once with the new token; on failure `logout()` is called.
- **Error parsing:** reads response body as text, attempts JSON parse, then extracts the human-readable message from several NestJS error shapes:
  - `{ error: { message, details, code } }` (nested)
  - `{ message: string | string[] }` (standard NestJS)
  - `{ error: string }`
  - Raw HTML/text fallback
- **Response envelope:** all success responses go through `unwrap*` helpers in `src/lib/api/unwrap.ts`. The backend wraps data in `{ data: T, request_id?: string }`. Helpers: `unwrapData<T>`, `unwrapArray<T>`, `unwrapPaginated<T>`.
- **204 No Content:** returns `{}` as T without attempting to parse body.
- **Content-Type:** all request bodies are sent as `application/json`.

### Orval Code Generation

**Config file:** `orval.config.ts`

Two output targets are generated:
- **React Query hooks** → `src/lib/api/generated/` (tags-split by controller, `react-query` client)
- **Zod schemas** → `src/lib/api/generated/zod/` (tags-split, validation only)

Both point to the same OpenAPI source. The custom mutator (`src/lib/api/client.ts#customInstance`) is injected for all generated calls.

### Response Envelope Unwrap Helpers

**File:** `src/lib/api/unwrap.ts`

| Helper | Usage |
|--------|-------|
| `unwrapData<T>(response)` | Single entity: `{ data: T }` → `T` |
| `unwrapArray<T>(response)` | Array: `{ data: T[] }` or `T[]` → `T[]`; handles double-nested `{ data: { data: T[] } }` |
| `unwrapPaginated<T>(response)` | Paginated: `{ data: T[], meta }` → `{ data: T[], meta: PaginationMeta }` |

---

## 2. Environment Variables

| Variable | File | Value (example) | Purpose |
|----------|------|-----------------|---------|
| `NEXT_PUBLIC_API_BASE_URL` | `.env.local`, `.env.example` | `http://localhost:3000` / `https://example.com` | Backend base URL used server-side; browser uses the proxy path |
| `DEMO_EMAIL` | `.env.example` | `admin@example.com` | E2E/demo test credential (not used in app code) |
| `DEMO_PASSWORD` | `.env.example` | `your_password_here` | E2E/demo test credential (not used in app code) |

**Fallback hardcoded value (in code):**  
`https://eliteserver.tail46b86c.ts.net:8443` — used in `src/lib/api/client.ts` (`getBaseUrl()`) and `next.config.ts` when `NEXT_PUBLIC_API_BASE_URL` is not set.

---

## 3. Token Storage & Auth Flow

### Storage

| Token | Storage Location | Key |
|-------|-----------------|-----|
| `accessToken` | Zustand store (in-memory only, never persisted) | N/A |
| `refreshToken` | `localStorage` | `maintainflow_refresh_token` |
| `userId` | `localStorage` | `maintainflow_user_id` |
| `user` (AuthUser object) | `localStorage` | `maintainflow_user` |
| `activeSiteId`, `sites` | `localStorage` via `zustand/middleware/persist` | `maintainflow_site_storage` |

**Store files:** `src/stores/authStore.ts`, `src/stores/siteStore.ts`

### Auth Flow

1. **Login:** `useLogin` hook calls `authControllerLogin` (POST `/api/v1/auth/login`) directly via `authControllerLogin()` (not the React Query mutation). On success, `setAuth()` persists `refreshToken` + `userId` + `user` to `localStorage` and sets `accessToken` in-memory. Sites from the response are stored in `siteStore`.
2. **Rehydration:** `initAuth()` (called at app startup) reads `refreshToken` and `userId` from `localStorage`. If found, sets `isAuthenticated: true`. The `accessToken` is not persisted — on a page reload, the app will trigger a 401 on the first request and immediately attempt a refresh.
3. **Token refresh (automatic, in `customInstance`):** any 401 response (except on login/refresh paths) triggers `refreshAccessToken()`, which calls `POST /api/v1/auth/refresh` with `{ userId, refreshToken }`. A singleton promise prevents concurrent refresh storms. On success the call is retried. On failure `logout()` is called (clears all storage keys).
4. **Logout:** `logout()` in `authStore` removes all three `localStorage` keys and zeros out in-memory state.

### Hard-coded Role Assignments

In `useLogin.ts` line 79: the logged-in user's `role` is always set to `"admin"` and `accountType` to `"Full User"` regardless of what the backend returns.

```typescript
// src/features/auth/hooks/useLogin.ts:79
role: "admin",
accountType: "Full User",
```

---

## 4. API Calls Table

All calls go through `customInstance` which routes through the Next.js proxy (`/api/backend/*` → backend `/api/*`). Auth mode is **Bearer token** for all calls except F-001 (login), F-002 (signup), F-003 (refresh) — which are sent without a token or with the refresh token in the body respectively.

### Module: Auth

| ID | Method | Path | Generated Hook | Feature Hook / Usage | Request Body | Response | Error Handling |
|----|--------|------|---------------|----------------------|-------------|----------|----------------|
| F-001 | POST | `/api/v1/auth/login` | `authControllerLogin` | `useLogin` → `authControllerLogin()` direct call | `{ email, password }` (LoginDto) | `{ accessToken, refreshToken, user, sites }` wrapped in envelope | Error msg surfaced in UI via `setError` |
| F-002 | POST | `/api/v1/auth/signup` | `useAuthControllerSignup` | Not used in any feature hook | `SignupDto` | void (201) | — |
| F-003 | POST | `/api/v1/auth/refresh` | `authControllerRefresh` (used inside `refreshAccessToken()`) | `customInstance` direct call in `client.ts` | `{ userId, refreshToken }` | `{ accessToken, refreshToken }` | On failure: `logout()` |
| F-004 | POST | `/api/v1/auth/logout` | `useAuthControllerLogout` | Not used in feature hooks | none | void (204) | — |
| F-005 | POST | `/api/v1/auth/me` | `useAuthControllerMe` | Not used in feature hooks | none | void (200) | — |

### Module: Work Orders

| ID | Method | Path | Generated Hook | Feature Hook / Usage | Request Body / Params | Response | Error Handling |
|----|--------|------|---------------|----------------------|----------------------|----------|----------------|
| F-010 | GET | `/api/v1/work-orders` | `useWorkOrdersControllerFindAll` | `useWorkOrdersList` | Query params: `page, pageSize, search, status, priority, siteId, categoryId, assigneeId, overdue, pmId, cursor, take` | Paginated `{ data: WorkOrder[], meta }` | `isError` propagated |
| F-011 | POST | `/api/v1/work-orders` | `useWorkOrdersControllerCreate` | `useWorkOrderCreate` | CreateWorkOrderDto (title, description, categoryId, locationId, priority, workType, dueDate, startDate, estimatedHours, estimatedMinutes, recurrence, requiresApproval, assetIds[], assigneeUserIds[], assigneeTeamIds[], templateId, vendorIds[], partIds[], parentWoId) | `WorkOrdersControllerCreate201` (work order object) | toast.error on failure |
| F-012 | GET | `/api/v1/work-orders/${id}` | `useWorkOrdersControllerFindOne` | `useWorkOrderDetail`, `useWorkOrderComments` | path: id | `WorkOrdersControllerFindOne200` (full WO detail with comments embedded) | `isError` propagated |
| F-013 | PATCH | `/api/v1/work-orders/${id}` | `useWorkOrdersControllerUpdate` | Not used directly in feature hooks (update via status actions) | id + UpdateWorkOrderDto | `WorkOrdersControllerUpdate200` | — |
| F-014 | DELETE | `/api/v1/work-orders/${id}` | `useWorkOrdersControllerRemove` | Not used directly in feature hooks | id | void (204) | — |
| F-015 | POST | `/api/v1/work-orders/${id}/start` | `workOrdersControllerStart` | `useWorkOrderDetail` → `statusActionMap["in_progress"]` | path: id | `WorkOrdersControllerStart201` | toast.error with backend message |
| F-016 | POST | `/api/v1/work-orders/${id}/complete` | `workOrdersControllerComplete` | `useWorkOrderDetail` → `statusActionMap["complete"]` | path: id | `WorkOrdersControllerComplete201` | toast.error with backend message |
| F-017 | POST | `/api/v1/work-orders/${id}/cancel` | `workOrdersControllerCancel` | `useWorkOrderDetail` → `statusActionMap["cancelled"]` | path: id | `WorkOrdersControllerCancel201` | toast.error with backend message |
| F-018 | POST | `/api/v1/work-orders/${id}/hold` | `workOrdersControllerHold` | `useWorkOrderDetail` → `statusActionMap["on_hold"]` | path: id | `WorkOrdersControllerHold201` | toast.error with backend message |
| F-019 | POST | `/api/v1/work-orders/${id}/assign` | `useWorkOrdersControllerAssign` | Not used in feature hooks | id + `{ assigneeUserIds: string[], assigneeTeamIds?: string[] }` (AssignWorkOrderDto) | `WorkOrdersControllerAssign201` | — |
| F-020 | POST | `/api/v1/work-orders/${id}/timer/start` | `workOrdersControllerStartTimer` | `useWorkOrderDetail` → `startTimerMutation` | path: id | void (201) | toast.error |
| F-021 | POST | `/api/v1/work-orders/${id}/timer/stop` | `workOrdersControllerStopTimer` | `useWorkOrderDetail` → `stopTimerMutation` | id + StopTimerDto (empty `{}` in practice) | void (201) | toast.error |
| F-022 | POST | `/api/v1/work-orders/${id}/timer/manual` | `workOrdersControllerAddManualTimeLog` | `useWorkOrderDetail` → `addManualTimeMutation` (via raw `customInstance`) | `{ durationMinutes: number, notes?: string }` (AddManualTimeLogDto) | void (201) | toast.error |
| F-023 | POST | `/api/v1/work-orders/${id}/costs` | `workOrdersControllerAddCost` | `useWorkOrderDetail` → `addCostMutation` (via raw `customInstance`) | `{ costType, description, quantity, unitCost, partId?, locationId? }` (AddCostDto) | void (201) | toast.error |
| F-024 | GET | `/api/v1/work-orders/${id}/costs` | `useWorkOrdersControllerGetCosts` | `useWorkOrderCosts` | path: id | Array of CostEntry wrapped in envelope | `isError` propagated |
| F-025 | POST | `/api/v1/work-orders/${id}/costs/${costId}/reverse` | `workOrdersControllerReverseCost` | `useReverseCost` | id + costId + `{ reason: string, returnToStock?: boolean }` (ReverseCostDto) | void (201) | toast.error |
| F-026 | GET | `/api/v1/work-orders/${id}/history` | `useWorkOrdersControllerGetHistory` | `useWorkOrderHistory` | id, query params: (optional pagination from WorkOrdersControllerGetHistoryParams) | Array of WorkOrderHistoryItem | `isError` propagated |
| F-027 | POST | `/api/v1/work-orders/${id}/comments` | `workOrdersControllerAddComment` | `useAddComment` | id + `{ body: string }` (AddCommentDto) | `WorkOrdersControllerAddComment201` | optimistic rollback + toast.error |
| F-028 | POST | `/api/v1/work-orders/${id}/approve` | `useWorkOrdersControllerApprove` | Not used in feature hooks | id | void (201) | — |
| F-029 | POST | `/api/v1/work-orders/${id}/reject` | Not in a named hook | Not used in feature hooks | id + RejectWorkOrderDto | void (201) | — |
| F-030 | GET | `/api/v1/work-orders/${id}/sub-work-orders` | `useWorkOrdersControllerListSubWorkOrders` | Not used in feature hooks | path: id | `WorkOrdersControllerListSubWorkOrders200Item[]` | — |
| F-031 | POST | `/api/v1/work-orders/${id}/sub-work-orders` | `useWorkOrdersControllerCreateSubWorkOrder` | Not used in feature hooks | id + CreateWorkOrderDto | `WorkOrdersControllerCreateSubWorkOrder201` | — |
| F-032 | POST | `/api/v1/work-orders/${id}/assets` | `useWorkOrdersControllerLinkAsset` | Not used in feature hooks | id + `{ assetId: string }` (LinkAssetDto) | `WorkOrdersControllerLinkAsset201` | — |
| F-033 | DELETE | `/api/v1/work-orders/${id}/assets/${assetId}` | `useWorkOrdersControllerUnlinkAsset` | Not used in feature hooks | id + assetId | `WorkOrdersControllerUnlinkAsset204` | — |
| F-034 | POST | `/api/v1/work-orders/${id}/vendors` | `useWorkOrdersControllerLinkVendor` | Not used in feature hooks | id + `{ vendorId: string }` (LinkVendorDto) | `WorkOrdersControllerLinkVendor201` | — |
| F-035 | DELETE | `/api/v1/work-orders/${id}/vendors/${vendorId}` | `useWorkOrdersControllerUnlinkVendor` | Not used in feature hooks | id + vendorId | void (204) | — |
| F-036 | POST | `/api/v1/work-orders/${id}/parts` | `useWorkOrdersControllerLinkPart` | Not used in feature hooks | id + `{ partId: string }` (LinkPartDto) | `WorkOrdersControllerLinkPart201` | — |
| F-037 | DELETE | `/api/v1/work-orders/${id}/parts/${partId}` | `useWorkOrdersControllerUnlinkPart` | Not used in feature hooks | id + partId | void (204) | — |
| F-038 | POST | `/api/v1/work-orders/${id}/parts/consume` | `workOrdersControllerConsumePart` | `useConsumePart` | id + `{ partId, locationId, quantity, notes? }` (ConsumePartDto) | `{ cost?, transaction?, remainingQuantity? }` | toast.error with backend msg |

### Module: Assets

| ID | Method | Path | Generated Hook | Feature Hook / Usage | Request Body / Params | Response | Error Handling |
|----|--------|------|---------------|----------------------|----------------------|----------|----------------|
| F-040 | GET | `/api/v1/assets` | `useAssetsControllerFindAll` | `useAssets` | none | Paginated `{ data: Asset[], meta }` | `isError` propagated |
| F-041 | POST | `/api/v1/assets` | `useAssetsControllerCreate` | `useAssets` → `createAsset()` | CreateAssetDto (name, assetTag, category?, locationId?, parentAssetId?, criticality?, model?, serialNumber?, manufacturer?, purchaseDate?, purchaseCost?) | Created asset | toast.error |
| F-042 | GET | `/api/v1/assets/${id}` | `useAssetsControllerFindOne` | `useAssetHistory` (indirectly), `useAssetStatus` invalidation | path: id | `AssetsControllerFindOne200` | — |
| F-043 | PATCH | `/api/v1/assets/${id}` | `useAssetsControllerUpdate` | `useAssets` → `updateAsset()` | id + UpdateAssetDto | Updated asset | toast.error |
| F-044 | DELETE | `/api/v1/assets/${id}` | `useAssetsControllerRemove` | Not used in feature hooks | path: id | void (204) | — |
| F-045 | POST | `/api/v1/assets/${id}/status` | `useAssetsControllerChangeStatus` | `useAssetStatus` → `changeStatus()` | id + `{ status: "online"|"offline_planned"|"offline_unplanned"|"decommissioned", reason: string (required), linkedWorkOrderId?: string }` (UpdateAssetStatusDto) | `AssetsControllerChangeStatus201` (updated asset) | toast.error; `reason` is required |
| F-046 | GET | `/api/v1/assets/${id}/history` | `useAssetsControllerGetHistory` | `useAssetHistory` | path: id | Asset history array | `isError` propagated |

### Module: Inventory (Parts)

| ID | Method | Path | Generated Hook | Feature Hook / Usage | Request Body / Params | Response | Error Handling |
|----|--------|------|---------------|----------------------|----------------------|----------|----------------|
| F-050 | GET | `/api/v1/inventory/parts` | `useInventoryControllerFindAllParts` | `useParts` | Query params: InventoryControllerFindAllPartsParams (page?, pageSize?, search?, etc.) | `InventoryControllerFindAllParts200Item[]` | `isError` propagated |
| F-051 | POST | `/api/v1/inventory/parts` | `useInventoryControllerCreatePart` | `useParts` → `createPart()` | CreatePartDto | `InventoryControllerCreatePart201` | toast.error |
| F-052 | GET | `/api/v1/inventory/parts/${id}` | `useInventoryControllerGetPartDetails` | `useParts` (detail queries) | path: id | `InventoryControllerGetPartDetails200` | — |
| F-053 | PATCH | `/api/v1/inventory/parts/${id}` | `useInventoryControllerUpdatePart` | `useParts` → `updatePart()` | id + UpdatePartDto | Updated part | toast.error |
| F-054 | DELETE | `/api/v1/inventory/parts/${id}` | `useInventoryControllerDeletePart` | Not used in feature hooks | path: id | void (204) | — |
| F-055 | POST | `/api/v1/inventory/parts/${id}/adjust` | `useInventoryControllerAdjustInventory` | `useParts` → `adjustInventory()` | id + AdjustInventoryDto | Updated part | toast.error |

### Module: Locations

| ID | Method | Path | Generated Hook | Feature Hook / Usage | Request Body / Params | Response | Error Handling |
|----|--------|------|---------------|----------------------|----------------------|----------|----------------|
| F-060 | GET | `/api/v1/locations` | `useLocationsControllerFindAll` | `useLocations` | Query params: LocParamsControllerFindAllParams | `LocationsControllerFindAll200Item[]` | `isError` propagated |
| F-061 | POST | `/api/v1/locations` | `useLocationsControllerCreate` | `useLocations` → `createLocation()` | CreateLocationDto | `LocationsControllerCreate201` | toast.error |
| F-062 | GET | `/api/v1/locations/${id}` | `useLocationsControllerFindOne` | Not used directly | path: id | `LocationsControllerFindOne200` | — |
| F-063 | PATCH | `/api/v1/locations/${id}` | `useLocationsControllerUpdate` | `useLocations` → `updateLocation()` | id + UpdateLocationDto | `LocationsControllerUpdate200` | toast.error |
| F-064 | DELETE | `/api/v1/locations/${id}` | `useLocationsControllerRemove` | Not used in feature hooks | path: id | void (204) | — |

### Module: Categories

| ID | Method | Path | Generated Hook | Feature Hook / Usage | Request Body / Params | Response | Error Handling |
|----|--------|------|---------------|----------------------|----------------------|----------|----------------|
| F-070 | GET | `/api/v1/categories` | `useCategoriesControllerFindAll` | `useCategories` | none | Category array | `isError` propagated |
| F-071 | POST | `/api/v1/categories` | `useCategoriesControllerCreate` | `useCategories` → `createCategory()` | CreateCategoryDto | Created category | toast.error |
| F-072 | GET | `/api/v1/categories/${id}` | `useCategoriesControllerFindOne` | Not used directly | path: id | Category | — |
| F-073 | PATCH | `/api/v1/categories/${id}` | `useCategoriesControllerUpdate` | `useCategories` → `updateCategory()` | id + UpdateCategoryDto | Updated category | toast.error |
| F-074 | DELETE | `/api/v1/categories/${id}` | `useCategoriesControllerRemove` | Not used in feature hooks | path: id | void (204) | — |

### Module: Vendors

| ID | Method | Path | Generated Hook | Feature Hook / Usage | Request Body / Params | Response | Error Handling |
|----|--------|------|---------------|----------------------|----------------------|----------|----------------|
| F-080 | GET | `/api/v1/vendors` | `useVendorsControllerFindAll` | `useVendors` | none | Vendor array | `isError` propagated |
| F-081 | POST | `/api/v1/vendors` | `useVendorsControllerCreate` | `useVendors` → `createVendor()` | CreateVendorDto | Created vendor | toast.error |
| F-082 | GET | `/api/v1/vendors/${id}` | `useVendorsControllerFindOne` | Not used directly | path: id | Vendor | — |
| F-083 | PATCH | `/api/v1/vendors/${id}` | `useVendorsControllerUpdate` | `useVendors` → `updateVendor()` | id + UpdateVendorDto | Updated vendor | toast.error |
| F-084 | DELETE | `/api/v1/vendors/${id}` | `useVendorsControllerRemove` | Not used in feature hooks | path: id | void (204) | — |

### Module: Users

| ID | Method | Path | Generated Hook | Feature Hook / Usage | Request Body / Params | Response | Error Handling |
|----|--------|------|---------------|----------------------|----------------------|----------|----------------|
| F-090 | GET | `/api/v1/users` | `useUsersControllerFindAll` | `useUsers` | none | User array | `isError` propagated |
| F-091 | GET | `/api/v1/users/roles` | `useUsersControllerGetRoles` | `useUsers` | none | `UsersControllerGetRoles200Item[]` | — |
| F-092 | POST | `/api/v1/users/invite` | not a React Query hook — `getUsersControllerInviteUrl()` + raw `customInstance` | `useUsers` → `inviteUser()` | `{ email, firstName, lastName, roleId, siteIds: string[] }` (InviteUserPayload) | `{ user, inviteToken? }` | toast.error |
| F-093 | POST | `/api/v1/users/accept-invite` | `useUsersControllerAcceptInvite` | Not used in feature hooks | AcceptInviteDto | void (201) | — |
| F-094 | GET | `/api/v1/users/${id}` | `useUsersControllerFindOne` | Not used directly | path: id | `UsersControllerFindOne200` | — |
| F-095 | PATCH | `/api/v1/users/${id}` | `useUsersControllerUpdate` | Not used in feature hooks | id + UpdateUserDto | `UsersControllerUpdate200` | — |
| F-096 | POST | `/api/v1/users/${id}/suspend` | `useUsersControllerSuspend` | Not used in feature hooks | path: id | `UsersControllerSuspend200` | — |
| F-097 | POST | `/api/v1/users/${id}/site-access` | `useUsersControllerAddSiteAccess` | Not used in feature hooks | id + SiteAccessDto | void | — |
| F-098 | DELETE | `/api/v1/users/${id}/site-access/${siteId}` | `useUsersControllerRemoveSiteAccess` | Not used in feature hooks | id + siteId | void | — |
| F-099 | POST | `/api/v1/users/${id}/skills` | `useUsersControllerAddSkills` | Not used in feature hooks | id + skills payload | void | — |
| F-100 | GET | `/api/v1/users/${id}/skills` | `useUsersControllerGetSkills` | Not used in feature hooks | path: id | Skills array | — |

### Module: Sites

| ID | Method | Path | Generated Hook | Feature Hook / Usage | Request Body / Params | Response | Error Handling |
|----|--------|------|---------------|----------------------|----------------------|----------|----------------|
| F-110 | GET | `/api/v1/sites` | `useSitesControllerFindAll` | `useUsers` (for site selector) | none | `SitesControllerFindAll200Item[]` | — |
| F-111 | POST | `/api/v1/sites` | `useSitesControllerCreate` | Not used in feature hooks | SiteDto | void (201) | — |
| F-112 | GET | `/api/v1/sites/${id}` | `useSitesControllerFindOne` | Not used in feature hooks | path: id | `SitesControllerFindOne200` | — |
| F-113 | PATCH | `/api/v1/sites/${id}` | `useSitesControllerUpdate` | Not used in feature hooks | id + UpdateSiteDto | void | — |

### Module: Work Requests

| ID | Method | Path | Generated Hook | Feature Hook / Usage | Request Body / Params | Response | Error Handling |
|----|--------|------|---------------|----------------------|----------------------|----------|----------------|
| F-120 | GET | `/api/v1/work-requests` | `useWorkRequestsControllerFindAll` | `useRequests` | none | WorkRequest array | `isError` propagated |
| F-121 | POST | `/api/v1/work-requests` | `useWorkRequestsControllerCreate` | `useRequests` → `createRequest()` | `{ title, description?, locationId?, assetId?, priority? }` (CreateWorkRequestDto) | Created work request | toast.error |
| F-122 | GET | `/api/v1/work-requests/${id}` | `useWorkRequestsControllerFindOne` | Not used directly | path: id | WorkRequest | — |
| F-123 | PATCH | `/api/v1/work-requests/${id}` | `useWorkRequestsControllerUpdate` | Not used in feature hooks | id + UpdateWorkRequestDto | Updated work request | — |
| F-124 | POST | `/api/v1/work-requests/${id}/comments` | `useWorkRequestsControllerAddComment` | Not used in feature hooks | id + CreateWorkRequestCommentDto | void | — |
| F-125 | POST | `/api/v1/work-requests/${id}/approve` | `useWorkRequestsControllerApprove` | `useRequests` → `approveRequest()` | id + `{ reviewNotes?: string }` (ReviewWorkRequestDto) | Approved WR (may include `woNumber`) | toast.error |
| F-126 | POST | `/api/v1/work-requests/${id}/decline` | `useWorkRequestsControllerDecline` | `useRequests` → `declineRequest()` | id + `{ reviewNotes?: string }` (ReviewWorkRequestDto) | Declined WR | toast.error |

### Module: Preventive Maintenance (Plans)

| ID | Method | Path | Generated Hook | Feature Hook / Usage | Request Body / Params | Response | Error Handling |
|----|--------|------|---------------|----------------------|----------------------|----------|----------------|
| F-130 | GET | `/api/v1/preventive-maintenance/jobs/status` | `usePreventiveMaintenanceControllerGetJobStatus` | Not used in feature hooks | none | Job status | — |
| F-131 | GET | `/api/v1/preventive-maintenance` | `usePreventiveMaintenanceControllerFindAll` | `useMaintenancePlans` | none | `PreventiveMaintenanceControllerFindAll200Item[]` | `isError` propagated |
| F-132 | POST | `/api/v1/preventive-maintenance` | `usePreventiveMaintenanceControllerCreate` | `useMaintenancePlans` → `createPlan()` | CreatePmDto (title, description?, assetId?, assignedToUserId?, priority, schedule, dueInHours?, skipIfOpen?, frequency?, intervalDays?) | Created plan | toast.error |
| F-133 | POST | `/api/v1/preventive-maintenance/preview` | `usePreventiveMaintenanceControllerPreviewSchedule` | Not used in feature hooks | PreviewScheduleDto | PreviewScheduleResponseDto | — |
| F-134 | PATCH | `/api/v1/preventive-maintenance/${id}/toggle` | `usePreventiveMaintenanceControllerToggleActive` | `useMaintenancePlans` → `togglePlan()` | path: id | Updated plan | toast.error |
| F-135 | PATCH | `/api/v1/preventive-maintenance/${id}` | `usePreventiveMaintenanceControllerUpdate` | `useMaintenancePlans` → `updatePlan()` | id + UpdatePmDto | Updated plan | toast.error |
| F-136 | DELETE | `/api/v1/preventive-maintenance/${id}` | `usePreventiveMaintenanceControllerRemove` | `useMaintenancePlans` → `deletePlan()` | path: id | void (204) | toast.error |

### Module: Analytics

| ID | Method | Path | Generated Hook | Feature Hook / Usage | Request Body / Params | Response | Error Handling |
|----|--------|------|---------------|----------------------|----------------------|----------|----------------|
| F-140 | GET | `/api/v1/analytics/costs-by-type` | `useAnalyticsControllerGetCostsByType` | `useAnalytics` | none | `{ type, total }[]` | `isError` propagated |
| F-141 | GET | `/api/v1/analytics/costs-over-time` | `useAnalyticsControllerGetCostsOverTime` | `useAnalytics` | none | `{ month, total }[]` | `isError` propagated |
| F-142 | GET | `/api/v1/analytics/wo-status` | `useAnalyticsControllerGetWoStatus` | `useAnalytics` | none | `{ status, count }[]` | `isError` propagated |
| F-143 | GET | `/api/v1/analytics/asset-status` | `useAnalyticsControllerGetAssetStatus` | `useAnalytics` | none | `{ status, count }[]` | `isError` propagated |

### Module: Attachments

| ID | Method | Path | Generated Hook | Feature Hook / Usage | Request Body / Params | Response | Error Handling |
|----|--------|------|---------------|----------------------|----------------------|----------|----------------|
| F-150 | POST | `/api/v1/attachments/${ownerType}/${ownerId}` | `useAttachmentsControllerUpload` | Not used in feature hooks | FormData (multipart) | `AttachmentsControllerUpload201` | — |
| F-151 | GET | `/api/v1/attachments/${ownerType}/${ownerId}` | `useAttachmentsControllerGetAttachments` | Not used in feature hooks | ownerType, ownerId | `AttachmentsControllerGetAttachments200Item[]` | — |
| F-152 | DELETE | `/api/v1/attachments/${id}` | `useAttachmentsControllerDelete` | Not used in feature hooks | path: id | void (204) | — |

---

## 5. Unresolved Calls

The following calls use dynamic path segments that cannot be fully resolved statically:

| ID | Pattern | File | Notes |
|----|---------|------|-------|
| F-022 (dup) | `` `/api/v1/work-orders/${id}/timer/manual` `` | `src/features/work-orders/hooks/useWorkOrderDetail.ts:127` | Uses raw `customInstance` instead of generated hook; `id` is the workOrderId string from hook parameter |
| F-023 (dup) | `` `/api/v1/work-orders/${id}/costs` `` | `src/features/work-orders/hooks/useWorkOrderDetail.ts:160` | Same pattern — raw `customInstance` call; `id` is the workOrderId |
| F-092 (dup) | `getUsersControllerInviteUrl()` resolves to `/api/v1/users/invite` | `src/features/users/hooks/useUsers.ts:52` | Uses raw `customInstance` with URL from the generated URL helper; fully resolvable |
| F-150 | `` `/api/v1/attachments/${ownerType}/${ownerId}` `` | `src/lib/api/generated/attachments/attachments.ts:72` | `ownerType` is a string enum (e.g., `"work-order"`, `"asset"`) — actual enum values not confirmed in frontend code |

---

## 6. Hard-coded Values

### Work Order Status Enum (string literals)
**File:** `src/features/work-orders/types.ts`
```
"open" | "in_progress" | "on_hold" | "complete" | "cancelled"
```

### Priority Enum (Work Orders, Maintenance Plans, Requests)
**File:** `src/features/work-orders/types.ts`, `src/features/maintenance-plans/types.ts`
```
"none" | "low" | "medium" | "high"
```

### Work Type Enum
**File:** `src/features/work-orders/types.ts`
```
"corrective" | "preventive" | "inspection" | "emergency" | "other"
```

### Approval Status Enum
**File:** `src/features/work-orders/types.ts`
```
"not_applicable" | "pending" | "approved" | "rejected"
```

### Asset Status Enum
**File:** `src/features/assets/hooks/useAssetStatus.ts`
```
"online" | "offline_planned" | "offline_unplanned" | "decommissioned"
```

### Asset Criticality Enum
**File:** `src/features/assets/types.ts`
```
"low" | "medium" | "high" | "critical"
```

### Analytics WO Status Strings (used in filter comparisons)
**File:** `src/features/analytics/hooks/useAnalytics.ts`
```
"open" | "in_progress" | "on_hold" | "complete" | "cancelled"
```

### Analytics Asset Status Strings
**File:** `src/features/analytics/hooks/useAnalytics.ts`
```
"online" | "offline" | "do_not_track"
```
Note: different from the asset CRUD status enum (`online/offline_planned/offline_unplanned/decommissioned`); this is the analytics-reported status.

### WO Status Transition Map (client-side guard)
**File:** `src/features/work-orders/types.ts`
```typescript
open: ["in_progress", "cancelled"],
in_progress: ["on_hold", "complete", "cancelled"],
on_hold: ["in_progress", "cancelled"],
```

### Cost Type Enum (from AddCostDto)
Used in `useWorkOrderDetail.ts` `addCostMutation`. The field is `costType` — the generated DTO type is opaque (`{ [key: string]: unknown }`). From feature types and component code, expected values are `"labor" | "parts" | "other"`.

### Default Priority Assignment
**File:** `src/features/maintenance-plans/hooks/useMaintenancePlans.ts:59`
```typescript
priority: (input.priority || "medium")
```
PM plans default to `"medium"` priority if none provided.

### Role Hard-coded on Login
**File:** `src/features/auth/hooks/useLogin.ts:79`
```typescript
role: "admin",
accountType: "Full User",
```
Every logged-in user is assigned `role: "admin"` and `accountType: "Full User"` client-side, regardless of the backend response.

### Hardcoded Backend URL Fallback
**Files:** `src/lib/api/client.ts:93`, `next.config.ts:9`
```
https://eliteserver.tail46b86c.ts.net:8443
```

### Default Timezone
**File:** `src/stores/siteStore.ts:57`
```
"America/Detroit"
```

### Pagination Defaults
**File:** `src/features/work-orders/hooks/useWorkOrdersList.ts`
```
page: 1, pageSize: 25
```

### LocalStorage Keys
**File:** `src/stores/authStore.ts`
```
"maintainflow_refresh_token"
"maintainflow_user_id"
"maintainflow_user"
```

**File:** `src/stores/siteStore.ts` (zustand persist name)
```
"maintainflow_site_storage"
```

---

## 7. Summary

| Category | Count |
|----------|-------|
| **Total distinct API endpoint definitions (generated)** | **87** |
| **Endpoints actively used by feature hooks/pages** | ~40 |
| **Endpoints in generated code but not wired to feature hooks** | ~47 |
| **Raw `customInstance` calls (bypassing generated hooks)** | 4 |
| **Unresolved / dynamic-path calls** | 2 |
| **Auth-exempt endpoints (no Bearer token)** | 2 (login, signup; refresh sends token in body) |

### Breakdown by Module

| Module | GET | POST | PATCH | DELETE | Total |
|--------|-----|------|-------|--------|-------|
| Auth | 1 (me) | 4 (signup, login, refresh, logout) | 0 | 0 | 5 |
| Work Orders | 4 | 14 | 1 | 3 | 22 |
| Assets | 2 | 2 | 1 | 1 | 6 |
| Inventory (Parts) | 2 | 2 | 1 | 1 | 6 |
| Locations | 2 | 1 | 1 | 1 | 5 |
| Categories | 2 | 1 | 1 | 1 | 5 |
| Vendors | 2 | 1 | 1 | 1 | 5 |
| Users | 4 | 4 | 1 | 1 | 10 |
| Sites | 2 | 1 | 1 | 0 | 4 |
| Work Requests | 2 | 4 | 1 | 0 | 7 |
| Preventive Maintenance | 3 | 2 | 2 | 1 | 8 |
| Analytics | 4 | 0 | 0 | 0 | 4 |
| Attachments | 1 | 1 | 0 | 1 | 3 |
| **Totals** | **31** | **37** | **11** | **11** | **90** |

> Note: A few endpoints appear in the generated code that are not wired to any existing feature hook. They are present in the generated client because the OpenAPI spec includes them. They are available for future use.

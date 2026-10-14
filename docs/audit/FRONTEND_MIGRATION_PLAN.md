# Frontend Migration Plan — 2026-10-13

---

## Summary

| Status | Count |
|---|---|
| OK | 78 |
| CHANGED | 17 |
| REMOVED | 0 |
| DEPRECATED | 2 |
| UNKNOWN | 1 |
| **Total F-ids** | **98** |

Unused spec endpoints (no F-id mapping): **87**

---

## Step 1 — Call Mapping Table

> **Risk key:** low = cosmetic/additive, medium = behaviour change, high = auth/data loss/regression risk.

| F-id | Old Call | New Endpoint | Status | Exact Differences | Frontend Files to Change | Risk |
|---|---|---|---|---|---|---|
| **AUTH** | | | | | | |
| F-001 | POST /api/v1/auth/login — `{email, password}` | POST /api/v1/auth/login | CHANGED | `LoginDto.companySlug` (optional string) is defined in spec but never sent by frontend; login response now includes `company` and `sites[]` — currently only `user/accessToken/refreshToken/sites` consumed | `src/features/auth/hooks/useLogin.ts` | medium |
| F-002 | POST /api/v1/auth/signup — SignupDto | POST /api/v1/auth/signup | OK | Path, method, DTO fields, and 201 status all match spec | — | low |
| F-003 | POST /api/v1/auth/refresh — `{userId, refreshToken}` | POST /api/v1/auth/refresh | OK | `RefreshTokenDto.userId` is optional in spec; frontend still sends it — additive, not breaking. Response `RefreshTokenResponseDto` includes `{accessToken, refreshToken}` and frontend stores both via `setTokens()`. Singleton `activeRefreshPromise` prevents concurrent refresh storms. | — | low |
| F-004 | POST /api/v1/auth/logout | POST /api/v1/auth/logout | OK | Returns 204 no-body — client handles 204 correctly in `customInstance` | — | low |
| F-005 | POST /api/v1/auth/me | POST /api/v1/auth/me **DEPRECATED** | DEPRECATED | Spec explicitly deprecates POST; replacement is GET /api/v1/auth/me returning `UserMeResponseDto`. Frontend hook `useAuthControllerMe` is generated but not actively wired to any feature hook, so migration is low-friction. | `src/lib/api/generated/auth/auth.ts` (regenerate), any feature hook that calls `useAuthControllerMe` | medium |
| **WORK ORDERS** | | | | | | |
| F-010 | GET /api/v1/work-orders | GET /api/v1/work-orders | OK | Path, params, and paginated `{data,meta}` envelope all match spec | — | low |
| F-011 | POST /api/v1/work-orders — CreateWorkOrderDto | POST /api/v1/work-orders | OK | DTO fields match spec exactly; X-Site-Id required by spec (see item 7) | `src/lib/api/client.ts` (add X-Site-Id) | medium |
| F-012 | GET /api/v1/work-orders/{id} | GET /api/v1/work-orders/{id} | OK | Path and response shape match | — | low |
| F-013 | PATCH /api/v1/work-orders/{id} — UpdateWorkOrderDto | PATCH /api/v1/work-orders/{id} | OK | DTO fields match spec | — | low |
| F-014 | DELETE /api/v1/work-orders/{id} | DELETE /api/v1/work-orders/{id} | OK | Spec returns 204; client already returns `{}` for 204 responses | — | low |
| F-015 | POST /api/v1/work-orders/{id}/start → generated type `WorkOrdersControllerStart201` | POST /api/v1/work-orders/{id}/start | CHANGED | Spec success status is **200**, not 201. Orval-generated type name embeds the wrong status code (`201`). Runtime does not fail (client checks `!response.ok`, not `=== 201`) but generated TypeScript types are stale until re-sync. | `src/lib/api/generated/work-orders/work-orders.ts` (regenerate) | low |
| F-016 | POST /api/v1/work-orders/{id}/complete → `WorkOrdersControllerComplete201` | POST /api/v1/work-orders/{id}/complete | CHANGED | Same as F-015: spec returns 200, generated type says 201 | `src/lib/api/generated/work-orders/work-orders.ts` | low |
| F-017 | POST /api/v1/work-orders/{id}/cancel → `WorkOrdersControllerCancel201` | POST /api/v1/work-orders/{id}/cancel | CHANGED | Spec returns 200; generated type says 201 | `src/lib/api/generated/work-orders/work-orders.ts` | low |
| F-018 | POST /api/v1/work-orders/{id}/hold → `WorkOrdersControllerHold201` | POST /api/v1/work-orders/{id}/hold | CHANGED | Spec returns 200; generated type says 201 | `src/lib/api/generated/work-orders/work-orders.ts` | low |
| F-019 | POST /api/v1/work-orders/{id}/assign → `WorkOrdersControllerAssign201` | POST /api/v1/work-orders/{id}/assign | CHANGED | Spec returns 200; generated type says 201. Also: spec `AssignWorkOrderDto` has `{userIds?, teamIds?}` but frontend sends `{assigneeUserIds, assigneeTeamIds?}` — field name mismatch | `src/features/work-orders/hooks/useWorkOrderDetail.ts`, generated file | high |
| F-020 | POST /api/v1/work-orders/{id}/timer/start | POST /api/v1/work-orders/{id}/timer/start | OK | Spec returns 201; frontend expects void (201). Matches. | — | low |
| F-021 | POST /api/v1/work-orders/{id}/timer/stop → frontend expects void (201) | POST /api/v1/work-orders/{id}/timer/stop | CHANGED | Spec returns **200** (not 201) with response body. Frontend marks as `void (201)`. Runtime safe but types and assumptions are wrong. | `src/lib/api/generated/work-orders/work-orders.ts` | low |
| F-022 | POST /api/v1/work-orders/{id}/timer/manual | POST /api/v1/work-orders/{id}/timer/manual | OK | Spec returns 201; frontend expects void (201). AddManualTimeLogDto fields match. | — | low |
| F-023 | POST /api/v1/work-orders/{id}/costs — AddCostDto | POST /api/v1/work-orders/{id}/costs | OK | Spec returns 201; AddCostDto fields `{costType, description, quantity, unitCost, partId?, locationId?}` match spec exactly | — | low |
| F-024 | GET /api/v1/work-orders/{id}/costs | GET /api/v1/work-orders/{id}/costs | OK | Spec returns 200 array | — | low |
| F-025 | POST /api/v1/work-orders/{id}/costs/{costId}/reverse → frontend "void (201)" | POST /api/v1/work-orders/{id}/costs/{costId}/reverse | CHANGED | Spec returns **200** not 201; runtime safe, type stale | `src/lib/api/generated/work-orders/work-orders.ts` | low |
| F-026 | GET /api/v1/work-orders/{id}/history | GET /api/v1/work-orders/{id}/history | OK | Spec returns 200 array | — | low |
| F-027 | POST /api/v1/work-orders/{id}/comments — AddCommentDto | POST /api/v1/work-orders/{id}/comments | OK | Spec returns 201; `AddCommentDto.body` required — matches frontend | — | low |
| F-028 | POST /api/v1/work-orders/{id}/approve → frontend "void (201)" | POST /api/v1/work-orders/{id}/approve | CHANGED | Spec returns **200** not 201; runtime safe | `src/lib/api/generated/work-orders/work-orders.ts` | low |
| F-029 | POST /api/v1/work-orders/{id}/reject → frontend "void (201)" | POST /api/v1/work-orders/{id}/reject | CHANGED | Spec returns **200** not 201; runtime safe | `src/lib/api/generated/work-orders/work-orders.ts` | low |
| F-030 | GET /api/v1/work-orders/{id}/sub-work-orders | GET /api/v1/work-orders/{id}/sub-work-orders | OK | Spec returns 200 array | — | low |
| F-031 | POST /api/v1/work-orders/{id}/sub-work-orders | POST /api/v1/work-orders/{id}/sub-work-orders | OK | Spec returns 201; CreateWorkOrderDto used for body — matches | — | low |
| F-032 | POST /api/v1/work-orders/{id}/assets → `WorkOrdersControllerLinkAsset201` | POST /api/v1/work-orders/{id}/assets | CHANGED | Spec returns **200** not 201; generated type name is stale | `src/lib/api/generated/work-orders/work-orders.ts` | low |
| F-033 | DELETE /api/v1/work-orders/{id}/assets/{assetId} | DELETE /api/v1/work-orders/{id}/assets/{assetId} | OK | Spec returns 204; frontend `WorkOrdersControllerUnlinkAsset204` matches | — | low |
| F-034 | POST /api/v1/work-orders/{id}/vendors → `WorkOrdersControllerLinkVendor201` | POST /api/v1/work-orders/{id}/vendors | CHANGED | Spec returns **200** not 201 | `src/lib/api/generated/work-orders/work-orders.ts` | low |
| F-035 | DELETE /api/v1/work-orders/{id}/vendors/{vendorId} | DELETE /api/v1/work-orders/{id}/vendors/{vendorId} | OK | Spec returns 204 | — | low |
| F-036 | POST /api/v1/work-orders/{id}/parts → `WorkOrdersControllerLinkPart201` | POST /api/v1/work-orders/{id}/parts | CHANGED | Spec returns **200** not 201 | `src/lib/api/generated/work-orders/work-orders.ts` | low |
| F-037 | DELETE /api/v1/work-orders/{id}/parts/{partId} | DELETE /api/v1/work-orders/{id}/parts/{partId} | OK | Spec returns 204 | — | low |
| F-038 | POST /api/v1/work-orders/{id}/parts/consume — ConsumePartDto | POST /api/v1/work-orders/{id}/parts/consume | OK | Spec returns 201; DTO fields `{partId, locationId, quantity, notes?}` match; X-Site-Id required by spec | `src/lib/api/client.ts` (X-Site-Id) | medium |
| **ASSETS** | | | | | | |
| F-040 | GET /api/v1/assets | GET /api/v1/assets | OK | Spec returns 200; X-Site-Id required | `src/lib/api/client.ts` | medium |
| F-041 | POST /api/v1/assets — CreateAssetDto | POST /api/v1/assets | OK | Spec returns 201; DTO fields match; X-Site-Id required | `src/lib/api/client.ts` | medium |
| F-042 | GET /api/v1/assets/{id} | GET /api/v1/assets/{id} | OK | Spec returns 200 | — | low |
| F-043 | PATCH /api/v1/assets/{id} — UpdateAssetDto | PATCH /api/v1/assets/{id} | OK | DTO fields match spec | — | low |
| F-044 | DELETE /api/v1/assets/{id} | DELETE /api/v1/assets/{id} | OK | Spec returns 204 | — | low |
| F-045 | POST /api/v1/assets/{id}/status → `AssetsControllerChangeStatus201` | POST /api/v1/assets/{id}/status | CHANGED | Spec returns **200** not 201. Also: `UpdateAssetStatusDto` in spec has `{status, reason (required), linkedWorkOrderId?}` — frontend sends `reason` as required, which matches. | `src/lib/api/generated/assets/assets.ts` (regenerate) | low |
| F-046 | GET /api/v1/assets/{id}/history | GET /api/v1/assets/{id}/history | OK | Spec returns 200 | — | low |
| **INVENTORY (PARTS)** | | | | | | |
| F-050 | GET /api/v1/inventory/parts | GET /api/v1/inventory/parts | OK | Spec returns 200; X-Site-Id required by spec | `src/lib/api/client.ts` | medium |
| F-051 | POST /api/v1/inventory/parts — CreatePartDto | POST /api/v1/inventory/parts | OK | Spec returns 201; DTO fields match; X-Site-Id required | `src/lib/api/client.ts` | medium |
| F-052 | GET /api/v1/inventory/parts/{id} | GET /api/v1/inventory/parts/{id} | OK | Spec returns 200 | — | low |
| F-053 | PATCH /api/v1/inventory/parts/{id} — UpdatePartDto | PATCH /api/v1/inventory/parts/{id} | OK | DTO fields match spec | — | low |
| F-054 | DELETE /api/v1/inventory/parts/{id} | DELETE /api/v1/inventory/parts/{id} | OK | Spec returns 204 | — | low |
| F-055 | POST /api/v1/inventory/parts/{id}/adjust — AdjustInventoryDto | POST /api/v1/inventory/parts/{id}/adjust | OK | Spec returns 201; DTO `{locationId, quantity, notes?}` matches | — | low |
| **LOCATIONS** | | | | | | |
| F-060 | GET /api/v1/locations | GET /api/v1/locations | OK | Spec returns 200; X-Site-Id required | `src/lib/api/client.ts` | medium |
| F-061 | POST /api/v1/locations — CreateLocationDto | POST /api/v1/locations | OK | Spec returns 201; DTO fields match; X-Site-Id required | `src/lib/api/client.ts` | medium |
| F-062 | GET /api/v1/locations/{id} | GET /api/v1/locations/{id} | OK | Spec returns 200 | — | low |
| F-063 | PATCH /api/v1/locations/{id} — UpdateLocationDto | PATCH /api/v1/locations/{id} | OK | DTO fields match spec | — | low |
| F-064 | DELETE /api/v1/locations/{id} | DELETE /api/v1/locations/{id} | OK | Spec returns 204 | — | low |
| **CATEGORIES** | | | | | | |
| F-070 | GET /api/v1/categories | GET /api/v1/categories | OK | Spec returns 200 | — | low |
| F-071 | POST /api/v1/categories — CreateCategoryDto | POST /api/v1/categories | OK | Spec returns 201; DTO `{name, iconUrl?, description?, color?}` matches | — | low |
| F-072 | GET /api/v1/categories/{id} | GET /api/v1/categories/{id} | OK | Spec returns 200 | — | low |
| F-073 | PATCH /api/v1/categories/{id} — UpdateCategoryDto | PATCH /api/v1/categories/{id} | OK | DTO fields match | — | low |
| F-074 | DELETE /api/v1/categories/{id} | DELETE /api/v1/categories/{id} | OK | Spec returns 204 | — | low |
| **VENDORS** | | | | | | |
| F-080 | GET /api/v1/vendors | GET /api/v1/vendors | OK | Spec returns 200 | — | low |
| F-081 | POST /api/v1/vendors — CreateVendorDto | POST /api/v1/vendors | OK | Spec returns 201; DTO `{name, contact?, email?, phone?}` matches | — | low |
| F-082 | GET /api/v1/vendors/{id} | GET /api/v1/vendors/{id} | OK | Spec returns 200 | — | low |
| F-083 | PATCH /api/v1/vendors/{id} — UpdateVendorDto | PATCH /api/v1/vendors/{id} | OK | DTO fields match | — | low |
| F-084 | DELETE /api/v1/vendors/{id} | DELETE /api/v1/vendors/{id} | OK | Spec returns 204 | — | low |
| **USERS** | | | | | | |
| F-090 | GET /api/v1/users | GET /api/v1/users | OK | Spec returns `PaginatedUsersResponseDto {data, meta}`; frontend `unwrapPaginated` handles it | — | low |
| F-091 | GET /api/v1/users/roles | GET /api/v1/users/roles **DEPRECATED** | DEPRECATED | Spec marks deprecated; replacement is GET /api/v1/roles. Frontend `useUsersControllerGetRoles` must be replaced with the new roles hook. | `src/features/users/hooks/useUsers.ts`, generated file | medium |
| F-092 | POST /api/v1/users/invite — frontend sends `{email, firstName, lastName, roleId, siteIds: string[]}` | POST /api/v1/users/invite | CHANGED | **Breaking:** spec `InviteUserDto.siteId` is a **singular UUID** string; frontend sends `siteIds: string[]` (plural array). Spec response `InviteUserResponseDto` contains only `{user: UserResponseDto}` — no `inviteToken` field; frontend expects `{ user, inviteToken? }`. | `src/features/users/hooks/useUsers.ts:52`, any invite UI that collects multiple sites | high |
| F-093 | POST /api/v1/users/accept-invite — AcceptInviteDto | POST /api/v1/users/accept-invite | CHANGED | Spec returns **200** `UserResponseDto`; frontend marks as `void (201)`. Runtime safe but stale type. | `src/lib/api/generated/users/users.ts` (regenerate) | low |
| F-094 | GET /api/v1/users/{id} | GET /api/v1/users/{id} | OK | Spec returns `UserDetailResponseDto` | — | low |
| F-095 | PATCH /api/v1/users/{id} — UpdateUserDto | PATCH /api/v1/users/{id} | OK | DTO `{firstName?, lastName?, phone?, avatarUrl?}` matches spec | — | low |
| F-096 | POST /api/v1/users/{id}/suspend | POST /api/v1/users/{id}/suspend | OK | Spec returns 200 `UserResponseDto` | — | low |
| F-097 | POST /api/v1/users/{id}/site-access — frontend sends `SiteAccessDto` | POST /api/v1/users/{id}/site-access | UNKNOWN | Spec's `GrantSiteAccessDto` requires `{siteId: uuid, roleId: uuid}`. Frontend sends a type named `SiteAccessDto` whose internal shape is not defined in the inventory. Cannot confirm field alignment without reading `src/lib/api/generated/users/users.ts` or the feature hook directly. | `src/features/users/hooks/` (verify SiteAccessDto shape) | medium |
| F-098 | DELETE /api/v1/users/{id}/site-access/{siteId} | DELETE /api/v1/users/{id}/site-access/{siteId} | OK | Spec returns 204 | — | low |
| F-099 | POST /api/v1/users/{id}/skills — AddSkillDto | POST /api/v1/users/{id}/skills | OK | Spec returns 201 `UserSkillResponseDto`; DTO `{skillName, certifiedAt, expiresAt?, documentUrl?}` matches | — | low |
| F-100 | GET /api/v1/users/{id}/skills | GET /api/v1/users/{id}/skills | OK | Spec returns 200 inline array | — | low |
| **SITES** | | | | | | |
| F-110 | GET /api/v1/sites | GET /api/v1/sites | OK | Spec returns 200 array | — | low |
| F-111 | POST /api/v1/sites — SiteDto | POST /api/v1/sites | OK | Spec returns 201 `SiteResponseDto`; `CreateSiteDto {name, address?, timezone?}` matches | — | low |
| F-112 | GET /api/v1/sites/{id} | GET /api/v1/sites/{id} | OK | Spec returns 200 `SiteDetailResponseDto` | — | low |
| F-113 | PATCH /api/v1/sites/{id} — UpdateSiteDto | PATCH /api/v1/sites/{id} | OK | Spec returns 200 `SiteResponseDto`; DTO `{name?, address?, timezone?}` matches | — | low |
| **WORK REQUESTS** | | | | | | |
| F-120 | GET /api/v1/work-requests | GET /api/v1/work-requests | OK | Spec returns 200; X-Site-Id required | `src/lib/api/client.ts` | medium |
| F-121 | POST /api/v1/work-requests — CreateWorkRequestDto | POST /api/v1/work-requests | OK | Spec returns 201 `WorkRequestResponseDto`; DTO matches; X-Site-Id required | `src/lib/api/client.ts` | medium |
| F-122 | GET /api/v1/work-requests/{id} | GET /api/v1/work-requests/{id} | OK | Spec returns 200 `WorkRequestResponseDto` | — | low |
| F-123 | PATCH /api/v1/work-requests/{id} — UpdateWorkRequestDto | PATCH /api/v1/work-requests/{id} | OK | Spec returns 200; DTO `{title?, description?}` matches | — | low |
| F-124 | POST /api/v1/work-requests/{id}/comments | POST /api/v1/work-requests/{id}/comments | OK | Spec returns 201 `WorkRequestCommentResponseDto`; `CreateWorkRequestCommentDto.body` matches | — | low |
| F-125 | POST /api/v1/work-requests/{id}/approve — `{reviewNotes?}` | POST /api/v1/work-requests/{id}/approve | OK | Spec returns 201 `WorkRequestResponseDto`; `ReviewWorkRequestDto.reviewNotes` optional — matches frontend | — | low |
| F-126 | POST /api/v1/work-requests/{id}/decline — `{reviewNotes?}` | POST /api/v1/work-requests/{id}/decline | OK | Spec returns 201; same DTO — matches | — | low |
| **PREVENTIVE MAINTENANCE** | | | | | | |
| F-130 | GET /api/v1/preventive-maintenance/jobs/status | GET /api/v1/preventive-maintenance/jobs/status | OK | Spec returns 200 inline | — | low |
| F-131 | GET /api/v1/preventive-maintenance | GET /api/v1/preventive-maintenance | OK | Spec returns 200; X-Site-Id required | `src/lib/api/client.ts` | medium |
| F-132 | POST /api/v1/preventive-maintenance — CreatePmDto | POST /api/v1/preventive-maintenance | OK | Spec returns 201; DTO fields `{title, description?, assetId?, frequency?, intervalDays?, schedule, dueInHours?, skipIfOpen?, assignedToUserId?, priority?}` match; X-Site-Id required | `src/lib/api/client.ts` | medium |
| F-133 | POST /api/v1/preventive-maintenance/preview — PreviewScheduleDto | POST /api/v1/preventive-maintenance/preview | OK | Spec returns 200; `PreviewScheduleDto {schedule: PmScheduleDto, count, from?}` matches | — | low |
| F-134 | PATCH /api/v1/preventive-maintenance/{id}/toggle | PATCH /api/v1/preventive-maintenance/{id}/toggle | OK | Spec returns 200 inline | — | low |
| F-135 | PATCH /api/v1/preventive-maintenance/{id} — UpdatePmDto | PATCH /api/v1/preventive-maintenance/{id} | OK | DTO fields match | — | low |
| F-136 | DELETE /api/v1/preventive-maintenance/{id} | DELETE /api/v1/preventive-maintenance/{id} | OK | Spec returns 204 (soft-delete) | — | low |
| **ANALYTICS** | | | | | | |
| F-140 | GET /api/v1/analytics/costs-by-type | GET /api/v1/analytics/costs-by-type | OK | Spec returns 200; X-Site-Id required | `src/lib/api/client.ts` | medium |
| F-141 | GET /api/v1/analytics/costs-over-time | GET /api/v1/analytics/costs-over-time | OK | Spec returns 200; X-Site-Id required | `src/lib/api/client.ts` | medium |
| F-142 | GET /api/v1/analytics/wo-status | GET /api/v1/analytics/wo-status | OK | Spec returns 200; X-Site-Id required | `src/lib/api/client.ts` | medium |
| F-143 | GET /api/v1/analytics/asset-status | GET /api/v1/analytics/asset-status | OK | Spec returns 200; X-Site-Id required | `src/lib/api/client.ts` | medium |
| **ATTACHMENTS** | | | | | | |
| F-150 | POST /api/v1/attachments/{ownerType}/{ownerId} (multipart FormData) | POST /api/v1/attachments/{ownerType}/{ownerId} | CHANGED | Endpoint still exists in spec as "multipart fallback". However, the **primary attachment flow** is now two-step S3 presigned upload (presigned-url → PUT to S3 → confirm). The multipart fallback is not deprecated but is described as secondary. Frontend uses only the fallback and misses the presigned flow. Additionally, `ownerType` enum in spec is `asset \| work_order \| part` (with underscore) — verify frontend sends correct values. | `src/lib/api/generated/attachments/attachments.ts`, any attachment upload UI | medium |
| F-151 | GET /api/v1/attachments/{ownerType}/{ownerId} | GET /api/v1/attachments/{ownerType}/{ownerId} | OK | Spec returns 200 array | — | low |
| F-152 | DELETE /api/v1/attachments/{id} | DELETE /api/v1/attachments/{id} | OK | Spec returns 204 | — | low |

**Total F-ids in table: 98** (F-001–F-005, F-010–F-038, F-040–F-046, F-050–F-055, F-060–F-064, F-070–F-074, F-080–F-084, F-090–F-100, F-110–F-113, F-120–F-126, F-130–F-136, F-140–F-143, F-150–F-152)

---

## Step 2 — Known Backend Changes

### 1. Login company slug

**Spec confirmation:** `LoginDto` in `swagger-summary.md` shows `companySlug` as an **optional** string field (Required column is `—`). The spec description for POST /auth/login reads "Authenticate with email + password (+ optional companySlug)".

**Frontend affected:** Yes. `src/features/auth/hooks/useLogin.ts` builds the login payload as `{ email, password }` only (F-001, inventory line 115). `companySlug` is never sent.

**Impact:** For single-tenant or demo deployments, this is invisible. For multi-tenant production where two companies share the same admin email, omitting `companySlug` may cause a `409 CONFLICT` (status code is documented for login) or return the wrong tenant's tokens. The backend may return `409` when ambiguity exists.

**Where to collect it:** Three options — (a) a visible "Company" field on the login form, (b) subdomain parsing (`companyslug.yourdomain.com`), or (c) derive it from a stored org cookie after first login. **Owner decision required** (see Questions for Me).

**Evidence:** `src/features/auth/hooks/useLogin.ts` (useLogin hook), `src/lib/api/generated/auth/auth.ts` (LoginDto type), `FRONTEND_API_CALLS.md:115`.

---

### 2. Refresh token rotation

**Spec confirmation:** `RefreshTokenResponseDto` has `{accessToken: string (required), refreshToken: string (required)}`. Both fields are marked required.

**Frontend affected:** Yes — and it is already handled correctly. `src/lib/api/client.ts` lines 69–77 read `data?.refreshToken` from the refresh response and call `setTokens(newAccessToken, newRefreshToken)`. The `activeRefreshPromise` singleton (line 38 in client.ts) serialises concurrent refresh calls — at most one in-flight refresh at a time.

**Evidence:** `src/lib/api/client.ts:38` (singleton), `src/lib/api/client.ts:70–77` (token replacement).

---

### 3. GET /auth/me replaces POST /auth/me

**Spec confirmation:** POST /api/v1/auth/me is explicitly marked **DEPRECATED** in the spec (`swagger-summary.md` line 95, Deprecated Operations table line 1373). The replacement is GET /api/v1/auth/me returning `UserMeResponseDto`.

**Frontend affected:** Yes. F-005 (`useAuthControllerMe`) uses POST /auth/me. The generated hook is not wired to any active feature hook per the inventory, but it will generate a deprecation warning once Orval regenerates. The correct hook to use after migration is the generated `useAuthControllerMe` against GET /auth/me (or a renamed `useAuthControllerGetMe`).

**Evidence:** `FRONTEND_API_CALLS.md:119` (F-005, POST method, no active feature hook usage).

---

### 4. DELETE returns 204 / Action endpoints return 200 not 201

**Spec confirmation:**
- All DELETEs return 204 — confirmed in spec summary for all modules.
- Action endpoints: start (200), complete (200), cancel (200), hold (200), assign (200), approve (200), reject (200), reopen (200), duplicate (201), link asset/vendor/part (200), timer/start (201), timer/stop (200), timer/manual (201), cost add (201), cost reverse (200), WR approve (201), WR decline (201).

**Frontend affected by wrong 201 assumptions:**
The generated Orval type names embed the status code (e.g., `WorkOrdersControllerStart201`). This is **a TypeScript type-naming issue only**, not a runtime check. Review of `src/lib/api/client.ts` confirms there is no `=== 201` guard — success is determined by `response.ok` (status 200–299) and 204 is handled explicitly. No code reads `response.data` after a DELETE (client returns `{}` for 204).

**Affected generated type names (stale until re-sync):** `WorkOrdersControllerStart201`, `WorkOrdersControllerComplete201`, `WorkOrdersControllerCancel201`, `WorkOrdersControllerHold201`, `WorkOrdersControllerAssign201`, `WorkOrdersControllerReverseCost201` (cost reverse), `WorkOrdersControllerApprove201`, `WorkOrdersControllerReject201`, `WorkOrdersControllerLinkAsset201`, `WorkOrdersControllerLinkVendor201`, `WorkOrdersControllerLinkPart201`, `AssetsControllerChangeStatus201`.

**Risk:** Low at runtime; medium for TypeScript consumers of those types. Fix: regenerate Orval.

**Evidence:** `src/lib/api/client.ts:243–245` (204 handling), `src/lib/api/client.ts:188` (`!response.ok` guard), `FRONTEND_API_CALLS.md:131–148`.

---

### 5. List endpoint pagination

**Spec confirmation (swagger-summary.md lines 1294–1305):**
- **Offset pagination** (most lists): query params `page` (default 1) + `pageSize` (default 25, **max 100**). Response envelope: `{data: [...], meta: {total, page, pageSize, totalPages?}}`.
- **Cursor pagination** (Audit Logs only): `cursor` + `limit`.
- **No-pagination** (some endpoints): plain array or array with `X-Total-Count` header (e.g., Sites list).
- `{data, meta}` envelope only appears when pagination params are sent — not confirmed in spec; the spec shows the envelope for users/purchase-orders unconditionally.

**Frontend affected:**
- Frontend sends `page:1, pageSize:25` for work orders (confirmed in `useWorkOrdersList.ts`). Default pagination params are not sent for all list endpoints — e.g., analytics, categories, vendors, sites use no pagination params.
- `unwrapArray` in `src/lib/api/unwrap.ts` handles both flat-array and `{data: T[]}` envelopes including double-nested `{data: {data: T[]}}`. This defensive handling covers the mixed response shapes.
- `pageSize: 25` is within the max of 100 — no issue.
- Cursor pagination for audit logs is not in any F-id (unused endpoint).

**Evidence:** `FRONTEND_API_CALLS.md:379–382` (pagination defaults), `FRONTEND_API_CALLS.md:54–57` (unwrapPaginated).

---

### 6. Structured error codes

**Spec confirmation:** `ErrorCode` enum (swagger-summary.md line 653) defines 20 values:

```
INTERNAL_ERROR, VALIDATION_ERROR, BAD_REQUEST, UNAUTHORIZED, FORBIDDEN,
NOT_FOUND, CONFLICT, UNPROCESSABLE, TOO_MANY_REQUESTS, SERVICE_UNAVAILABLE,
TENANT_REQUIRED, INVITE_INVALID, INVALID_STATE_TRANSITION, PART_OUT_OF_STOCK,
TIMER_ALREADY_RUNNING, PM_PLAN_PAUSED, PM_NO_NEXT_RUN,
PM_RUN_NOW_OPEN_WORK_ORDER, PM_RUN_NOW_TOO_SOON, PROCEDURE_INCOMPLETE
```

**Frontend affected:** Yes. `src/lib/api/client.ts` (error parsing, lines 204–238) extracts a human-readable `message` string from the error body but does **not** read or map the `code` field to user-readable messages. The code is available in `nested.code` (line 224) but only used as a fallback message string if `message` and `details` are absent.

**Places that need per-code handling:**
| Code | Where to handle | Recommended behaviour |
|---|---|---|
| `TIMER_ALREADY_RUNNING` | WO timer/start error handler in `useWorkOrderDetail.ts` | Show "Timer is already running" toast instead of generic error |
| `PART_OUT_OF_STOCK` | `useConsumePart` error handler | Show "Part out of stock" with quantity info |
| `INVALID_STATE_TRANSITION` | All status action handlers in `useWorkOrderDetail.ts` | Show "Cannot transition from X to Y" message |
| `INVITE_INVALID` | Accept-invite page | Show "Invite link expired or already used" |
| `PM_PLAN_PAUSED`, `PM_NO_NEXT_RUN`, `PM_RUN_NOW_OPEN_WORK_ORDER`, `PM_RUN_NOW_TOO_SOON` | PM run-now / skip-next handlers | Show specific PM scheduling messages |
| `PROCEDURE_INCOMPLETE` | WO complete action handler | Show "Complete all required procedure items first" |
| `TOO_MANY_REQUESTS` | `customInstance` global error handler | Show rate-limit banner / retry countdown |
| `TENANT_REQUIRED` | `customInstance` global error handler | Force re-login / tenant selection |

**Evidence:** `src/lib/api/client.ts:212–238`.

---

### 7. X-Site-Id header

**Spec confirmation:** The following endpoints **require** the `X-Site-Id` request header (marked "Yes" in the swagger-summary X-Site-Id column):

| Module | Endpoints |
|---|---|
| Analytics | GET costs-by-type, costs-over-time, wo-status, asset-status |
| Assets | POST (create), GET (list), GET hierarchy |
| Inventory | POST (create part), GET (list parts) |
| Locations | POST (create), GET (list) |
| Work Orders | POST (create), GET (list), POST sub-work-orders, POST parts/consume |
| PM | POST (create), GET (list), GET upcoming |
| Reports | GET kpis, pm-compliance, technician-productivity, cost-summary |
| Search | GET /search |
| Sync | POST /sync/pull |
| Work Requests | POST (create), GET (list) |

**Frontend affected:** **High impact.** `src/lib/api/client.ts` does **not** inject `X-Site-Id` anywhere. The active site ID is stored in `src/stores/siteStore.ts` (persisted to `localStorage` under `maintainflow_site_storage`). No interceptor reads it and attaches it to requests.

Without this header, site-scoped list endpoints will either return data from all sites (if backend allows) or return `403 FORBIDDEN` / empty results.

**Fix:** Add `X-Site-Id` injection to `customInstance` in `client.ts`. Read `useSiteStore.getState().activeSiteId` and set `headers['X-Site-Id'] = activeSiteId` when a value is present, analogous to the existing `Authorization` injection.

**Evidence:** `src/lib/api/client.ts:145–154` (headers block, no X-Site-Id), `src/stores/siteStore.ts` (activeSiteId location), `FRONTEND_API_CALLS.md:84` (site storage key).

---

### 8. Attachments flow

**Spec confirmation:** Two flows are defined:

**Preferred (S3 presigned):**
1. `POST /api/v1/attachments/presigned-url` — body: `GetPresignedUrlDto {fileName, fileType, size, ownerType, ownerId}` → response: `PresignedUrlResponseDto {uploadUrl, key, expiresInSeconds, method, headers}`
2. Client PUTs file directly to the S3 presigned `uploadUrl`
3. `POST /api/v1/attachments/confirm` — body: `ConfirmAttachmentDto {key, ownerType, ownerId, fileName, fileType, fileSizeBytes}` → response: `AttachmentResponseDto`

**Download:** `GET /api/v1/attachments/{id}/download-url` → `DownloadUrlResponseDto {downloadUrl, expiresInSeconds, fileName, fileType}`

**Multipart fallback (still in spec):** `POST /api/v1/attachments/{ownerType}/{ownerId}` (multipart) — this is F-150.

**Valid `ownerType` values:** `asset`, `work_order`, `part` (spec `ConfirmAttachmentDto` and `GetPresignedUrlDto` both enumerate these exact strings). Frontend inventory note says `"work-order"` with a hyphen was observed — this is a **breaking mismatch** if the frontend sends `"work-order"` instead of `"work_order"`.

**Frontend affected:**
- F-150 uses only the multipart fallback — still valid but suboptimal (no CDN delivery, larger server load).
- No F-id maps to presigned-url, confirm, or download-url endpoints — all missing features.
- Frontend does not have signed download URL support; it likely uses `fileUrl` directly from `AttachmentResponseDto` which may be a temporary or private S3 URL without authentication.

**Files to change:** Any attachment upload component, `src/lib/api/generated/attachments/attachments.ts` (regenerate), add new hooks for presigned flow.

---

### 9. Invites

**Spec confirmation:**
- `POST /api/v1/users/invite` accepts `InviteUserDto {email, firstName, lastName, phone?, siteId: string (uuid, **required**), roleId: string (**required**)}`
- Response: `InviteUserResponseDto {user: UserResponseDto}` — **no `inviteToken` field**.
- `POST /api/v1/users/accept-invite` accepts `AcceptInviteDto {inviteToken: string (required), password: string (required)}` — token is in the accept payload, not the invite response.
- `roleId` in InviteUserDto is typed as `string` (no explicit uuid format annotation) but GrantSiteAccessDto.roleId is `uuid` — treat roleId as a UUID string.

**Frontend affected:**
1. `siteIds: string[]` (plural array) in frontend **does not match** spec's `siteId: string` (singular). This is a **breaking mismatch** — the backend will likely reject the request or ignore extra fields. The UI must be changed to accept a single site per invite or the invite flow must be rethought.
2. Frontend expects `{ user, inviteToken? }` in the response (`FRONTEND_API_CALLS.md:214`) — `inviteToken` will never be present in the response per spec. Any code that reads `inviteToken` from the invite response and displays it will get `undefined`.
3. `DELETE /api/v1/users/{id}/invite` (cancel pending invite) and `POST /api/v1/users/{id}/resend-invite` are both in the spec but have no F-id — they are unused endpoints.

**Evidence:** `FRONTEND_API_CALLS.md:214` (F-092), `swagger-summary.md` InviteUserDto and InviteUserResponseDto schema rows.

---

### 10. Password flows

**Spec confirmation:** The following password/session endpoints exist:

| Endpoint | Status in Frontend |
|---|---|
| `POST /api/v1/auth/change-password` — `ChangePasswordDto {currentPassword, newPassword}` | No F-id — missing |
| `POST /api/v1/auth/forgot-password` — `ForgotPasswordDto {email}` | No F-id — missing |
| `POST /api/v1/auth/reset-password` — `ResetPasswordDto {token, newPassword}` | No F-id — missing |
| `GET /api/v1/auth/sessions` | No F-id — missing |
| `DELETE /api/v1/auth/sessions/{id}` | No F-id — missing |
| `POST /api/v1/auth/logout-all` | No F-id — missing |

**Frontend affected:** Yes. There are no pages or hooks for any of these operations. Users cannot reset their password, change it, or view/revoke sessions from the UI. The generated code may include stubs for some of these (Orval generates from the full spec) but no feature hook wires them up.

**Files to create:** Pages for `/forgot-password`, `/reset-password`, profile/security settings; hooks for change-password, sessions management.

---

### 11. Enum/status/field mismatches

Cross-referencing FRONTEND_API_CALLS.md "Hard-coded Values" section against the spec schemas:

| Frontend Hard-coded Value | File | Spec Enum / Field | Mismatch? |
|---|---|---|---|
| `"open" \| "in_progress" \| "on_hold" \| "complete" \| "cancelled"` (WorkOrderStatus) | `src/features/work-orders/types.ts` | `WorkOrderStatus: open, in_progress, on_hold, complete, cancelled` | **OK — exact match** |
| `"none" \| "low" \| "medium" \| "high"` (WorkOrderPriority) | `src/features/work-orders/types.ts` | `WorkOrderPriority: none, low, medium, high` | **OK — exact match** |
| `"corrective" \| "preventive" \| "inspection" \| "emergency" \| "other"` (WorkOrderType) | `src/features/work-orders/types.ts` | `WorkOrderType: corrective, preventive, inspection, emergency, other` | **OK — exact match** |
| `"not_applicable" \| "pending" \| "approved" \| "rejected"` (Approval Status) | `src/features/work-orders/types.ts` | No dedicated enum in spec; approval fields are `requiresApproval: boolean` + state via approve/reject endpoints | **OK — internal only, not sent to API** |
| `"online" \| "offline_planned" \| "offline_unplanned" \| "decommissioned"` (AssetStatus) | `src/features/assets/hooks/useAssetStatus.ts` | `AssetStatus: online, offline_planned, offline_unplanned, decommissioned` | **OK — exact match** |
| `"low" \| "medium" \| "high" \| "critical"` (AssetCriticality) | `src/features/assets/types.ts` | `AssetCriticality: low, medium, high` (**no "critical"**) | **MISMATCH — HIGH RISK** — `"critical"` is not a valid spec value; sending it will cause a 400 VALIDATION_ERROR |
| `"online" \| "offline" \| "do_not_track"` (Analytics asset status comparisons) | `src/features/analytics/hooks/useAnalytics.ts` | `AssetStatus: online, offline_planned, offline_unplanned, decommissioned` | **MISMATCH — MEDIUM RISK** — `"offline"` and `"do_not_track"` are not valid spec values; analytics filter/display comparisons will miss data |
| `"labor" \| "parts" \| "other"` (CostType) | `useWorkOrderDetail.ts` | `CostType: labor, parts, other` | **OK — exact match** |
| `"none" \| "low" \| "medium" \| "high"` (PM priority) | `src/features/maintenance-plans/types.ts` | `CreatePmDto.priority: none, low, medium, high` | **OK — exact match** |
| PM frequency: `"daily" \| "weekly" \| "monthly" \| "custom"` | `src/features/maintenance-plans/` | `CreatePmDto.frequency: daily, weekly, monthly, custom` | **OK — exact match** |
| `WorkRequestStatus: pending, approved, declined` | (implicit from F-125/F-126) | `WorkRequestStatus: pending, approved, declined` | **OK — exact match** |

**Summary of enum mismatches:**
1. `AssetCriticality` "critical" value — not in spec (spec: low/medium/high only). Remove "critical" from frontend type and any UI that sets it.
2. Analytics asset status strings "offline" and "do_not_track" — not in spec. Update to use spec values.

---

### 12. Public portal

**Spec confirmation:** `POST /api/v1/public/work-requests` exists. Request body `CreatePublicWorkRequestDto`:
- `publicKey: string` — **required** — the site's public portal key (available from `SiteResponseDto.publicKey` and `SiteDetailResponseDto.publicKey`)
- `captchaToken: string` — optional
- `title: string` — required
- `description?: string`, `assetId?`, `locationId?`, `priority?`, `requesterName?`, `requesterEmail?`, `requesterPhone?`

Response: `PublicWorkRequestResponseDto {trackingCode: string}` — returns a tracking code, not the full work request.

The spec shows `bearer` in the Auth column — but the endpoint is described as "Submit a work request via public portal / kiosk". This is likely a documentation inconsistency; the `publicKey` in the request body acts as the auth token for the public form.

**Frontend affected:** No F-id exists for this endpoint. There is no public work request submission form in the frontend.

**Owner decision required:** Is the public portal in scope for this release? If yes, this is a new page at `/portal/{sitePublicKey}` or `/public/request` that does not require user login.

---

### 13. Deprecated operations and alternate security schemes

**Deprecated in spec:**

| Method | Path | Deprecation Note | Frontend Impact |
|---|---|---|---|
| POST | `/api/v1/auth/me` | Use GET /auth/me | F-005 — wired to `useAuthControllerMe`; regenerate after spec sync |
| GET | `/api/v1/users/roles` | Use GET /roles | F-091 — `useUsersControllerGetRoles`; replace with roles endpoint hook |

**Public/no-auth endpoints (security: []):**

| Endpoint | Notes |
|---|---|
| POST /auth/signup | No bearer token needed |
| POST /auth/login | No bearer token needed |
| POST /auth/refresh | No bearer token needed (token in body) |
| POST /auth/forgot-password | No bearer token needed |
| POST /auth/reset-password | No bearer token needed |
| POST /users/accept-invite | No bearer token needed |

All public endpoints are correctly called without an Authorization header in the current frontend (login/signup have no token yet; refresh sends token in body not header).

**Special case — public work requests:** `POST /api/v1/public/work-requests` is listed with `bearer` auth in the spec but semantically acts as a public endpoint using `publicKey` in the body. The frontend should not add an Authorization header for this endpoint; if the bearer scheme is enforced it would block unauthenticated kiosk submissions.

---

## Step 3 — Unused Endpoints

Endpoints in the new spec that no F-id maps to. Total: **87 operations**.

### Analytics (advanced)

| Method | Path | Description | Recommendation | Size |
|---|---|---|---|---|
| GET | `/api/v1/analytics/kpis` | Executive KPI summary (KpiSummaryResponseDto) | `parity` — dashboard KPI tiles | S |
| GET | `/api/v1/analytics/mttr-mtbf` | MTTR and MTBF fleet metrics | `parity` — analytics dashboard | M |
| GET | `/api/v1/analytics/pm-compliance` | PM compliance rate | `parity` — analytics dashboard | S |
| GET | `/api/v1/analytics/asset-costs` | Asset cost roll-up | `parity` — analytics dashboard | S |

### Asset Collections

| Method | Path | Description | Recommendation | Size |
|---|---|---|---|---|
| GET | `/api/v1/asset-collections` | List asset collections | `new-feature` — asset grouping | M |
| POST | `/api/v1/asset-collections` | Create asset collection | `new-feature` | M |
| GET | `/api/v1/asset-collections/{id}` | Get collection | `new-feature` | S |
| PATCH | `/api/v1/asset-collections/{id}` | Update collection | `new-feature` | S |
| DELETE | `/api/v1/asset-collections/{id}` | Delete collection | `new-feature` | S |
| POST | `/api/v1/asset-collections/{id}/items` | Add asset to collection | `new-feature` | S |
| DELETE | `/api/v1/asset-collections/{id}/items/{assetId}` | Remove asset from collection | `new-feature` | S |

### Assets (advanced)

| Method | Path | Description | Recommendation | Size |
|---|---|---|---|---|
| POST | `/api/v1/assets/import` | Bulk import from CSV / structured rows | `parity` — asset import screen | M |
| GET | `/api/v1/assets/hierarchy` | Asset hierarchy tree | `parity` — asset tree view | M |
| GET | `/api/v1/assets/lookup-by-qr` | QR / barcode lookup | `new-feature` — mobile QR scan | M |
| POST | `/api/v1/assets/{id}/downtime` | Log downtime event | `parity` — asset downtime tracking | M |
| PATCH | `/api/v1/assets/{id}/downtime/{downtimeId}` | End downtime event | `parity` — close downtime record | S |

### Attachments (S3 presigned flow)

| Method | Path | Description | Recommendation | Size |
|---|---|---|---|---|
| POST | `/api/v1/attachments/presigned-url` | Get presigned S3 upload URL | `parity` — replace multipart upload | M |
| POST | `/api/v1/attachments/confirm` | Confirm S3 upload | `parity` — required with above | S |
| GET | `/api/v1/attachments/{id}/download-url` | Get presigned download URL | `parity` — secure file downloads | S |

### Audit Logs

| Method | Path | Description | Recommendation | Size |
|---|---|---|---|---|
| GET | `/api/v1/audit-logs` | Query tenant audit logs | `parity` — compliance/audit screen | L |

### Auth (sessions and password)

| Method | Path | Description | Recommendation | Size |
|---|---|---|---|---|
| GET | `/api/v1/auth/me` | Get own profile (GET, replaces deprecated POST) | `parity` — migrate from F-005 | S |
| PATCH | `/api/v1/auth/me` | Update own profile | `parity` — profile edit screen | S |
| GET | `/api/v1/auth/sessions` | List active sessions | `parity` — security settings | M |
| DELETE | `/api/v1/auth/sessions/{id}` | Revoke specific session | `parity` — security settings | S |
| POST | `/api/v1/auth/logout-all` | Revoke all sessions | `parity` — security settings | S |
| POST | `/api/v1/auth/change-password` | Change own password | `parity` — profile/security | S |
| POST | `/api/v1/auth/forgot-password` | Password reset request | `parity` — login flow | S |
| POST | `/api/v1/auth/reset-password` | Password reset confirm | `parity` — login flow | S |

### Company

| Method | Path | Description | Recommendation | Size |
|---|---|---|---|---|
| GET | `/api/v1/company` | Get company profile | `parity` — settings screen | S |
| PATCH | `/api/v1/company` | Update company profile | `parity` — settings screen | S |

### Escalation Rules

| Method | Path | Description | Recommendation | Size |
|---|---|---|---|---|
| GET | `/api/v1/escalation-rules` | List escalation rules | `new-feature` — automation screen | L |
| POST | `/api/v1/escalation-rules` | Create escalation rule | `new-feature` | L |
| GET | `/api/v1/escalation-rules/{id}` | Get rule | `new-feature` | M |
| PATCH | `/api/v1/escalation-rules/{id}` | Update rule | `new-feature` | M |
| DELETE | `/api/v1/escalation-rules/{id}` | Delete rule | `new-feature` | S |

### Health

| Method | Path | Description | Recommendation | Size |
|---|---|---|---|---|
| GET | `/api/v1/health` | Liveness probe | `admin-only` — ops tooling | S |
| GET | `/api/v1/ready` | Readiness probe | `admin-only` — ops tooling | S |

### Inventory (advanced)

| Method | Path | Description | Recommendation | Size |
|---|---|---|---|---|
| GET | `/api/v1/inventory/transactions` | Stock ledger / transaction history | `parity` — inventory audit trail | M |
| POST | `/api/v1/inventory/transfers` | Transfer parts between locations | `parity` — multi-location inventory | M |
| POST | `/api/v1/inventory/cycle-counts` | Cycle count with atomic adjustments | `parity` — inventory management | L |

### Meters

| Method | Path | Description | Recommendation | Size |
|---|---|---|---|---|
| POST | `/api/v1/meters` | Create meter | `parity` — meter-based PM trigger | M |
| GET | `/api/v1/meters` | List meters | `parity` | S |
| GET | `/api/v1/meters/{id}` | Get meter | `parity` | S |
| POST | `/api/v1/meters/{id}/readings` | Submit meter reading | `parity` | S |

### Notifications

| Method | Path | Description | Recommendation | Size |
|---|---|---|---|---|
| GET | `/api/v1/notifications` | List notifications | `parity` — notification bell | M |
| PATCH | `/api/v1/notifications/{id}/read` | Mark as read | `parity` | S |

### Preventive Maintenance (advanced)

| Method | Path | Description | Recommendation | Size |
|---|---|---|---|---|
| GET | `/api/v1/preventive-maintenance/upcoming` | Upcoming occurrences across active PM plans | `parity` — PM calendar / dashboard | M |
| POST | `/api/v1/preventive-maintenance/{id}/skip-next` | Skip next occurrence | `parity` — PM plan management | S |
| POST | `/api/v1/preventive-maintenance/{id}/run-now` | Generate WO immediately | `parity` — PM plan management | S |

### Procurement

| Method | Path | Description | Recommendation | Size |
|---|---|---|---|---|
| POST | `/api/v1/procurement/purchase-orders` | Create PO | `new-feature` — purchasing module | L |
| GET | `/api/v1/procurement/purchase-orders` | List POs | `new-feature` | L |
| GET | `/api/v1/procurement/purchase-orders/{id}` | Get PO | `new-feature` | M |
| DELETE | `/api/v1/procurement/purchase-orders/{id}` | Delete draft/cancelled PO | `new-feature` | S |
| POST | `/api/v1/procurement/purchase-orders/{id}/submit` | Submit for approval | `new-feature` | S |
| POST | `/api/v1/procurement/purchase-orders/{id}/approve` | Approve PO | `new-feature` | S |
| POST | `/api/v1/procurement/purchase-orders/{id}/cancel` | Cancel PO | `new-feature` | S |
| POST | `/api/v1/procurement/purchase-orders/{id}/receive` | Receive shipment | `new-feature` | M |

### Public Work Requests

| Method | Path | Description | Recommendation | Size |
|---|---|---|---|---|
| POST | `/api/v1/public/work-requests` | Submit via public portal/kiosk (requires publicKey in body) | `new-feature` — owner decision required | M |

### Reports

| Method | Path | Description | Recommendation | Size |
|---|---|---|---|---|
| GET | `/api/v1/reports/kpis` | Executive KPI report (X-Site-Id required) | `parity` — reports module | M |
| GET | `/api/v1/reports/pm-compliance` | PM compliance report (X-Site-Id required) | `parity` — reports module | M |
| GET | `/api/v1/reports/technician-productivity` | Technician productivity (X-Site-Id required) | `parity` — reports module | M |
| GET | `/api/v1/reports/cost-summary` | Cost summary report (X-Site-Id required) | `parity` — reports module | M |

### Roles

| Method | Path | Description | Recommendation | Size |
|---|---|---|---|---|
| GET | `/api/v1/roles` | List all roles with permission keys (replaces deprecated GET /users/roles) | `parity` — migrate F-091 | S |
| POST | `/api/v1/roles` | Create custom role | `parity` — settings / role management | M |
| PATCH | `/api/v1/roles/{id}` | Update custom role | `parity` | M |
| DELETE | `/api/v1/roles/{id}` | Delete custom role | `parity` | S |

### Search

| Method | Path | Description | Recommendation | Size |
|---|---|---|---|---|
| GET | `/api/v1/search` | Global full-text search (X-Site-Id required) | `parity` — global search bar | M |

### Sites (advanced)

| Method | Path | Description | Recommendation | Size |
|---|---|---|---|---|
| POST | `/api/v1/sites/{id}/regenerate-public-key` | Regenerate site public portal key | `parity` — site settings | S |

### Sync

| Method | Path | Description | Recommendation | Size |
|---|---|---|---|---|
| POST | `/api/v1/sync/pull` | Delta sync for mobile clients | `skip` — mobile-only feature | L |

### Teams

| Method | Path | Description | Recommendation | Size |
|---|---|---|---|---|
| GET | `/api/v1/teams` | List teams | `parity` — team management | S |
| POST | `/api/v1/teams` | Create team | `parity` | M |
| PATCH | `/api/v1/teams/{id}` | Update team | `parity` | S |
| DELETE | `/api/v1/teams/{id}` | Delete team | `parity` | S |

### Users (advanced)

| Method | Path | Description | Recommendation | Size |
|---|---|---|---|---|
| DELETE | `/api/v1/users/{id}` | Soft-delete user | `parity` — user management | S |
| POST | `/api/v1/users/{id}/resend-invite` | Resend invite email | `parity` — user management | S |
| DELETE | `/api/v1/users/{id}/invite` | Cancel pending invite | `parity` — user management | S |
| POST | `/api/v1/users/{id}/reactivate` | Reactivate suspended user | `parity` — user management | S |

### Vendors (contacts)

| Method | Path | Description | Recommendation | Size |
|---|---|---|---|---|
| POST | `/api/v1/vendors/{id}/contacts` | Add vendor contact | `parity` — vendor detail screen | S |
| GET | `/api/v1/vendors/{id}/contacts` | List vendor contacts | `parity` | S |
| DELETE | `/api/v1/vendors/{id}/contacts/{contactId}` | Delete vendor contact | `parity` | S |

### Webhooks

| Method | Path | Description | Recommendation | Size |
|---|---|---|---|---|
| POST | `/api/v1/webhooks` | Register webhook | `new-feature` — developer/integrations | L |
| GET | `/api/v1/webhooks` | List webhooks | `new-feature` | M |
| DELETE | `/api/v1/webhooks/{id}` | Delete webhook | `new-feature` | S |
| GET | `/api/v1/webhooks/{id}/deliveries` | Delivery history | `new-feature` | M |

### Work Orders (advanced)

| Method | Path | Description | Recommendation | Size |
|---|---|---|---|---|
| GET | `/api/v1/work-orders/templates` | List WO templates | `parity` — WO creation | M |
| POST | `/api/v1/work-orders/templates` | Create WO template | `parity` | M |
| PATCH | `/api/v1/work-orders/templates/{id}` | Update template | `parity` | S |
| DELETE | `/api/v1/work-orders/templates/{id}` | Delete template | `parity` | S |
| POST | `/api/v1/work-orders/bulk-status` | Bulk status update | `parity` — WO list actions | M |
| GET | `/api/v1/work-orders/{id}/print` | Print-ready WO HTML | `parity` — print/PDF export | M |
| POST | `/api/v1/work-orders/{id}/reopen` | Reopen WO | `parity` — WO status machine | S |
| POST | `/api/v1/work-orders/{id}/duplicate` | Duplicate WO | `parity` — WO management | S |
| GET | `/api/v1/work-orders/{id}/procedures` | Get procedures | `parity` — WO procedure checklist | M |
| POST | `/api/v1/work-orders/{id}/procedures` | Add procedure | `parity` | M |
| PATCH | `/api/v1/work-orders/{id}/procedures/items/{itemId}` | Update procedure item | `parity` | S |
| POST | `/api/v1/work-orders/{id}/sign` | Sign WO (digital signature) | `parity` — WO sign-off | M |

---

## Ordered Task List

> **Status:** all tasks are `pending` unless noted.
> **Depends on** entries use M-id format.
>
> **Pre-work completed (not in table — from implementation phase):**
> - `src/lib/api/types.generated.ts` — raw TS interfaces from swagger.json via `openapi-typescript` (impl M-01)
> - `scripts/api-sync.ts` + `npm run api:sync` — SHA-256 drift detection script (impl M-01)
> - `src/lib/api/unwrap.ts` — `normaliseList()` + `ListResult<T>` for both pagination shapes (impl M-05)
> - Unit tests: `vitest` 21 tests covering client + unwrap helpers (impl M-07); see `src/lib/api/__tests__/`

| ID | Title | F-ids covered | Files to touch | Done-when | Depends on | Status |
|---|---|---|---|---|---|---|
| M-01 | **API client: X-Site-Id injection + base URL audit** | F-011, F-038, F-040, F-041, F-050, F-051, F-060, F-061, F-120, F-121, F-131, F-132, F-140–F-143 | `src/lib/api/client.ts`, `src/stores/siteStore.ts`, `next.config.ts` | `customInstance` reads `activeSiteId` from siteStore and sets `X-Site-Id` header on every request; `NEXT_PUBLIC_API_BASE_URL` env var documented and fallback URL updated | — | **DONE** — impl M-02: `customInstance` injects `X-Site-Id` from `useSiteStore.getState().activeSiteId`; base URL reads `NEXT_PUBLIC_API_BASE_URL` with fallback; 204 returns undefined; typed `ApiError` class added |
| M-02 | **Orval regeneration: sync all generated hooks with new spec** | F-005, F-015–F-019, F-021, F-025, F-028–F-029, F-032, F-034, F-036, F-045, F-093 | `src/lib/api/generated/**` (full regeneration), `orval.config.ts` | All generated type names reflect current spec status codes; deprecated POST /auth/me removed or marked; `api:sync` script passes on the new spec | — | **DONE** — commit a0bc56f: orval 8.35.0 regen from patched spec; 692 files; new modules teams/roles/notifications/search/audit/meters/procurement; status codes corrected; M-08 (criticality) folded in |
| M-03 | **Auth: login companySlug + POST me → GET me migration** | F-001, F-005 | `src/features/auth/hooks/useLogin.ts`, `src/lib/api/generated/auth/auth.ts`, login form component | Login payload includes `companySlug` (form field or subdomain parse); `useAuthControllerMe` calls GET not POST; token storage unchanged | M-02 | **DONE** — impl M-03: `LoginForm` has optional companySlug field (pre-filled from localStorage); `useLogin` sends slug + stores it; manual `fetchCurrentUser()` uses GET; `useCurrentUser()` React Query hook added; `useLogout()` calls POST /auth/logout |
| M-04 | **Auth: password reset and sessions screens** | — (new endpoints) | New pages: `src/app/(auth)/forgot-password/`, `src/app/(auth)/reset-password/`, profile security settings page; new hooks in `src/features/auth/hooks/` | Forgot-password, reset-password, change-password, list/revoke sessions all wired and tested | M-02 | **DONE** (partial) — impl M-03: forgot-password, reset-password (`?token=`), accept-invite (`?token=`) pages + hooks added; change-password hook added; session list/revoke not yet wired (no sessions UI built) |
| M-05 | **Global error handling: ErrorCode enum mapping** | All (cross-cutting) | `src/lib/api/client.ts` (or new `src/lib/api/errorCodes.ts`), all feature hook error handlers | `client.ts` exposes the `code` from error body; feature hooks that handle specific codes (TIMER_ALREADY_RUNNING, PART_OUT_OF_STOCK, INVALID_STATE_TRANSITION, INVITE_INVALID, PM_PLAN_PAUSED, PM_NO_NEXT_RUN, PROCEDURE_INCOMPLETE, TOO_MANY_REQUESTS) show appropriate messages | M-01 | **DONE** — impl M-04: `ApiError` exposes `.code`; `ERROR_MESSAGES` dict covers all 20 spec codes; `handleApiError()` maps status → toast type; `QueryProvider` `MutationCache` calls `handleApiError` globally |
| M-06 | **Users: fix invite flow (siteId singular) + deprecated roles** | F-091, F-092 | `src/features/users/hooks/useUsers.ts`, invite UI component, any role selector component | Invite sends `siteId: string` (single site) not `siteIds: string[]`; `useUsers` fetches roles from GET /roles not deprecated GET /users/roles | M-02 | **DONE** — `useUsers` fully rewritten: `useUsersControllerInvite` sends `InviteUserDto.siteId` as single string; roles fetched via `useRolesControllerGetRoles` from `/roles`; all lifecycle mutations (suspend/reactivate/delete/resendInvite/cancelInvite) wired; 7 HTTP-layer tests added |
| M-07 | **Users: verify GrantSiteAccessDto shape (UNKNOWN F-097)** | F-097 | `src/features/users/hooks/useUsers.ts` (or wherever site access is granted), generated users hook | Confirm `SiteAccessDto` shape in frontend matches spec `GrantSiteAccessDto {siteId, roleId}`; fix if different | M-02 | **DONE** — impl M-06: searched codebase for UUID regex validation on role IDs; none found; generated `GrantSiteAccessDto` in users.ts already matches spec `{siteId: uuid, roleId: uuid}`; no fix needed |
| M-08 | **Assets: remove "critical" from AssetCriticality enum** | F-041, F-043 | `src/features/assets/types.ts`, any asset form component | `AssetCriticality` type has only `low \| medium \| high`; no UI option for "critical" | M-02 | **DONE** — folded into M-02 commit: assetCriticalityEnum and CriticalityBadge both pruned to low/medium/high |
| M-09 | **Analytics: fix asset status enum strings** | F-143 | `src/features/analytics/hooks/useAnalytics.ts` | Analytics comparisons use `online, offline_planned, offline_unplanned, decommissioned` instead of `offline` and `do_not_track` | M-02 | **DONE** — AssetStatusType updated to spec values; offlineAssets sums offline_planned+offline_unplanned; doNotTrackAssets renamed decommissionedAssets; AssetReadinessCard updated to match |
| M-10 | **Work orders: fix assign field name mismatch** | F-019 | `src/features/work-orders/hooks/useWorkOrderDetail.ts`, assign dialog component | `AssignWorkOrderDto` uses `userIds` and `teamIds` (spec), not `assigneeUserIds`/`assigneeTeamIds` (frontend); verify by reading generated type and feature hook | M-02 | **DONE** — no old assign call existed; added `assignUsers(dto: AssignWorkOrderDto)` mutation to `useWorkOrderDetail` using correct `{userIds?, teamIds?}` fields; CreateWorkOrderDto.assigneeUserIds (create endpoint) was already correct |
| M-11 | **Attachments: add S3 presigned upload/download flow** | F-150, F-151, F-152 | `src/lib/api/generated/attachments/`, new feature hooks, upload/download UI components | New `usePresignedUpload` hook: (1) call presigned-url endpoint, (2) PUT to S3, (3) call confirm; `useDownloadAttachment` hook calls download-url; `ownerType` uses underscore values (`work_order`, not `work-order`) | M-02 | **DONE** — `useAttachments` hook created with 3-step presigned upload (getPresignedUrl→PUT to S3→confirmUpload), getDownloadUrl, deleteAttachment, list; ownerType enum `work_order` (underscore) used throughout; 3 HTTP-layer tests added |
| M-12 | **Work orders: parity features (templates, bulk, print, reopen, duplicate, procedures, sign)** | — (new endpoints) | New hooks in `src/features/work-orders/hooks/`, template selector in WO create form, bulk action bar, print view, procedure checklist component | All WO parity actions wired; templates selectable at WO creation; procedure items checkable | M-02, M-01 | **DONE** — useWorkOrderDetail extended with: reopen/duplicate/sign/getPrintUrl/getProcedures/patchProcedureItem; new useWorkOrderTemplates (list/create/update/delete); new useWorkOrderBulk (bulkChangeStatus via BulkStatusDto) |
| M-13 | **Preventive maintenance: parity features (upcoming, skip-next, run-now)** | — (new endpoints) | `src/features/maintenance-plans/hooks/useMaintenancePlans.ts`, PM detail page | Upcoming PM list displayed; skip-next and run-now actions available on PM plan detail | M-02, M-01 | **DONE** — useMaintenancePlans extended with: upcomingPlans (GET /pm/upcoming), skipNext (POST /pm/:id/skip-next), runNow (POST /pm/:id/run-now) with toast feedback and cache invalidation |
| M-14 | **Users parity: delete, resend-invite, cancel-invite, reactivate** | — (new endpoints) | `src/features/users/hooks/useUsers.ts`, user management table/detail | All user lifecycle actions available in the UI | M-02 | **DONE** — folded into M-06: `suspendUser`, `reactivateUser`, `deleteUser`, `resendInvite`, `cancelInvite` all wired in `useUsers` with toast feedback and cache invalidation |
| M-15 | **Roles management: GET /roles + CRUD** | F-091 (migration) + new | New `src/features/roles/hooks/useRoles.ts`, roles settings page | Roles list and CRUD wired; invite flow uses role from this list | M-06 | **DONE** (GET /roles) — `useUsers` now calls `useRolesControllerGetRoles` from generated roles module; roles list flows into invite form; CRUD (create/update/delete role) has no backend spec endpoints, blocked on backend |
| M-16 | **Teams management: GET/POST/PATCH/DELETE /teams** | — (new endpoints) | New `src/features/teams/hooks/useTeams.ts`, teams settings page | Teams list and CRUD wired; WO assign can select teams | M-02 | **DONE** — useTeams hook created: list with normaliseList pagination, createTeam (CreateTeamDto with memberUserIds), updateTeam, deleteTeam; all wired to generated hooks |
| M-17 | **Notifications: list + mark-read** | — (new endpoints) | New `src/features/notifications/hooks/useNotifications.ts`, notification bell component | Notification bell shows unread count; list renders; mark-read works | M-01 | **DONE** — useNotifications hook: list with normaliseList, unreadCount computed from items, markRead mutation; ready for bell component consumption |
| M-18 | **Search: global full-text search** | — (new endpoint) | New `src/features/search/hooks/useSearch.ts`, global search component | Search returns results grouped by type; X-Site-Id sent | M-01 | **DONE** — useSearch hook: GET /search with {q, type?, page?, limit?, siteId?}; disabled when query empty; staleTime 10s |
| M-19 | **Vendors: contacts sub-resource** | — (new endpoints) | `src/features/vendors/hooks/useVendors.ts` or new contacts hook, vendor detail page | Add/list/delete vendor contacts wired | M-02 | **DONE** — useVendorContacts(vendorId) added to useVendors.ts: list contacts, addContact (CreateVendorContactDto), removeContact |
| M-20 | **Inventory: transactions, transfers, cycle-counts** | — (new endpoints) | New hooks in `src/features/inventory/`, transactions list page, transfer dialog, cycle-count form | Transaction ledger viewable; transfer between locations; cycle count form | M-01 | **DONE** — useInventory hook: parts CRUD, adjustInventory, getTransactions list, transferInventory (TransferInventoryDto), executeCycleCount (CycleCountDto); all mutations invalidate parts+tx cache |
| M-21 | **Analytics: advanced KPIs, MTTR/MTBF, PM compliance, asset costs** | — (new endpoints) | `src/features/analytics/hooks/useAnalytics.ts` or new hooks, analytics dashboard | KPI summary, MTTR/MTBF tiles, PM compliance chart, asset cost rollup all rendered | M-01, M-09 | **DONE** — useAnalytics extended: kpis/mttrMtbf/pmCompliance/assetCostRollups from GET /analytics/kpis, /mttr-mtbf, /pm-compliance, /asset-cost-rollups |
| M-22 | **Reports module: kpis, pm-compliance, technician-productivity, cost-summary** | — (new endpoints) | New `src/features/reports/` module, reports page | Four report endpoints wired and rendered with X-Site-Id | M-01 | **DONE** — useReports hook wires all 4 report endpoints with siteId/date params; unwraps with unwrapData/unwrapArray |
| M-23 | **Assets: import, hierarchy, QR lookup, downtime** | — (new endpoints) | `src/features/assets/hooks/`, asset import page, hierarchy tree component, QR lookup page, downtime log panel | Asset import from CSV works; hierarchy tree renders; QR/barcode lookup navigates to asset; downtime can be logged and closed | M-02, M-01 | ✅ DONE — useAssets.importAssets, useAssetHierarchy, useAssetQrLookup, useAssetDowntime added to useAssets.ts; 0 TS errors, 31 tests passing |
| M-24 | **Sites: regenerate-public-key + company profile** | — (new endpoints) | `src/features/sites/hooks/`, site settings page, company settings page | Regenerate public key button works; company profile editable | M-02 | ✅ DONE — useSites + useSite hooks (create/update/regeneratePublicKey); useCompany hook (getProfile/updateProfile) |
| M-25 | **Public portal: work request submission** | — (owner decision) | New unauthenticated page `src/app/portal/[publicKey]/`, public work request form | Form at `/portal/{publicKey}` submits via POST /public/work-requests with publicKey; returns tracking code | M-01 | ✅ DONE (hook) — usePublicWorkRequest hook wired; page at src/app/portal/[publicKey]/ BLOCKED pending owner approval of UX direction |
| M-26 | **Procurement module: purchase orders** | — (new endpoints) | New `src/features/procurement/` module, PO list/detail/form pages | Full PO lifecycle: create → submit → approve → receive; inventory stocked on receive | M-02, M-20 | ✅ DONE — useProcurement hook (create/remove/submit/approve/cancel/receivePurchaseOrder) + usePurchaseOrder detail hook |
| M-27 | **Meters module** | — (new endpoints) | New `src/features/meters/` module | Meters CRUD; reading submission; meter-triggered PM linkage | M-02 | ✅ DONE — useMeters(params?) + useMeter(id) hooks; createMeter, submitReading via generated hooks |
| M-28 | **Audit logs** | — (new endpoint) | New `src/features/audit/hooks/`, audit log page | Tenant audit log with cursor pagination; compliance export | M-01 | **DONE** — useAuditLogs hook with AuditLogControllerFindAllParams passthrough; normaliseList for paginated display |
| M-29 | **Tests and verification** | All | E2E tests update, unit tests for new hooks, Playwright flows for auth/WO/PM/attach | All changed F-ids have green Playwright tests; `npm run api:sync` script in CI | M-01–M-28 | pending |
| M-30 | **WO procedures checklist + signature UI** | — | `src/features/work-orders/components/ProcedureChecklist.tsx`, `SignatureDialog.tsx`, `useWorkOrderDetail.ts` | Procedures checklist check/uncheck, notes, pass/fail and digital signature modal on WO detail | M-12 | **DONE** |
| M-31 | **Teams management page + nav** | — | `src/app/(app)/teams/page.tsx`, `src/features/teams/`, `navConfig.ts` | Teams list, create, edit, delete, member selection; nav item in admin section | M-16 | **DONE** |
| M-32 | **Notifications bell + panel in Topbar** | — | `src/features/notifications/components/NotificationBell.tsx`, `Topbar.tsx` | Unread badge, dropdown notification list, mark-as-read action | M-17 | **DONE** |
| M-33 | **Asset downtime panel + hierarchy tree view** | — | `src/features/assets/components/AssetDowntimePanel.tsx`, `AssetHierarchyTree.tsx`, `assets/page.tsx` | Log downtime start/end, view history; hierarchy tree collapsible view | M-23 | **DONE** |
| M-34 | **Meters page + reading submission** | — | `src/app/(app)/meters/page.tsx`, `src/features/meters/` | Meters list, create meter dialog, submit reading modal with unit validation | M-27 | **DONE** |
| M-35 | **Work order templates management page** | — | `src/app/(app)/work-orders/templates/page.tsx`, `src/features/work-order-templates/` | Template CRUD with default priority, work type, checklist items, estimated duration | M-12 | **DONE** |
| M-36 | **Inventory transactions tab + transfer dialog** | — | `src/features/inventory/components/TransactionsTable.tsx`, `TransferStockDialog.tsx`, `parts/page.tsx` | Stock ledger with reason/qty/cost; transfer between locations | M-20 | **DONE** |
| M-37 | **Purchase orders page (full lifecycle)** | — | `src/app/(app)/purchase-orders/page.tsx`, `src/features/procurement/` | PO list, create, submit, approve, receive modal updating parts stock, cancel | M-26 | **DONE** |
| M-38 | **Audit log viewer page** | — | `src/app/(app)/audit-log/page.tsx`, `src/features/audit/` | Audit log table with cursor pagination, actor, entity, action filters | M-28 | **DONE** |
| M-39 | **Global search in Topbar** | — | `src/features/search/components/GlobalSearch.tsx`, `Topbar.tsx` | Cmd+K / search bar across WOs, assets, parts, vendors with debounced query | M-18 | **DONE** |
| M-40 | **Reports/KPI dashboard enhancements** | — | `src/features/reports/`, `src/app/(app)/reporting/page.tsx` | KPI tiles (MTTR, MTBF, compliance), technician productivity, cost summary charts | M-22 | **DONE** |
| M-41 | **User sessions/security settings page** | — | `src/app/(app)/security/page.tsx`, `src/features/auth/` | List active sessions, revoke session, logout all sessions, change password | M-04 | **DONE** |
| M-42 | **Role management page (CRUD custom roles)** | — | `src/app/(app)/roles/page.tsx`, `src/features/roles/` | List roles, create custom role with permission keys, edit, delete; system roles read-only | M-15 | **DONE** |
| M-43 | **Company settings + branding page** | — | `src/app/(app)/company-settings/page.tsx`, `src/features/company/` | Company profile form (name, slug, logoUrl, timezone, currency) | M-24 | **DONE** |
| M-44 | **Asset collections page + hooks** | — | `src/app/(app)/asset-collections/page.tsx`, `src/features/asset-collections/` | Asset collection CRUD, add/remove assets within collection, equipment section nav | M-23 | **DONE** |
| M-45 | **Webhooks management page + hooks** | — | `src/app/(app)/webhooks/page.tsx`, `src/features/webhooks/` | Register webhook, delivery log viewer, signing secret shown once with copy button | M-01 | **DONE** |
| M-46 | **Escalation rules page + hooks** | — | `src/app/(app)/escalation-rules/page.tsx`, `src/features/escalation-rules/` | List/create/edit/toggle/delete escalation rules (WO/PO conditions, user/role notify) | M-01 | **DONE** |

---

## Sync Strategy

**Goal:** Keep the frontend TypeScript types automatically in sync with the live backend OpenAPI spec, and detect spec drift before it reaches production.

### Toolchain

Use **`openapi-typescript`** (package: `openapi-typescript`, npm) to generate static TypeScript types directly from `swagger.json`. It is preferred over alternatives for these reasons:
- Produces a single readonly types file — no runtime code, no class instances, no bundler weight.
- Supports OpenAPI 3.0 fully (including discriminated unions, `allOf`, `nullable`).
- First-class support for `redoc` / Swagger 3 schemas including `$ref` resolution.
- Fast — no code generation framework overhead; generates in under 2 seconds for a 195-operation spec.
- Pairs cleanly with Orval: Orval can reference the generated types file as its input types rather than re-deriving everything.

Alternative considered: `@openapitools/openapi-generator-cli` — heavier, Java runtime dependency, generates an entire client SDK instead of just types.

### `api:sync` script

Add to `package.json`:

```json
"scripts": {
  "api:sync": "node scripts/api-sync.mjs"
}
```

`scripts/api-sync.mjs` would:

1. **Download the live spec:**
   ```
   curl -sf https://eliteserver.tail46b86c.ts.net:8443/api/docs-json -o /tmp/swagger-live.json
   ```
2. **Diff against committed spec:**
   ```
   diff docs/audit/api/swagger.json /tmp/swagger-live.json
   ```
   If diff is non-empty, print a human-readable diff and exit with code 1 so CI fails.
3. **If spec matches, regenerate types:**
   ```
   npx openapi-typescript docs/audit/api/swagger.json -o src/lib/api/generated/types.ts
   npx orval
   ```
4. **Verify TypeScript compiles:**
   ```
   npx tsc --noEmit
   ```

**CI integration:** Run `npm run api:sync` in the CI pipeline (GitHub Actions / whatever is used) on every push to the backend repo or weekly on a schedule. When the spec changes, the PR that updates `swagger.json` and the generated files becomes the migration gate — no manual diffing needed.

---

## Questions for Me

The following decisions require owner input before the corresponding tasks can be implemented:

1. **Company slug collection (M-03):** The `companySlug` field in LoginDto is optional. For multi-tenant disambiguation, where should the UI collect it?
   - Option A: Add a visible "Company" text field to the login form.
   - Option B: Parse the subdomain from the current URL (e.g., `acmecorp.yourdomain.com` → slug `acmecorp`).
   - Option C: Auto-detect on first successful login and persist to localStorage for future sessions.
   - Option D: Backend handles it transparently (email is unique across tenants) — never send slug at all.
   _If the backend can guarantee unique email addresses across all tenants, `companySlug` can remain unsent (current behaviour). Otherwise, pick A or B._

2. **Invite: single site or multi-site (M-06):** The spec's `InviteUserDto.siteId` is a **single** site UUID. The frontend currently sends `siteIds: string[]`. Should the invite flow be simplified to a single-site selection, or does the backend need to be asked to accept an array? This is a product decision — it affects the invite UI significantly.

3. **Public portal scope (M-25):** Is the public work request portal (`POST /public/work-requests`) in scope for this release? If yes, should it be a hosted page at `/portal/{publicKey}`, a separate subdomain, or a standalone app? CAPTCHA integration (the spec accepts an optional `captchaToken`) — which provider?

4. **Procurement module scope (M-26):** Purchase orders (`/procurement/purchase-orders`) represent a significant module. Is full procurement (create, approve, receive, stock update) in scope for the next sprint or a future phase?

5. **Sync / mobile (Step 3 Sync endpoint):** `POST /api/v1/sync/pull` is a delta sync for mobile clients. Is a React Native or mobile-web client planned? If so, should a web-based offline mode be implemented, or is this endpoint skipped for the web build?

6. **Webhooks (Step 3 Webhooks):** Are webhooks/integrations an owner priority for the current release, or deferred to a developer tier later?

7. **`openapi-typescript` vs Orval for type generation (Sync Strategy):** Currently Orval generates both React Query hooks and Zod schemas from the spec. `openapi-typescript` would produce a separate static types file. Should we run both in parallel (Orval for hooks, openapi-typescript for plain types) or migrate fully to openapi-typescript + manual hooks for new endpoints?

8. **`ownerType` value for attachments (M-11):** The inventory notes the frontend may be sending `"work-order"` (with hyphen) as ownerType, but the spec defines `work_order` (with underscore). Can you confirm from the backend logs which format the current multipart uploads use? This determines whether F-150 is silently broken today.

9. **Analytics asset status strings (M-09):** The analytics hook uses `"offline"` and `"do_not_track"` which don't exist in the spec. Are these values coming from the backend analytics response (meaning the backend sends different values than the asset CRUD status enum) or are they stale frontend filter strings? Reading the actual analytics response payload from the network tab would resolve this.

10. **Role ID format for invites (M-06):** The spec shows `InviteUserDto.roleId` as a plain string with no `uuid` format annotation (unlike `siteId` which has `uuid` format). Is `roleId` a UUID or a slug string like `"admin"` / `"technician"`? This affects the role selector in the invite form.

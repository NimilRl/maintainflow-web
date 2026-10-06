# API_CONTRACT.md — MaintainFlow real backend (source of truth)

This app talks to a REAL, running CMMS backend (NestJS). This backend — not the docs/ blueprint —
is the source of truth for data shapes. Where docs/ disagrees, the API wins.

## Server
- Base URL: `https://eliteserver.tail46b86c.ts.net:8443`
- API prefix: `/api/v1`
- Swagger UI (humans): `/api/docs`   ·   OpenAPI JSON (codegen): `/api/docs-json`
- Auth: JWT Bearer (`Authorization: Bearer <accessToken>`)

## ⚠️ Operational caveats (handle before coding)
- **Reachability:** `.ts.net` is a Tailscale domain. Your dev machine must be able to reach it
  (Tailscale running / funnel). Confirm `/api/docs` opens in your browser first.
- **CORS:** a browser app needs the backend to allow the web origin (`http://localhost:3000`).
  Ask the backend owner to enable CORS for it, or requests will be blocked by the browser.
- **Credentials:** demo login exists (admin@demo.com). Put it in `.env.local` (gitignored) for
  local testing only — never hardcode in source, never commit.

## Auth flow (build this first — everything needs it)
- `POST /api/v1/auth/signup` → creates company + first site + owner
  (email, password[min8], firstName, lastName, companyName, siteName?, timezone?)
- `POST /api/v1/auth/login` {email, password} → tokens (access + refresh) + user
- `POST /api/v1/auth/refresh` {userId, refreshToken} → new tokens  ← store userId too
- `POST /api/v1/auth/me` → current user
- `POST /api/v1/auth/logout`
Pattern: store accessToken (memory/zustand) + refreshToken + userId; attach Bearer to every
request; on 401 → try refresh once → retry; on refresh fail → logout.

## Modules & endpoints (what the backend already does)
- **Auth** — signup, login, refresh, logout, me
- **Users** — list, get, update, invite, accept-invite, suspend, roles, site-access grant/revoke, skills
- **Sites** — create, list, get, update   ← NOTE: "Sites" = what docs/ calls "Facilities"
- **Assets** — CRUD, change status, history
- **Work Orders** — CRUD; lifecycle ACTIONS: start / complete / cancel / hold; assign; approve / reject;
  timer start/stop + manual time log; costs; comments; sub-work-orders; link/unlink assets, parts, vendors; history
- **Preventive Maintenance** — create, list, update, toggle active
- **Inventory** — parts CRUD, adjust stock, lowStockOnly filter
- **Analytics** — costs-by-type, costs-over-time, wo-status, asset-status  ← dashboard charts
- **Attachments** — upload/list/delete by ownerType+ownerId
- **Categories · Locations · Vendors** — CRUD (Locations scoped by siteId)

## ⚠️ Spec reconciliation (API wins over docs/)
- "Sites" (API) == "Facilities" (docs). Use **Sites** in code; `siteId` is the facility scope.
- WO status is changed via ACTION endpoints (`/start`, `/complete`, `/hold`, `/cancel`,
  `/approve`, `/reject`) — NOT by PATCHing a status field. Wire the status switcher to these.
- Several DTOs type enums as `object` (priority, workType, status, criticality). The exact allowed
  values are visible in the Swagger UI (`/api/docs`) → read them there and encode as Zod enums.
- WO create uses arrays: assigneeUserIds, assetIds, partIds, vendorIds (many-to-many).

## Codegen (do NOT hand-write the API layer)
Generate the typed client from the live spec so it always matches the backend:
- Tool: **orval** → reads `/api/docs-json` → outputs TanStack Query hooks + Zod schemas.
- Output into `src/lib/api/generated/` (never edit by hand; regenerate on backend change).
- Hand-written code (auth interceptor, token store, base config) lives in `src/lib/api/` around it.
- Add a script: `pnpm gen:api` → re-run orval. Re-run whenever the backend updates.

## Discovered shapes & enums (from live backend verification)

### 1. Authentication (`/api/v1/auth/login`)
- **Login Request**: `POST /api/v1/auth/login { email, password }`
- **Login Response**:
  ```json
  {
    "user": {
      "id": "uuid",
      "tenantId": "uuid",
      "email": "string",
      "firstName": "string",
      "lastName": "string",
      "phone": null,
      "avatarUrl": null,
      "status": "active",
      "siteAccess": [
        {
          "userId": "uuid",
          "siteId": "uuid",
          "roleId": "system-role-admin",
          "site": { "id": "uuid", "name": "Main Site", "timezone": "UTC" }
        }
      ]
    },
    "sites": [{ "id": "uuid", "name": "Main Site", "timezone": "UTC" }],
    "accessToken": "jwt",
    "refreshToken": "jwt"
  }
  ```
- **Refresh Request**: `POST /api/v1/auth/refresh { userId, refreshToken }`
- **Refresh Response**: `{ "accessToken": "jwt", "refreshToken": "jwt" }`

### 2. Work Orders (`/api/v1/work-orders`)
- **List Response**: `{ "data": WorkOrder[], "meta": { "page": 1, "pageSize": 25, "total": 1 } }`
- **Enums Discovered (Backend Verified)**:
  - `priority`: `"none"` | `"low"` | `"medium"` | `"high"` (NO `"critical"` — that's Asset criticality only)
  - `workType`: `"corrective"` | `"preventive"` | `"inspection"` | `"emergency"` | `"other"`
  - `status`: `"open"` | `"in_progress"` | `"on_hold"` | `"complete"` | `"cancelled"` (note: `"complete"`, not `"completed"`)
  - `approvalStatus`: `"not_applicable"` | `"pending"` | `"approved"` | `"rejected"`
- **Key Fields**:
  - `woNumber`: auto-generated sequence (e.g. `"WO-0001"`)
  - `category`: `{ id, name, color } | null`
  - `location`: `{ id, name } | null`
  - `assignees`: `Array<{ userId, user: { id, firstName, lastName } }>`
  - `assets`: `Array<{ assetId, asset: { id, name, assetTag } }>`
  - `creator`: `{ id, firstName, lastName }`
  - `_count`: `{ comments, costs, subWorkOrders }`

### 3. Assets (`/api/v1/assets`)
- **List Response**: `{ "data": Asset[], "meta": { "page": 1, "pageSize": 25, "total": 1 } }`
- **Enums Discovered**:
  - `status`: `"online"` | `"offline"` | `"do_not_track"`
  - `criticality`: `"low"` | `"medium"` | `"high"` (backend validation rejects `"critical"`)
- **Key Fields**:
  - `assetTag`: string identifier (e.g. `"AST-001"`)
  - `qrCodeUrl`: generated barcode/QR path (e.g. `"/uploads/qr-codes/qr-....png"`)
  - `_count`: `{ downtimeLogs: number }`

### 4. Categories (`/api/v1/categories`)
- **List Response**: `Category[]` (direct array)
- **Fields**: `{ id, tenantId, name, iconUrl, description, color, createdAt, updatedAt }`

### 5. Sites / Facilities (`/api/v1/sites`)
- **List Response**: `Site[]` (direct array)
- **Fields**: `{ id, tenantId, name, address, timezone, _count: { userSiteAccess, workOrders, assets } }`

### 6. Vendors (`/api/v1/vendors`)
- **List Response**: `Vendor[]` (direct array, no meta envelope)
- **Fields**: `{ id, tenantId, name, contact, email, phone, createdAt, updatedAt }`
- **Create DTO (`POST /api/v1/vendors`)**: `{ name: string, contact?: string, email?: string, phone?: string }`
- **Update DTO (`PATCH /api/v1/vendors/{id}`)**: `{ name?: string, contact?: string, email?: string, phone?: string }`

### 7. Inventory Parts (`/api/v1/inventory/parts`)
- **List Response**: `Part[]` (direct array, no meta envelope)
- **Query Params**: `lowStockOnly` (`boolean | string`, defaults to false)
- **Fields**: `{ id, tenantId, siteId, name, description, sku, barcode, qrCodeUrl, imageUrl, categoryId, category, unitOfMeasure, costPerUnit, quantityOnHand, minimumQuantity, maximumQuantity, locationIds, locations, vendorIds, createdBy, createdAt, updatedAt }`
- **Create DTO (`POST /api/v1/inventory/parts`)**: `{ name: string, unitOfMeasure: string, costPerUnit: number, quantityOnHand: number, minimumQuantity: number, sku?: string, description?: string, categoryId?: string, locationIds?: string[], vendorIds?: string[] }`
- **Update DTO (`PATCH /api/v1/inventory/parts/{id}`)**: `UpdatePartDto` (partial object)

### 8. Users & Teammates (`/api/v1/users`)
- **List Response**: `{ "data": User[], "meta": { "page": 1, "pageSize": 25, "total": 2 } }` (envelope structure)
- **User Fields**: `{ id, email, firstName, lastName, phone, avatarUrl, status, lastLoginAt, siteAccess: Array<{ userId, siteId, roleId, site: { id, name, timezone }, role: { id, name, isSystemRole } }> }`
- **Statuses Discovered**: `"active"`, `"invited"`, `"suspended"`
- **Roles Endpoint (`GET /api/v1/users/roles`)**: Direct array of system/custom roles:
  - `system-role-admin` ("Admin")
  - `system-role-manager` ("Manager")
  - `system-role-technician` ("Technician")
  - `system-role-requester` ("Requester")
  - `system-role-viewer` ("Viewer")
- **Invite DTO (`POST /api/v1/users/invite`)**:
  - Payload: `{ email: string, firstName: string, lastName: string, roleId: string, siteId: string }`
  - Note: `roleId` and `siteId` are required non-nullable foreign keys for initial UserSiteAccess assignment.
  - Response: `{ user: User, inviteToken: string }` (HTTP 201)

### 9. Preventive Maintenance (`/api/v1/preventive-maintenance`)
- **PM API**: list (`GET /api/v1/preventive-maintenance`), create (`POST`), PATCH update (`PATCH /api/v1/preventive-maintenance/{id}`), PATCH toggle (`PATCH /api/v1/preventive-maintenance/{id}/toggle`), DELETE (`DELETE /api/v1/preventive-maintenance/{id}` — hard delete; generated work orders survive with their plan link cleared).
- **Detail Endpoint (G1)**: `GET /api/v1/preventive-maintenance/{id}` returns the plan plus `lastWorkOrder { id, woNumber, status, createdAt } | null`; 404 if unknown.
- **Upcoming Agenda (G1)**: `GET /api/v1/preventive-maintenance/upcoming?from&to` returns `{ data: [{ planId, title, assetId, assetName, assignee {id, firstName, lastName} | null, priority, at }] }` sorted by `at`; only ACTIVE plans with a next run; range over 90 days -> 400; invalid dates -> 400; at most 100 items per plan and 500 in total.
- **Skip Next Run (G1)**: `POST /api/v1/preventive-maintenance/{id}/skip-next` advances `nextRunAt` to the following occurrence with NO work order and NO `runsCount` change; the result can be null when the schedule ends; 409 when the plan is paused or has no next run. Run-now is NOT available yet; do not build it.
- **Frequency & Interval**: `frequency` = `"daily"` | `"weekly"` | `"monthly"` | `"custom"` (closed enum). `intervalDays` (1–365) is used ONLY for `"custom"`; ignored otherwise.
- **Next Run Semantics**: Create sets `nextRunAt = now + interval`, so the first work order is created at the first run, NOT immediately. Update recomputes `nextRunAt` from `now` when frequency or interval changes on an active plan. Turning a plan back on recomputes it if it had lapsed.
- **Backend Semantics**: daily +1 day, weekly +7 days, monthly +1 calendar month (native `Date.setMonth`: Jan 31 overflows to early March), custom +N days; all in SERVER-LOCAL time (clock changes shift UTC by 1 hour). The scheduler scans about every 15 minutes, so runs happen up to ~15 min after the due time.
- **Generated Work Orders**: title `"[PM] <title>"`, `dueDate` +7 days, priority and asset and assignee copied, `workType` `"preventive"`, linked by `pmId`.
- **List Plan Work Orders**: `GET /api/v1/work-orders?pmId=<uuid>` lists a plan's generated work orders.
- **Flexible Schedule (PM-2A)**:
  - PM plans accept `schedule` {unit: hour|day|week|month|year, interval (hour 1-720, day 1-365, week 1-52, month 1-24, year 1-10), byWeekday? [MO..SU] (week only), monthlyMode? sameDay|lastDay (month only), startAt (ISO instant), timezone? (IANA; default: the site's), endsAt?, maxRuns? 1-1000}, plus `dueInHours` (1-8760, default 168) and `skipIfOpen` (boolean).
  - A `schedule` supersedes `frequency`/`intervalDays`; `schedule: null` represents a legacy plan (old rules unchanged).
  - Every occurrence is computed from `startAt` (no drift); day/week/month/year steps are calendar steps in the plan's timezone (the local clock time survives clock changes); hour steps are exact elapsed hours; monthly sameDay clamps short months (Jan 31 -> Feb 28 -> Mar 31); missed runs are SKIPPED (no flood); the scan runs about every 15 min.
  - Preview endpoint: `POST /api/v1/preventive-maintenance/preview` with `{ schedule, count 1-20, from? }` returns `{ occurrences: ISO[] }` (computed by the server; no persistence).
  - List rows include `schedule`, `dueInHours`, `skipIfOpen`, `runsCount`.



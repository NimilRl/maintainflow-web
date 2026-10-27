# Maintenance Plans — API Specification

### List Maintenance Plans
- **Method & path:** `GET /api/v1/preventive-maintenance`
- **Purpose:** Retrieves all preventive maintenance plans for the active site, including cadence schedules, next run dates, and assigned technicians.
- **Auth / role:** Bearer token; `owner`, `admin`, `manager`, `technician`, `viewer`.
- **Used by screens:** Preventive Maintenance Directory (`/(tabs)/work/plans`).

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| header | `Authorization` | string | yes | `Bearer <token>` | `Bearer eyJhbGci...` |
| header | `X-Site-Id` | uuid | no | Scoped site UUID | `a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d` |
| query | `isActive` | boolean | no | Filter active/paused plans | `true` |
| query | `assetId` | uuid | no | Filter by equipment asset | `"b1a2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d"` |

**Output — success (HTTP 200)**
```json
[
  {
    "id": "pm1a2b3c-d4e5-f6a7-b8c9-d0e1f2a3b4c5",
    "siteId": "a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d",
    "title": "Quarterly HVAC Chiller Lubrication & Filter Replacement",
    "description": "Replace intake filters, lubricate compressor bearings, check refrigerant levels.",
    "priority": "medium",
    "assetId": "b1a2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d",
    "assignedToUserId": "u1a2b3c4-d5e6-7f8a-9b0c-1d2e3f4a5b6c",
    "isActive": true,
    "lastRunAt": "2026-07-01T08:00:00.000Z",
    "nextRunAt": "2026-10-01T08:00:00.000Z",
    "dueInHours": 168,
    "skipIfOpen": true,
    "runsCount": 14,
    "schedule": {
      "unit": "month",
      "interval": 3,
      "monthlyMode": "sameDay",
      "startAt": "2026-01-01T08:00:00.000Z"
    },
    "asset": {
      "id": "b1a2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d",
      "name": "Chiller Unit #1",
      "assetTag": "HVAC-CH-01"
    },
    "assignee": {
      "id": "u1a2b3c4-d5e6-7f8a-9b0c-1d2e3f4a5b6c",
      "firstName": "Alex",
      "lastName": "Vance"
    }
  }
]
```
| Field | Type | Nullable | Notes |
|---|---|---|---|
| `id` | uuid | no | PM Plan UUID |
| `title` | string | no | Procedure title (1–255 chars) |
| `priority` | enum | no | `"none"`, `"low"`, `"medium"`, `"high"` |
| `isActive` | boolean | no | Active/paused status |
| `nextRunAt` | ISO 8601 | yes | Projected next execution timestamp |
| `schedule` | object | no | Recurrence parameters |

**Errors**
| HTTP status | When | Response body shape |
|---|---|---|
| 401 | Unauthorized | `{ "statusCode": 401, "message": "Unauthorized" }` |

**Side effects:** None.
**Mobile notes:** Stale time: 60 seconds.

---

### Create Maintenance Plan
- **Method & path:** `POST /api/v1/preventive-maintenance`
- **Purpose:** Creates a new recurring maintenance plan with flexible cadence rules.
- **Auth / role:** Bearer token; `owner`, `admin`, `manager`.
- **Used by screens:** PM Schedule Builder Sheet (`/work/plans/builder`).

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| body | `title` | string | yes | 1–255 characters | `"Monthly Emergency Generator Test"` |
| body | `schedule` | object | yes | Recurrence rule object | `{ "unit": "month", "interval": 1, "startAt": "2026-11-01T09:00:00.000Z" }` |
| body | `priority` | enum | no | `"none"`, `"low"`, `"medium"`, `"high"` | `"high"` |
| body | `assetId` | uuid | no | Target equipment UUID | `"b1a2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d"` |
| body | `assignedToUserId` | uuid | no | Target technician UUID | `"u1a2b3c4-d5e6-7f8a-9b0c-1d2e3f4a5b6c"` |
| body | `dueInHours` | number | no | 1–8760 (default 168) | `72` |
| body | `skipIfOpen` | boolean | no | Defaults to true | `true` |

**Output — success (HTTP 201)**
Returns created `MaintenancePlan` object.

---

### Toggle Plan Active State
- **Method & path:** `PATCH /api/v1/preventive-maintenance/{id}/toggle`
- **Purpose:** Flips `isActive` between true and false. Deactivated plans do not generate work orders.
- **Auth / role:** Bearer token; `owner`, `admin`, `manager`.
- **Used by screens:** Preventive Maintenance Directory (`/(tabs)/work/plans`).

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| path | `id` | uuid | yes | Plan UUID | `"pm1a2b3c-d4e5-f6a7-b8c9-d0e1f2a3b4c5"` |

**Output — success (HTTP 200)**
```json
{
  "id": "pm1a2b3c-d4e5-f6a7-b8c9-d0e1f2a3b4c5",
  "isActive": false,
  "updatedAt": "2026-10-15T18:30:00.000Z"
}
```

---

### Skip Next Occurrence
- **Method & path:** `POST /api/v1/preventive-maintenance/{id}/skip`
- **Purpose:** Advances the `nextRunAt` timestamp to the subsequent scheduled cycle without generating a work order.
- **Auth / role:** Bearer token; `owner`, `admin`, `manager`.
- **Used by screens:** Plan Detail & Execution History (`/work/plans/[id]`).

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| path | `id` | uuid | yes | Plan UUID | `"pm1a2b3c-d4e5-f6a7-b8c9-d0e1f2a3b4c5"` |

**Output — success (HTTP 200)**
```json
{
  "id": "pm1a2b3c-d4e5-f6a7-b8c9-d0e1f2a3b4c5",
  "skippedOccurrence": "2026-10-01T08:00:00.000Z",
  "nextRunAt": "2027-01-01T08:00:00.000Z"
}
```

---

### Run Now (Generate Work Order Immediately)
- **Method & path:** `POST /api/v1/preventive-maintenance/{id}/run-now`
- **Purpose:** Spawns a work order immediately based on this PM template without altering the scheduled cadence.
- **Auth / role:** Bearer token; `owner`, `admin`, `manager`.
- **Used by screens:** Directory card action, Plan Detail (`/work/plans/[id]`).

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| path | `id` | uuid | yes | Plan UUID | `"pm1a2b3c-d4e5-f6a7-b8c9-d0e1f2a3b4c5"` |

**Output — success (HTTP 201)**
```json
{
  "workOrderId": "w9a8b7c6-d5e4-3f2a-1b0c-d1e2f3a4b5c6",
  "workOrderTitle": "Quarterly HVAC Chiller Lubrication & Filter Replacement",
  "status": "open",
  "generatedAt": "2026-10-15T19:00:00.000Z"
}
```

**Errors**
| HTTP status | When | Response body shape |
|---|---|---|
| 409 | Plan is paused (`PM_PLAN_PAUSED`) | `{ "statusCode": 409, "message": "Cannot run paused PM plan" }` |
| 409 | Previous WO still open (`PM_RUN_NOW_OPEN_WORK_ORDER`) | `{ "statusCode": 409, "message": "An open work order already exists for this plan" }` |
| 409 | Executed too soon (`PM_RUN_NOW_TOO_SOON`) | `{ "statusCode": 409, "message": "Work order was generated too recently" }` |

---

### Delete Maintenance Plan
- **Method & path:** `DELETE /api/v1/preventive-maintenance/{id}`
- **Purpose:** Permanently deletes the PM schedule. Previously generated work orders are preserved.
- **Auth / role:** Bearer token; `owner`, `admin`, `manager`.
- **Used by screens:** Plan Detail (`/work/plans/[id]`).

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| path | `id` | uuid | yes | Plan UUID | `"pm1a2b3c-d4e5-f6a7-b8c9-d0e1f2a3b4c5"` |

**Output — success (HTTP 204)**
Empty body.

---

## Shared types & enums

```typescript
export interface PmScheduleDto {
  unit: "hour" | "day" | "week" | "month" | "year";
  interval: number;
  byWeekday?: Array<"MO" | "TU" | "WE" | "TH" | "FR" | "SA" | "SU">;
  monthlyMode?: "sameDay" | "lastDay";
  startAt: string;
}

export type PmPriority = "none" | "low" | "medium" | "high";
```

## Status/state transitions
- `isActive = true` (Active / Armed) ↔ `isActive = false` (Paused) via `PATCH /toggle`.
- Next run trigger advances upon work order generation or manual `skip`.

## Open questions
- `UNKNOWN — needs confirmation`: Can technicians without manager roles be granted permission to trigger `run-now` in emergency field situations?

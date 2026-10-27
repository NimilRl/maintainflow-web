# Analytics — API Specification

### Get Costs By Type
- **Method & path:** `GET /api/v1/analytics/costs-by-type`
- **Purpose:** Aggregates `totalCost` across all work-order cost entries for the active site, grouped by `costType` (labor, parts, contractor, other).
- **Auth / role:** Bearer token; `owner`, `admin`, `manager`, `viewer` (site context header `X-Site-Id` optional/scoped).
- **Used by screens:** Analytics Pulse Overview (`/(tabs)/insights`), Cost & Financial Detail Screen (`/insights/costs`).

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| header | `Authorization` | string | yes | `Bearer <token>` | `Bearer eyJhbG...` |
| header | `X-Site-Id` | uuid | no | Valid site UUID | `a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d` |

**Output — success (HTTP 200)**
```json
[
  {
    "type": "labor",
    "total": 14250.5
  },
  {
    "type": "parts",
    "total": 8920.0
  },
  {
    "type": "other",
    "total": 1200.0
  }
]
```
| Field | Type | Nullable | Notes (enum values, units, date format) |
|---|---|---|---|
| `type` | string | no | Category type: `"labor"`, `"parts"`, `"other"`, `"contractor"` |
| `total` | number | no | Total currency sum in USD (float) |

**Pagination / sorting / filtering:** Not paginated. Returns grouped aggregation array.

**Errors**
| HTTP status | When | Response body shape |
|---|---|---|
| 401 | Missing or expired auth token | `{ "statusCode": 401, "message": "Unauthorized" }` |
| 403 | Role unauthorized (technician/requester) | `{ "statusCode": 403, "message": "Forbidden resource" }` |
| 500 | Internal server error | `{ "statusCode": 500, "message": "Internal server error" }` |

**Side effects:** None (read-only query).
**Mobile notes:** Retry-safe (idempotent). Stale time: 5 minutes. Cache time: 24 hours. Offline-queueable: No (read-only).

---

### Get Costs Over Time
- **Method & path:** `GET /api/v1/analytics/costs-over-time`
- **Purpose:** Returns aggregate maintenance expenditures grouped by calendar month (`YYYY-MM`) for trend tracking.
- **Auth / role:** Bearer token; `owner`, `admin`, `manager`, `viewer`.
- **Used by screens:** Analytics Pulse Overview (`/(tabs)/insights`), Cost & Financial Detail Screen (`/insights/costs`).

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| header | `Authorization` | string | yes | `Bearer <token>` | `Bearer eyJhbG...` |
| header | `X-Site-Id` | uuid | no | Valid site UUID | `a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d` |

**Output — success (HTTP 200)**
```json
[
  {
    "month": "2026-05",
    "total": 4320.0
  },
  {
    "month": "2026-06",
    "total": 6150.75
  },
  {
    "month": "2026-07",
    "total": 5200.0
  }
]
```
| Field | Type | Nullable | Notes (enum values, units, date format) |
|---|---|---|---|
| `month` | string | no | Format: `YYYY-MM` |
| `total` | number | no | Total expenditure sum for month in USD |

**Pagination / sorting / filtering:** Chronological order ascending.

**Errors**
| HTTP status | When | Response body shape |
|---|---|---|
| 401 | Missing or invalid Bearer token | `{ "statusCode": 401, "message": "Unauthorized" }` |
| 403 | Forbidden | `{ "statusCode": 403, "message": "Forbidden resource" }` |
| 500 | Server error | `{ "statusCode": 500, "message": "Internal server error" }` |

**Side effects:** None.
**Mobile notes:** Cache strategy: TanStack Query `staleTime: 5 * 60 * 1000`. Offline-queueable: No.

---

### Get Work Order Status Distribution
- **Method & path:** `GET /api/v1/analytics/wo-status`
- **Purpose:** Returns count of work orders grouped by status (`open`, `in_progress`, `on_hold`, `complete`, `cancelled`).
- **Auth / role:** Bearer token; `owner`, `admin`, `manager`, `viewer`.
- **Used by screens:** Analytics Pulse Overview (`/(tabs)/insights`).

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| header | `Authorization` | string | yes | `Bearer <token>` | `Bearer eyJhbG...` |
| header | `X-Site-Id` | uuid | no | Valid site UUID | `a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d` |

**Output — success (HTTP 200)**
```json
[
  {
    "status": "open",
    "count": 12
  },
  {
    "status": "in_progress",
    "count": 7
  },
  {
    "status": "on_hold",
    "count": 3
  },
  {
    "status": "complete",
    "count": 48
  },
  {
    "status": "cancelled",
    "count": 2
  }
]
```
| Field | Type | Nullable | Notes (enum values, units, date format) |
|---|---|---|---|
| `status` | string | no | Allowed values: `"open"`, `"in_progress"`, `"on_hold"`, `"complete"`, `"cancelled"` |
| `count` | number | no | Non-negative integer count |

**Pagination / sorting / filtering:** Not paginated.

**Errors**
| HTTP status | When | Response body shape |
|---|---|---|
| 401 | Missing token | `{ "statusCode": 401, "message": "Unauthorized" }` |
| 403 | Forbidden role | `{ "statusCode": 403, "message": "Forbidden resource" }` |

**Side effects:** None.
**Mobile notes:** Retry-safe: Yes. Stale time: 60 seconds (status distribution is real-time operational data).

---

### Get Asset Status Distribution
- **Method & path:** `GET /api/v1/analytics/asset-status`
- **Purpose:** Returns counts of assets categorized by their operational state (`online`, `offline_planned`, `offline_unplanned`, `decommissioned`).
- **Auth / role:** Bearer token; `owner`, `admin`, `manager`, `viewer`.
- **Used by screens:** Analytics Pulse Overview (`/(tabs)/insights`), Reliability & Asset Health (`/insights/reliability`).

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| header | `Authorization` | string | yes | `Bearer <token>` | `Bearer eyJhbG...` |
| header | `X-Site-Id` | uuid | no | Valid site UUID | `a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d` |

**Output — success (HTTP 200)**
```json
[
  {
    "status": "online",
    "count": 64
  },
  {
    "status": "offline_planned",
    "count": 2
  },
  {
    "status": "offline_unplanned",
    "count": 3
  },
  {
    "status": "decommissioned",
    "count": 5
  }
]
```
| Field | Type | Nullable | Notes (enum values, units, date format) |
|---|---|---|---|
| `status` | string | no | Allowed values: `"online"`, `"offline_planned"`, `"offline_unplanned"`, `"decommissioned"` |
| `count` | number | no | Non-negative integer count |

**Pagination / sorting / filtering:** Not paginated.

**Errors**
| HTTP status | When | Response body shape |
|---|---|---|
| 401 | Missing token | `{ "statusCode": 401, "message": "Unauthorized" }` |
| 403 | Insufficient permission | `{ "statusCode": 403, "message": "Forbidden" }` |

**Side effects:** None.
**Mobile notes:** Retry-safe: Yes. Stale time: 2 minutes.

---

### Get KPI Summary
- **Method & path:** `GET /api/v1/analytics/kpis`
- **Purpose:** Fetches comprehensive KPI summary including MTBF, MTTR, PM compliance rate, and open work orders count.
- **Auth / role:** Bearer token; `owner`, `admin`, `manager`.
- **Used by screens:** Analytics Pulse Overview (`/(tabs)/insights`).

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| query | `startDate` | ISO 8601 string | no | Date format `YYYY-MM-DD` | `2026-01-01` |
| query | `endDate` | ISO 8601 string | no | Date format `YYYY-MM-DD` | `2026-10-15` |
| header | `X-Site-Id` | uuid | no | Target site UUID | `a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d` |

**Output — success (HTTP 200)**
```json
{
  "totalWorkOrders": 120,
  "completedWorkOrders": 102,
  "pmComplianceRate": 91.5,
  "mttrHours": 4.2,
  "mtbfHours": 184.6,
  "totalSpend": 24370.5
}
```
| Field | Type | Nullable | Notes (enum values, units, date format) |
|---|---|---|---|
| `totalWorkOrders` | number | no | Total work orders in period |
| `completedWorkOrders` | number | no | Completed work orders count |
| `pmComplianceRate` | number | no | Percentage 0–100 |
| `mttrHours` | number | yes | Mean time to repair in operating hours |
| `mtbfHours` | number | yes | Mean time between failures in operating hours |
| `totalSpend` | number | no | Total currency spend |

**Errors**
| HTTP status | When | Response body shape |
|---|---|---|
| 400 | Invalid date query | `{ "statusCode": 400, "message": "Invalid date range" }` |
| 401 | Unauthorized | `{ "statusCode": 401, "message": "Unauthorized" }` |

**Side effects:** None.
**Mobile notes:** Cached for 5 minutes.

---

### Get MTTR / MTBF Metrics
- **Method & path:** `GET /api/v1/analytics/mttr-mtbf`
- **Purpose:** Mean Time to Repair (MTTR) and Mean Time Between Failures (MTBF) calculations grouped by asset or asset-category.
- **Auth / role:** Bearer token; `owner`, `admin`, `manager`.
- **Used by screens:** Reliability & Asset Health (`/insights/reliability`).

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| query | `assetId` | uuid | no | Filter to single asset | `b2c3d4e5-f6a7-8b9c-0d1e-2f3a4b5c6d7e` |
| query | `startDate` | ISO 8601 | no | Start date | `2026-01-01` |
| query | `endDate` | ISO 8601 | no | End date | `2026-10-01` |

**Output — success (HTTP 200)**
```json
{
  "mttrHours": 3.8,
  "mtbfHours": 240.2,
  "failureCount": 6,
  "totalOperatingHours": 1441.2
}
```
| Field | Type | Nullable | Notes |
|---|---|---|---|
| `mttrHours` | number | yes | Decimal hours |
| `mtbfHours` | number | yes | Decimal hours |
| `failureCount` | number | no | Total corrective downtime events |
| `totalOperatingHours` | number | no | Total monitored runtime hours |

---

### Get PM Compliance
- **Method & path:** `GET /api/v1/analytics/pm-compliance`
- **Purpose:** Aggregates scheduled vs completed vs on-time PM work orders over the observation window.
- **Auth / role:** Bearer token; `owner`, `admin`, `manager`.
- **Used by screens:** Analytics Pulse Overview (`/(tabs)/insights`).

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| query | `startDate` | ISO 8601 | no | `YYYY-MM-DD` | `2026-09-01` |
| query | `endDate` | ISO 8601 | no | `YYYY-MM-DD` | `2026-10-01` |

**Output — success (HTTP 200)**
```json
{
  "scheduledCount": 40,
  "completedCount": 38,
  "completedOnTimeCount": 35,
  "complianceRate": 87.5
}
```
| Field | Type | Nullable | Notes |
|---|---|---|---|
| `scheduledCount` | number | no | Total PMs due |
| `completedCount` | number | no | Completed PMs |
| `completedOnTimeCount` | number | no | Completed before due date |
| `complianceRate` | number | no | `completedOnTimeCount / scheduledCount * 100` |

---

### Get Asset Cost Roll-up
- **Method & path:** `GET /api/v1/analytics/asset-costs`
- **Purpose:** Rolls up total cost of ownership per asset (parts, labor, external contractor).
- **Auth / role:** Bearer token; `owner`, `admin`, `manager`.
- **Used by screens:** Cost & Financial Detail Screen (`/insights/costs`).

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| query | `limit` | number | no | Number of assets to return (default 10) | `10` |
| query | `sortBy` | string | no | `"totalCost"`, `"partsCost"`, `"laborCost"` | `"totalCost"` |

**Output — success (HTTP 200)**
```json
[
  {
    "assetId": "b2c3d4e5-f6a7-8b9c-0d1e-2f3a4b5c6d7e",
    "assetName": "Centrifugal Pump #2",
    "partsCost": 3200.0,
    "laborCost": 1800.0,
    "totalCost": 5000.0
  }
]
```
| Field | Type | Nullable | Notes |
|---|---|---|---|
| `assetId` | uuid | no | Asset UUID |
| `assetName` | string | no | Asset title |
| `partsCost` | number | no | Spare parts spend |
| `laborCost` | number | no | Technician logged hours * hourly rate |
| `totalCost` | number | no | Total expenditure |

---

## Shared types & enums

```typescript
export type CostCategoryType = "labor" | "parts" | "other" | "contractor" | string;

export type WorkOrderStatusType =
  | "open"
  | "in_progress"
  | "on_hold"
  | "complete"
  | "cancelled"
  | string;

export type AssetStatusType =
  | "online"
  | "offline_planned"
  | "offline_unplanned"
  | "decommissioned"
  | string;
```

## Status/state transitions
Analytics is a pure aggregation and reporting domain. There are no state transitions triggered directly by analytics endpoints.

## Open questions
- `UNKNOWN — needs confirmation`: Are custom date range query parameters supported on all 4 base endpoints (`costs-by-type`, `costs-over-time`, `wo-status`, `asset-status`) or only on the advanced endpoints (`kpis`, `mttr-mtbf`, `pm-compliance`)?
- `UNKNOWN — needs confirmation`: Can technicians view localized personal performance statistics (e.g. personal hours logged) or is the entire `/api/v1/analytics` suite guarded with `roles: ['owner', 'admin', 'manager']`?

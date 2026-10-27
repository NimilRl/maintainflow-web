# Reports — API Specification

### Executive maintenance KPIs report
- **Method & path:** `GET /api/v1/reports/kpis`
- **Purpose:** Aggregates executive maintenance performance metrics (MTTR, MTBF, availability percentage, PM compliance rate, fleet downtime, maintenance spend) over a specified date range and site. Supports interval trends and CSV export.
- **Auth / role:** Bearer token required. Allowed roles: `ADMIN`, `SUPER_ADMIN`, `PLANT_MANAGER`, `MAINTENANCE_MANAGER`.
- **Used by screens:** `/(tabs)/reports`

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| query | `startDate` | string (ISO 8601) | no | Valid ISO 8601 date string | `"2026-01-01T00:00:00Z"` |
| query | `endDate` | string (ISO 8601) | no | Valid ISO 8601 date string | `"2026-01-31T23:59:59Z"` |
| query | `siteId` | string (uuid) | no | Valid Site UUID | `"c7a1024e-4b6d-472e-9d2c-c5188f612089"` |
| query | `groupBy` | enum | no | `day`, `week`, `month`, `asset`, `category` | `"month"` |
| query | `format` | enum | no | `json`, `csv` | `"json"` |
| header | `X-Site-Id` | string (uuid) | no | Active site UUID | `"c7a1024e-4b6d-472e-9d2c-c5188f612089"` |

**Output — success (HTTP 200)**
```json
{
  "summary": {
    "mttrHours": 2.4,
    "mtbfHours": 340.5,
    "availabilityPercent": 99.3,
    "pmCompliancePercent": 92.5,
    "totalDowntimeHours": 18.2,
    "downtimeIncidentsCount": 8,
    "totalMaintenanceCost": 42150.00,
    "totalWorkOrders": 120,
    "completedWorkOrders": 112
  },
  "intervals": [
    {
      "period": "2026-01",
      "mttrHours": 2.2,
      "mtbfHours": 355.0,
      "availabilityPercent": 99.4,
      "pmCompliancePercent": 94.0,
      "totalDowntimeHours": 8.0,
      "totalMaintenanceCost": 21000.00,
      "workOrdersCount": 60
    }
  ]
}
```
| Field | Type | Nullable | Notes (enum values, units, date format) |
|---|---|---|---|
| `summary.mttrHours` | number | no | Mean Time To Repair (hours) |
| `summary.mtbfHours` | number | no | Mean Time Between Failures (hours) |
| `summary.availabilityPercent` | number | no | Fleet availability percentage (0–100) |
| `summary.pmCompliancePercent` | number | no | On-time PM compliance percentage |
| `summary.totalDowntimeHours` | number | no | Total cumulative fleet downtime hours |
| `summary.downtimeIncidentsCount` | number | no | Total count of failure downtime events |
| `summary.totalMaintenanceCost` | number | no | Currency total for labor + parts |
| `summary.totalWorkOrders` | number | no | Total work orders in period |
| `summary.completedWorkOrders` | number | no | Completed work orders count |
| `intervals` | array | no | Historical intervals matching groupBy dimension |

**Pagination / sorting / filtering:** Filtered via `startDate`, `endDate`, `siteId`. Trend intervals grouped via `groupBy`.

**Errors**
| HTTP status | When | Response body shape |
|---|---|---|
| `400` | Invalid date range or unrecognized query params | `{ "statusCode": 400, "message": "startDate must be before endDate", "error": "Bad Request" }` |
| `401` | Missing or expired token | `{ "statusCode": 401, "message": "Unauthorized" }` |
| `403` | User lacks reporting permissions | `{ "statusCode": 403, "message": "Forbidden resource" }` |

**Side effects:** None (read-only query).
**Mobile notes:** Cache with 5-minute stale time. For `format=csv`, binary/text stream is saved to device cache via `expo-file-system` and shared via `expo-sharing`.

---

### Preventive maintenance compliance report
- **Method & path:** `GET /api/v1/reports/pm-compliance`
- **Purpose:** Calculates PM schedule on-time execution vs overdue rates across sites and individual preventive maintenance plans.
- **Auth / role:** Bearer token required. Allowed roles: `ADMIN`, `SUPER_ADMIN`, `PLANT_MANAGER`, `MAINTENANCE_MANAGER`.
- **Used by screens:** `/(tabs)/reports/pm-compliance`

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| query | `startDate` | string (ISO 8601) | no | Valid ISO 8601 date | `"2026-01-01T00:00:00Z"` |
| query | `endDate` | string (ISO 8601) | no | Valid ISO 8601 date | `"2026-01-31T23:59:59Z"` |
| query | `siteId` | string (uuid) | no | Valid site UUID | `"c7a1024e-4b6d-472e-9d2c-c5188f612089"` |
| query | `format` | enum | no | `json`, `csv` | `"json"` |

**Output — success (HTTP 200)**
```json
{
  "summary": {
    "complianceRate": 91.8,
    "scheduledCount": 49,
    "completedCount": 45,
    "completedOnTimeCount": 42,
    "overdueCount": 4
  },
  "byPeriod": [],
  "bySchedule": [
    {
      "scheduleId": "sch-001",
      "scheduleName": "Monthly Conveyor Inspection",
      "complianceRate": 100.0,
      "scheduledCount": 12,
      "completedCount": 12
    }
  ]
}
```
| Field | Type | Nullable | Notes |
|---|---|---|---|
| `summary.complianceRate` | number | no | Percentage completed on time |
| `summary.scheduledCount` | number | no | Total PMs scheduled |
| `summary.completedCount` | number | no | Total completed |
| `summary.completedOnTimeCount` | number | no | Completed before deadline |
| `summary.overdueCount` | number | no | Total overdue or completed late |
| `bySchedule` | array | no | Schedule-level breakdown |

**Errors**
| HTTP status | When | Response body shape |
|---|---|---|
| `400` | Bad parameters | `{ "statusCode": 400, "message": "Bad Request" }` |
| `401` | Unauthorized | `{ "statusCode": 401, "message": "Unauthorized" }` |

**Side effects:** None.
**Mobile notes:** Offline-cached for 5 minutes.

---

### Technician productivity and labor report
- **Method & path:** `GET /api/v1/reports/technician-productivity`
- **Purpose:** Aggregates technician labor hours, completed work orders, and on-time completion rates for workforce planning.
- **Auth / role:** Bearer token required. Allowed roles: `ADMIN`, `SUPER_ADMIN`, `PLANT_MANAGER`, `MAINTENANCE_MANAGER`.
- **Used by screens:** `/(tabs)/reports/tech-productivity`

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| query | `startDate` | string (ISO 8601) | no | Valid ISO 8601 date | `"2026-01-01T00:00:00Z"` |
| query | `endDate` | string (ISO 8601) | no | Valid ISO 8601 date | `"2026-01-31T23:59:59Z"` |
| query | `siteId` | string (uuid) | no | Valid site UUID | `"c7a1024e-4b6d-472e-9d2c-c5188f612089"` |
| query | `format` | enum | no | `json`, `csv` | `"json"` |

**Output — success (HTTP 200)**
```json
{
  "summary": {
    "fleetOnTimeRate": 88.5,
    "totalTechnicians": 14,
    "totalHoursLogged": 512.5,
    "totalWorkOrdersCompleted": 164,
    "fleetAvgCompletionHours": 3.1
  },
  "technicians": [
    {
      "technicianId": "tech-01",
      "technicianName": "Carlos Mendoza",
      "workOrdersCompleted": 28,
      "hoursLogged": 84.0,
      "onTimeRate": 96.4
    }
  ]
}
```
| Field | Type | Nullable | Notes |
|---|---|---|---|
| `summary.fleetOnTimeRate` | number | no | Average on-time rate across team |
| `summary.totalTechnicians` | number | no | Active technician headcount |
| `summary.totalHoursLogged` | number | no | Total labor hours |
| `summary.totalWorkOrdersCompleted` | number | no | Total work orders closed |
| `summary.fleetAvgCompletionHours` | number | no | Average duration per work order |
| `technicians` | array | no | Per-technician metrics breakdown |

**Errors**
| HTTP status | When | Response body shape |
|---|---|---|
| `400` | Bad parameters | `{ "statusCode": 400, "message": "Bad Request" }` |
| `401` | Unauthorized | `{ "statusCode": 401, "message": "Unauthorized" }` |

**Side effects:** None.
**Mobile notes:** Fast TanStack Query stale time (5 min).

---

### Maintenance cost summary report
- **Method & path:** `GET /api/v1/reports/cost-summary`
- **Purpose:** Aggregates total maintenance costs across labor, parts, external contractors, and downtime impacts. Supports grouping by asset, category, or time interval, and includes CSV export.
- **Auth / role:** Bearer token required. Allowed roles: `ADMIN`, `SUPER_ADMIN`, `PLANT_MANAGER`, `MAINTENANCE_MANAGER`.
- **Used by screens:** `/(tabs)/reports/cost-summary`

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| query | `startDate` | string (ISO 8601) | no | Valid ISO 8601 date | `"2026-01-01T00:00:00Z"` |
| query | `endDate` | string (ISO 8601) | no | Valid ISO 8601 date | `"2026-01-31T23:59:59Z"` |
| query | `siteId` | string (uuid) | no | Valid site UUID | `"c7a1024e-4b6d-472e-9d2c-c5188f612089"` |
| query | `groupBy` | enum | no | `asset`, `category`, `day`, `week`, `month` | `"category"` |
| query | `format` | enum | no | `json`, `csv` | `"json"` |

**Output — success (HTTP 200)**
```json
{
  "summary": {
    "grandTotalCost": 64800.00,
    "totalLaborCost": 32000.00,
    "totalPartsCost": 22400.00,
    "totalDowntimeCost": 8000.00,
    "totalOtherCost": 2400.00
  },
  "items": [
    {
      "label": "Packaging Line 1",
      "totalCost": 18200.00,
      "laborCost": 9000.00,
      "partsCost": 7200.00,
      "percentage": 28.1
    }
  ]
}
```
| Field | Type | Nullable | Notes |
|---|---|---|---|
| `summary.grandTotalCost` | number | no | Total currency expenditure |
| `summary.totalLaborCost` | number | no | Internal technician & contractor labor |
| `summary.totalPartsCost` | number | no | Consumed spare parts cost |
| `summary.totalDowntimeCost` | number | no | Production interruption estimated cost |
| `summary.totalOtherCost` | number | no | Miscellaneous overhead / shipping |
| `items` | array | no | Itemized breakdown by grouped dimension |

**Errors**
| HTTP status | When | Response body shape |
|---|---|---|
| `400` | Bad parameters | `{ "statusCode": 400, "message": "Bad Request" }` |
| `401` | Unauthorized | `{ "statusCode": 401, "message": "Unauthorized" }` |

**Side effects:** None.
**Mobile notes:** Supports export directly to CSV file.

---

## Shared types & enums

### ReportsControllerGetKpisGroupBy
```typescript
export type ReportsControllerGetKpisGroupBy = 'day' | 'week' | 'month' | 'asset' | 'category';
```

### ReportsControllerGetKpisFormat
```typescript
export type ReportsControllerGetKpisFormat = 'json' | 'csv';
```

---

## Status/state transitions
- Reporting is analytical and read-only. No status transitions exist for reports.

---

## Open questions
- `UNKNOWN — needs confirmation`: What default date range should mobile load on startup (Last 30 days vs Current Month)?
- `UNKNOWN — needs confirmation`: Does mobile have permission to view technician hourly cost rates or are rates redacted for non-admin users?

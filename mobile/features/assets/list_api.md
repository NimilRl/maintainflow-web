# Assets — API Specification

### List Assets
- **Method & path:** `GET /api/v1/assets`
- **Purpose:** Returns paginated list of assets for the active tenant and site, supporting filtering by status, criticality, category, and text search.
- **Auth / role:** Bearer token; `owner`, `admin`, `manager`, `technician`, `viewer`.
- **Used by screens:** Asset Directory & Filter List (`/(tabs)/equipment/assets`).

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| header | `Authorization` | string | yes | `Bearer <token>` | `Bearer eyJhbGci...` |
| header | `X-Site-Id` | uuid | no | Site scope | `a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d` |
| query | `page` | number | no | Min 1 (default 1) | `1` |
| query | `limit` | number | no | Min 1, Max 100 (default 20) | `20` |
| query | `search` | string | no | Free text search on name/tag/model | `"Chiller"` |
| query | `status` | string | no | `"online"`, `"offline_planned"`, `"offline_unplanned"`, `"decommissioned"` | `"online"` |
| query | `criticality` | string | no | `"low"`, `"medium"`, `"high"` | `"high"` |
| query | `locationId` | uuid | no | Filter to specific facility node | `e1f2a3b4-c5d6-7e8f-9a0b-1c2d3e4f5a6b` |

**Output — success (HTTP 200)**
```json
{
  "data": [
    {
      "id": "b1a2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d",
      "tenantId": "e0a1b2c3-d4e5-f6a7-b8c9-d0e1f2a3b4c5",
      "siteId": "a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d",
      "parentAssetId": null,
      "name": "Chiller Unit #1",
      "assetTag": "HVAC-CH-01",
      "category": "HVAC",
      "locationId": "e1f2a3b4-c5d6-7e8f-9a0b-1c2d3e4f5a6b",
      "model": "30XA-400",
      "serialNumber": "SN-8492048",
      "manufacturer": "Carrier",
      "purchaseDate": "2024-03-15T00:00:00.000Z",
      "purchaseCost": 48500.0,
      "status": "online",
      "criticality": "high",
      "qrCodeUrl": "https://api.maintainflow.com/qr/HVAC-CH-01.png",
      "createdBy": "u1a2b3c4-d5e6-7f8a-9b0c-1d2e3f4a5b6c",
      "createdAt": "2024-03-15T10:00:00.000Z",
      "updatedAt": "2026-10-15T08:30:00.000Z",
      "location": {
        "id": "e1f2a3b4-c5d6-7e8f-9a0b-1c2d3e4f5a6b",
        "name": "Central Utility Plant"
      }
    }
  ],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 68,
    "totalPages": 4
  }
}
```
| Field | Type | Nullable | Notes |
|---|---|---|---|
| `data` | array | no | Array of Asset objects |
| `data[].id` | uuid | no | Asset UUID |
| `data[].name` | string | no | Display name |
| `data[].assetTag` | string | no | Unique barcode/tag identifier |
| `data[].status` | enum | no | `"online"`, `"offline_planned"`, `"offline_unplanned"`, `"decommissioned"` |
| `data[].criticality` | enum | no | `"low"`, `"medium"`, `"high"` |
| `meta.total` | number | no | Total matching records |

**Pagination / sorting / filtering:** Page-based pagination via `page` and `limit`. Default sort by `name ASC`.

**Errors**
| HTTP status | When | Response body shape |
|---|---|---|
| 401 | Missing or invalid auth Bearer token | `{ "statusCode": 401, "message": "Unauthorized" }` |
| 403 | Forbidden access | `{ "statusCode": 403, "message": "Forbidden resource" }` |

**Side effects:** None.
**Mobile notes:** Cache key: `['/api/v1/assets', { page, limit, search, status, criticality }]`. Stale time: 60s.

---

### Get Single Asset Profile
- **Method & path:** `GET /api/v1/assets/{id}`
- **Purpose:** Fetches complete details for a single asset, including specs, active downtime summary, and location.
- **Auth / role:** Bearer token; `owner`, `admin`, `manager`, `technician`, `viewer`.
- **Used by screens:** Asset Profile & Detail Screen (`/equipment/assets/[id]`).

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| path | `id` | uuid | yes | Asset UUID | `b1a2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d` |

**Output — success (HTTP 200)**
```json
{
  "id": "b1a2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d",
  "name": "Chiller Unit #1",
  "assetTag": "HVAC-CH-01",
  "status": "online",
  "criticality": "high",
  "model": "30XA-400",
  "serialNumber": "SN-8492048",
  "manufacturer": "Carrier",
  "purchaseDate": "2024-03-15T00:00:00.000Z",
  "purchaseCost": 48500.0,
  "location": {
    "id": "e1f2a3b4-c5d6-7e8f-9a0b-1c2d3e4f5a6b",
    "name": "Central Utility Plant"
  },
  "parentAsset": null
}
```
| Field | Type | Nullable | Notes |
|---|---|---|---|
| `id` | uuid | no | Asset UUID |
| `name` | string | no | Equipment name |
| `status` | enum | no | Current operational state |
| `location` | object | yes | Nested facility reference |

**Errors**
| HTTP status | When | Response body shape |
|---|---|---|
| 404 | Asset not found | `{ "statusCode": 404, "message": "Asset not found" }` |

---

### Lookup Asset by QR Code / Barcode
- **Method & path:** `GET /api/v1/assets/lookup/qr`
- **Purpose:** Resolves an asset record by scanning a physical QR code or barcode tag string.
- **Auth / role:** Bearer token; `owner`, `admin`, `manager`, `technician`, `viewer`.
- **Used by screens:** QR & Barcode Scanner Screen (`/equipment/assets/scan`).

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| query | `code` | string | yes | Barcode text or encoded asset URL | `"HVAC-CH-01"` |

**Output — success (HTTP 200)**
```json
{
  "id": "b1a2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d",
  "name": "Chiller Unit #1",
  "assetTag": "HVAC-CH-01",
  "status": "online",
  "criticality": "high"
}
```
| Field | Type | Nullable | Notes |
|---|---|---|---|
| `id` | uuid | no | Matched asset UUID |
| `name` | string | no | Display name |
| `assetTag` | string | no | Matching tag |

**Errors**
| HTTP status | When | Response body shape |
|---|---|---|
| 404 | No asset matching scanned code | `{ "statusCode": 404, "message": "Asset with scanned code not found" }` |

**Mobile notes:** High performance endpoint. Camera scanner calls this directly upon barcode detection.

---

### Create Asset
- **Method & path:** `POST /api/v1/assets`
- **Purpose:** Creates a new equipment asset record.
- **Auth / role:** Bearer token; `owner`, `admin`, `manager`.
- **Used by screens:** Asset Create & Edit Form (`/equipment/assets/create-edit`).

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| body | `name` | string | yes | 1–100 chars | `"Boiler Feed Pump #3"` |
| body | `assetTag` | string | yes | 1–50 chars, unique | `"PUMP-BF-03"` |
| body | `criticality` | enum | no | `"low"`, `"medium"`, `"high"` | `"high"` |
| body | `category` | string | no | Category tag | `"Pumps"` |
| body | `locationId` | uuid | no | Facility location UUID | `e1f2a3b4-c5d6-7e8f-9a0b-1c2d3e4f5a6b` |
| body | `parentAssetId` | uuid | no | Parent equipment UUID | null |
| body | `model` | string | no | Max 100 chars | `"Goulds 3196"` |
| body | `serialNumber` | string | no | Max 100 chars | `"SN-98231"` |
| body | `manufacturer` | string | no | Max 100 chars | `"ITT Goulds"` |
| body | `purchaseDate` | ISO date | no | `YYYY-MM-DD` | `"2025-06-01"` |
| body | `purchaseCost` | number | no | Positive float | `12500.00` |

**Output — success (HTTP 201)**
```json
{
  "id": "c2d3e4f5-a6b7-8c9d-0e1f-2a3b4c5d6e7f",
  "name": "Boiler Feed Pump #3",
  "assetTag": "PUMP-BF-03",
  "status": "online",
  "criticality": "high",
  "createdAt": "2026-10-15T12:00:00.000Z"
}
```
| Field | Type | Nullable | Notes |
|---|---|---|---|
| `id` | uuid | no | Created asset UUID |
| `assetTag` | string | no | Registered tag |

**Errors**
| HTTP status | When | Response body shape |
|---|---|---|
| 400 | Validation error | `{ "statusCode": 400, "message": ["assetTag must be shorter than or equal to 50 characters"] }` |
| 409 | Duplicate assetTag in tenant | `{ "statusCode": 409, "message": "Asset tag already exists in this organization" }` |

**Side effects:** Inserts asset, generates default QR code URL, writes audit log.
**Mobile notes:** Optimistic ID assignment supported.

---

### Update Asset
- **Method & path:** `PATCH /api/v1/assets/{id}`
- **Purpose:** Updates asset metadata and technical specifications.
- **Auth / role:** Bearer token; `owner`, `admin`, `manager`.
- **Used by screens:** Asset Create & Edit Form (`/equipment/assets/create-edit`).

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| path | `id` | uuid | yes | Asset UUID | `b1a2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d` |
| body | `name` | string | no | 1–100 chars | `"Chiller Unit #1 (Overhauled)"` |
| body | `assetTag` | string | no | 1–50 chars | `"HVAC-CH-01"` |
| body | `criticality` | enum | no | `"low"`, `"medium"`, `"high"` | `"high"` |
| body | `locationId` | uuid | no | Facility UUID | `e1f2a3b4-c5d6-7e8f-9a0b-1c2d3e4f5a6b` |

**Output — success (HTTP 200)**
```json
{
  "id": "b1a2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d",
  "name": "Chiller Unit #1 (Overhauled)",
  "updatedAt": "2026-10-15T14:00:00.000Z"
}
```

---

### Delete Asset
- **Method & path:** `DELETE /api/v1/assets/{id}`
- **Purpose:** Soft-deletes the asset record.
- **Auth / role:** Bearer token; `owner`, `admin`.
- **Used by screens:** Asset Profile (`/equipment/assets/[id]`).

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| path | `id` | uuid | yes | Asset UUID | `b1a2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d` |

**Output — success (HTTP 204)**
Empty body.

---

### Change Asset Status
- **Method & path:** `PATCH /api/v1/assets/{id}/status`
- **Purpose:** Directly changes asset operational state with required reason and optional linked work order.
- **Auth / role:** Bearer token; `owner`, `admin`, `manager`, `technician`.
- **Used by screens:** Change Status & Downtime Logger Sheet (`/equipment/assets/change-status`).

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| path | `id` | uuid | yes | Asset UUID | `b1a2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d` |
| body | `status` | enum | yes | `"online"`, `"offline_planned"`, `"offline_unplanned"`, `"decommissioned"` | `"offline_unplanned"` |
| body | `reason` | string | yes | Explanation for status transition | `"Bearing temperature spike above 95C"` |
| body | `linkedWorkOrderId` | uuid | no | Associated corrective work order | `w1a2b3c4-d5e6-7f8a-9b0c-1d2e3f4a5b6c` |

**Output — success (HTTP 200)**
```json
{
  "id": "b1a2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d",
  "status": "offline_unplanned",
  "statusUpdatedAt": "2026-10-15T15:20:00.000Z"
}
```
| Field | Type | Nullable | Notes |
|---|---|---|---|
| `id` | uuid | no | Asset UUID |
| `status` | enum | no | Updated status |
| `statusUpdatedAt` | ISO date | no | Timestamp of state transition |

**Errors**
| HTTP status | When | Response body shape |
|---|---|---|
| 400 | Missing `reason` or invalid enum | `{ "statusCode": 400, "message": "reason must be provided" }` |

**Side effects:** Automatically writes an entry to `downtime_logs` and `status_history`. Emits status-change push notification.
**Mobile notes:** Field technicians use this to report breakdowns in the field immediately.

---

### Get Asset Status & Downtime History
- **Method & path:** `GET /api/v1/assets/{id}/history`
- **Purpose:** Retrieves chronological log of all downtime periods, status transitions, and user actions for this asset.
- **Auth / role:** Bearer token; `owner`, `admin`, `manager`, `technician`, `viewer`.
- **Used by screens:** Asset Profile & Detail Screen (`/equipment/assets/[id]`).

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| path | `id` | uuid | yes | Asset UUID | `b1a2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d` |

**Output — success (HTTP 200)**
```json
[
  {
    "id": "d1a2b3c4-e5f6-7a8b-9c0d-1e2f3a4b5c6d",
    "assetId": "b1a2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d",
    "statusFrom": "online",
    "statusTo": "offline_unplanned",
    "reason": "Bearing temperature spike above 95C",
    "startedAt": "2026-10-15T15:20:00.000Z",
    "endedAt": "2026-10-15T18:45:00.000Z",
    "durationMinutes": 205,
    "downtimeCost": 1450.0,
    "user": {
      "id": "u1a2b3c4-d5e6-7f8a-9b0c-1d2e3f4a5b6c",
      "firstName": "Alex",
      "lastName": "Vance"
    }
  }
]
```
| Field | Type | Nullable | Notes |
|---|---|---|---|
| `durationMinutes` | number | yes | Total downtime elapsed |
| `downtimeCost` | number | yes | Estimated loss in USD |

---

### Log Asset Downtime Event
- **Method & path:** `POST /api/v1/assets/{id}/downtime`
- **Purpose:** Opens a new equipment downtime event and flips asset status to `offline_unplanned`.
- **Auth / role:** Bearer token; `owner`, `admin`, `manager`, `technician`.
- **Used by screens:** Asset Profile (`/equipment/assets/[id]`), Change Status Sheet (`/equipment/assets/change-status`).

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| path | `id` | uuid | yes | Asset UUID | `b1a2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d` |
| body | `reason` | string | no | Breakdown explanation | `"Motor tripped circuit breaker"` |
| body | `notes` | string | no | Technician diagnostic notes | `"Inspected control panel; thermal overload"` |
| body | `linkedWorkOrderId` | uuid | no | Associated WO | `w1a2b3c4-d5e6-7f8a-9b0c-1d2e3f4a5b6c` |
| body | `startedAt` | ISO date | no | Timestamp (defaults to now) | `"2026-10-15T15:20:00.000Z"` |

**Output — success (HTTP 201)**
```json
{
  "id": "d2a3b4c5-d6e7-8f9a-0b1c-2d3e4f5a6b7c",
  "assetId": "b1a2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d",
  "startedAt": "2026-10-15T15:20:00.000Z",
  "status": "active"
}
```

**Errors**
| HTTP status | When | Response body shape |
|---|---|---|
| 409 | Active downtime already open for this asset | `{ "statusCode": 409, "message": "An active downtime event is already open for this asset" }` |

---

### End Asset Downtime Event
- **Method & path:** `PATCH /api/v1/assets/{id}/downtime/{downtimeId}`
- **Purpose:** Concludes an open downtime event, records duration and costs, and returns asset to `online` status.
- **Auth / role:** Bearer token; `owner`, `admin`, `manager`, `technician`.
- **Used by screens:** Asset Profile (`/equipment/assets/[id]`).

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| path | `id` | uuid | yes | Asset UUID | `b1a2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d` |
| path | `downtimeId` | uuid | yes | Active downtime UUID | `d2a3b4c5-d6e7-8f9a-0b1c-2d3e4f5a6b7c` |
| body | `endedAt` | ISO date | no | Defaults to now | `"2026-10-15T18:45:00.000Z"` |
| body | `downtimeCost` | number | no | Min 0 (USD) | `1450.00` |
| body | `notes` | string | no | Resolution details | `"Replaced fuse and reset breaker"` |

**Output — success (HTTP 200)**
```json
{
  "id": "d2a3b4c5-d6e7-8f9a-0b1c-2d3e4f5a6b7c",
  "durationMinutes": 205,
  "downtimeCost": 1450.0,
  "endedAt": "2026-10-15T18:45:00.000Z"
}
```

---

### Get Equipment Hierarchy Tree
- **Method & path:** `GET /api/v1/assets/hierarchy`
- **Purpose:** Returns the nested parent-child tree structure of all equipment for the active site.
- **Auth / role:** Bearer token; `owner`, `admin`, `manager`, `technician`, `viewer`.
- **Used by screens:** Asset Hierarchy View Screen (`/equipment/assets/hierarchy`).

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| header | `X-Site-Id` | uuid | no | Target site UUID | `a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d` |
| query | `rootAssetId` | uuid | no | Root asset to scope subtree | `b1a2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d` |

**Output — success (HTTP 200)**
```json
[
  {
    "id": "p1a2b3c4-d5e6-7f8a-9b0c-1d2e3f4a5b6c",
    "name": "Assembly Line #1",
    "assetTag": "LINE-01",
    "status": "online",
    "children": [
      {
        "id": "b1a2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d",
        "name": "Robotic Arm A",
        "assetTag": "ROB-01A",
        "status": "online",
        "children": []
      }
    ]
  }
]
```

---

## Shared types & enums

```typescript
export type AssetStatus =
  | "online"
  | "offline_planned"
  | "offline_unplanned"
  | "decommissioned";

export type AssetCriticality =
  | "low"
  | "medium"
  | "high";
```

## Status/state transitions
- `online` → `offline_unplanned`: Triggered when breakdown logged by technician or manager.
- `online` → `offline_planned`: Scheduled preventive maintenance or planned overhaul.
- `offline_unplanned` → `online`: Concluding downtime event after repairs.
- `offline_planned` → `online`: Concluding planned service.
- Any status → `decommissioned`: Permanent retirement of asset (Admin/Owner only).

## Open questions
- `UNKNOWN — needs confirmation`: What is the maximum nesting depth supported by the backend hierarchy tree in `GET /api/v1/assets/hierarchy`?
- `UNKNOWN — needs confirmation`: Does `GET /api/v1/assets/lookup/qr` accept both plain text tags (e.g. `HVAC-CH-01`) and full deep-link URLs (e.g. `https://maintainflow.app/assets/uuid`)?

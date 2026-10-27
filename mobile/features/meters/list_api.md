# Meters — API Specification

### List Meters
- **Method & path:** `GET /api/v1/meters`
- **Purpose:** Retrieves all meters for the tenant and site with their latest recorded readings.
- **Auth / role:** Bearer token; `owner`, `admin`, `manager`, `technician`, `viewer`.
- **Used by screens:** Meters & Gauges Directory Screen (`/(tabs)/equipment/meters`).

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| header | `Authorization` | string | yes | `Bearer <token>` | `Bearer eyJhbGci...` |
| header | `X-Site-Id` | uuid | no | Scoped site UUID | `a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d` |
| query | `assetId` | uuid | no | Filter to equipment asset | `"b1a2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d"` |

**Output — success (HTTP 200)**
```json
[
  {
    "id": "m1a2b3c4-d5e6-7f8a-9b0c-1d2e3f4a5b6c",
    "siteId": "a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d",
    "assetId": "b1a2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d",
    "name": "Compressor Operating Hours",
    "unitOfMeasure": "hours",
    "type": "MANUAL",
    "isCumulative": true,
    "frequency": "weekly",
    "latestReading": {
      "id": "rd1a2b3c-d4e5-f6a7-b8c9-d0e1f2a3b4c5",
      "value": 1420.5,
      "createdAt": "2026-10-15T14:00:00.000Z",
      "user": {
        "firstName": "Alex",
        "lastName": "Vance"
      }
    },
    "asset": {
      "id": "b1a2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d",
      "name": "Chiller Unit #1",
      "assetTag": "HVAC-CH-01"
    }
  }
]
```
| Field | Type | Nullable | Notes |
|---|---|---|---|
| `id` | uuid | no | Meter UUID |
| `name` | string | no | Meter title (e.g. "Odometer") |
| `unitOfMeasure` | string | no | Measurement unit (`hours`, `PSI`, `km`) |
| `type` | enum | no | `"MANUAL"` or `"AUTOMATED"` |
| `isCumulative` | boolean | no | If true, readings must be monotonically increasing |
| `latestReading` | object | yes | Most recent reading event |

**Errors**
| HTTP status | When | Response body shape |
|---|---|---|
| 401 | Missing or invalid auth token | `{ "statusCode": 401, "message": "Unauthorized" }` |

**Side effects:** None.
**Mobile notes:** Stale time: 30 seconds.

---

### Create Meter
- **Method & path:** `POST /api/v1/meters`
- **Purpose:** Creates a new meter gauge configuration for an asset.
- **Auth / role:** Bearer token; `owner`, `admin`, `manager`.
- **Used by screens:** Create Meter Sheet (`/equipment/meters/create`).

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| header | `X-Site-Id` | uuid | yes | Site UUID | `a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d` |
| body | `name` | string | yes | 1–255 characters | `"Pump Discharge Pressure"` |
| body | `unitOfMeasure` | string | yes | 1–50 characters | `"PSI"` |
| body | `type` | enum | yes | `"MANUAL"`, `"AUTOMATED"` | `"MANUAL"` |
| body | `siteId` | uuid | yes | Owning site UUID | `"a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d"` |
| body | `assetId` | uuid | no | Target equipment UUID | `"b1a2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d"` |
| body | `isCumulative` | boolean | no | Defaults to false | `false` |
| body | `frequency` | string | no | Max 100 characters | `"daily"` |

**Output — success (HTTP 201)**
Returns created `Meter` object.

---

### Get Meter by ID
- **Method & path:** `GET /api/v1/meters/{id}`
- **Purpose:** Fetches single meter details, associated asset, and historical readings list.
- **Auth / role:** Bearer token; `owner`, `admin`, `manager`, `technician`, `viewer`.
- **Used by screens:** Meter Detail & Historical Readings Screen (`/equipment/meters/[id]`).

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| path | `id` | uuid | yes | Meter UUID | `"m1a2b3c4-d5e6-7f8a-9b0c-1d2e3f4a5b6c"` |

**Output — success (HTTP 200)**
Returns detailed meter record with array of `readings`.

---

### Submit Meter Reading
- **Method & path:** `POST /api/v1/meters/{id}/readings`
- **Purpose:** Submits a new measurement reading for this meter. Rejects lower values for cumulative meters.
- **Auth / role:** Bearer token; `owner`, `admin`, `manager`, `technician`.
- **Used by screens:** Submit Meter Reading Sheet (`/equipment/meters/submit-reading`), Directory card quick action.

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| path | `id` | uuid | yes | Meter UUID | `"m1a2b3c4-d5e6-7f8a-9b0c-1d2e3f4a5b6c"` |
| body | `value` | number | yes | Decimal or integer reading value | `1425.0` |
| body | `recordedAt` | ISO date | no | Timestamp (defaults to now) | `"2026-10-15T15:30:00.000Z"` |
| body | `notes` | string | no | Technician memo | `"Routine daily round check"` |

**Output — success (HTTP 201)**
```json
{
  "id": "rd2a3b4c-d5e6-f7a8-b9c0-d1e2f3a4b5c6",
  "meterId": "m1a2b3c4-d5e6-7f8a-9b0c-1d2e3f4a5b6c",
  "value": 1425.0,
  "recordedAt": "2026-10-15T15:30:00.000Z"
}
```

**Errors**
| HTTP status | When | Response body shape |
|---|---|---|
| 400 | Value lower than previous on cumulative meter | `{ "statusCode": 400, "message": "Reading value cannot be less than the previous reading on a cumulative meter" }` |
| 404 | Meter not found | `{ "statusCode": 404, "message": "Meter not found" }` |

**Side effects:** Inserts reading record; checks meter trigger thresholds; evaluates PM plan triggers.
**Mobile notes:** Supports offline queuing with preserved `recordedAt` timestamp.

---

## Shared types & enums

```typescript
export enum MeterType {
  MANUAL = "MANUAL",
  AUTOMATED = "AUTOMATED",
}

export interface CreateMeterDto {
  name: string;
  unitOfMeasure: string;
  type: MeterType;
  siteId: string;
  assetId?: string;
  isCumulative?: boolean;
  frequency?: string;
}

export interface SubmitMeterReadingDto {
  value: number;
  recordedAt?: string;
  notes?: string;
}
```

## Status/state transitions
Meters are measurement instruments and do not have lifecycle states. Readings are appended chronologically.

## Open questions
- `UNKNOWN — needs confirmation`: What is the maximum number of historical readings returned by `GET /api/v1/meters/{id}` before pagination is required?

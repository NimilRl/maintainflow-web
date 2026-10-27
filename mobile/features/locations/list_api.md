# Locations — API Specification

### List Locations
- **Method & path:** `GET /api/v1/locations`
- **Purpose:** Retrieves all physical facility locations and nested hierarchy nodes for the caller's active site.
- **Auth / role:** Bearer token; `owner`, `admin`, `manager`, `technician`, `viewer`.
- **Used by screens:** Facility Locations Directory (`/(tabs)/equipment/locations`), Location pickers in Asset & Work Order forms.

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| header | `Authorization` | string | yes | `Bearer <token>` | `Bearer eyJhbGci...` |
| header | `X-Site-Id` | uuid | no | Scoped site UUID | `a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d` |
| query | `search` | string | no | Free text search | `"Warehouse"` |
| query | `parentLocationId` | uuid | no | Filter to children of location | `"e1f2a3b4-c5d6-7e8f-9a0b-1c2d3e4f5a6b"` |

**Output — success (HTTP 200)**
```json
[
  {
    "id": "e1f2a3b4-c5d6-7e8f-9a0b-1c2d3e4f5a6b",
    "siteId": "a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d",
    "name": "Main Plant — Building 1",
    "address": "100 Industrial Parkway, Austin, TX",
    "barcode": "LOC-BLD-01",
    "description": "Primary manufacturing and assembly hall",
    "parentLocationId": null,
    "createdAt": "2026-01-10T08:00:00.000Z",
    "updatedAt": "2026-05-12T11:00:00.000Z",
    "children": []
  }
]
```
| Field | Type | Nullable | Notes |
|---|---|---|---|
| `id` | uuid | no | Location UUID |
| `name` | string | no | Facility / room name |
| `address` | string | yes | Street address or building designation |
| `barcode` | string | yes | Scannable physical barcode tag |
| `parentLocationId` | uuid | yes | Null for top-level facilities |

**Errors**
| HTTP status | When | Response body shape |
|---|---|---|
| 401 | Missing or invalid auth token | `{ "statusCode": 401, "message": "Unauthorized" }` |

**Side effects:** None.
**Mobile notes:** Highly cacheable. Stale time: 5 minutes.

---

### Get Location by ID
- **Method & path:** `GET /api/v1/locations/{id}`
- **Purpose:** Fetches full details for a location node including parent and direct children.
- **Auth / role:** Bearer token; `owner`, `admin`, `manager`, `technician`, `viewer`.
- **Used by screens:** Location Detail Screen (`/equipment/locations/[id]`).

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| path | `id` | uuid | yes | Location UUID | `"e1f2a3b4-c5d6-7e8f-9a0b-1c2d3e4f5a6b"` |

**Output — success (HTTP 200)**
```json
{
  "id": "e1f2a3b4-c5d6-7e8f-9a0b-1c2d3e4f5a6b",
  "name": "Main Plant — Building 1",
  "address": "100 Industrial Parkway",
  "barcode": "LOC-BLD-01",
  "parent": null,
  "children": [
    {
      "id": "f2a3b4c5-d6e7-8f9a-0b1c-2d3e4f5a6b7c",
      "name": "Compressor Room B",
      "parentLocationId": "e1f2a3b4-c5d6-7e8f-9a0b-1c2d3e4f5a6b"
    }
  ]
}
```

---

### Create Location
- **Method & path:** `POST /api/v1/locations`
- **Purpose:** Creates a new facility or sub-location node.
- **Auth / role:** Bearer token; `owner`, `admin`, `manager`.
- **Used by screens:** Create / Edit Location Sheet (`/equipment/locations/create-edit`).

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| header | `X-Site-Id` | uuid | no | Owning site UUID | `a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d` |
| body | `name` | string | yes | 1–100 characters | `"Boiler Room #2"` |
| body | `parentLocationId` | uuid | no | Parent UUID | `"e1f2a3b4-c5d6-7e8f-9a0b-1c2d3e4f5a6b"` |
| body | `address` | string | no | Max 200 characters | `"Basement Level, Wing C"` |
| body | `description` | string | no | Max 500 characters | `"Houses primary steam boilers"` |

**Output — success (HTTP 201)**
Returns created `Location` object.

---

### Update Location
- **Method & path:** `PATCH /api/v1/locations/{id}`
- **Purpose:** Updates name, address, description, or parent pointer of a location.
- **Auth / role:** Bearer token; `owner`, `admin`, `manager`.
- **Used by screens:** Create / Edit Location Sheet (`/equipment/locations/create-edit`).

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| path | `id` | uuid | yes | Location UUID | `"e1f2a3b4-c5d6-7e8f-9a0b-1c2d3e4f5a6b"` |
| body | `name` | string | no | 1–100 chars | `"Boiler Room #2 (Renovated)"` |
| body | `address` | string | no | Max 200 chars | `"Basement Level, Wing C"` |

**Output — success (HTTP 200)**
Returns updated `Location` object.

---

### Delete Location
- **Method & path:** `DELETE /api/v1/locations/{id}`
- **Purpose:** Permanently deletes the location node (hard delete per contract).
- **Auth / role:** Bearer token; `owner`, `admin`.
- **Used by screens:** Location Detail Screen (`/equipment/locations/[id]`).

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| path | `id` | uuid | yes | Location UUID | `"e1f2a3b4-c5d6-7e8f-9a0b-1c2d3e4f5a6b"` |

**Output — success (HTTP 204)**
Empty body.

---

## Shared types & enums

```typescript
export interface Location {
  id: string;
  siteId: string;
  name: string;
  address?: string | null;
  barcode?: string | null;
  description?: string | null;
  parentLocationId?: string | null;
  children?: Location[];
}

export interface CreateLocationDto {
  name: string;
  parentLocationId?: string;
  address?: string;
  description?: string;
}

export interface UpdateLocationDto {
  name?: string;
  parentLocationId?: string;
  address?: string;
  description?: string;
}
```

## Status/state transitions
Locations represent physical topology and do not have an operational state machine.

## Open questions
- `UNKNOWN — needs confirmation`: Does the system support automatic GPS geofencing triggers (e.g. notifying a technician of open work orders when entering a location's geographic boundary)?

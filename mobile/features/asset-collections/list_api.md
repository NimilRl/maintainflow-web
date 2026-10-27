# Asset Collections — API Specification

### List Asset Collections
- **Method & path:** `GET /api/v1/asset-collections`
- **Purpose:** Retrieves all asset collections scoped to the authenticated caller's tenant, including nested member items and basic asset metadata.
- **Auth / role:** Bearer token; `owner`, `admin`, `manager`, `technician`, `viewer`.
- **Used by screens:** Asset Collections Directory (`/(tabs)/equipment/collections`).

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| header | `Authorization` | string | yes | `Bearer <token>` | `Bearer eyJhbGci...` |
| header | `X-Site-Id` | uuid | no | Optional site scope filter | `a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d` |

**Output — success (HTTP 200)**
```json
[
  {
    "id": "c1d2e3f4-a5b6-7c8d-9e0f-1a2b3c4d5e6f",
    "tenantId": "e0a1b2c3-d4e5-f6a7-b8c9-d0e1f2a3b4c5",
    "name": "HVAC Units — Building A",
    "items": [
      {
        "assetId": "b1a2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d",
        "asset": {
          "id": "b1a2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d",
          "name": "Chiller Unit #1",
          "assetTag": "HVAC-CH-01",
          "status": "online",
          "modelNumber": "Carrier 30XA"
        }
      }
    ]
  }
]
```
| Field | Type | Nullable | Notes (enum values, units, date format) |
|---|---|---|---|
| `id` | uuid | no | Unique Collection UUID |
| `tenantId` | uuid | no | Owning tenant identifier |
| `name` | string | no | Collection title (max 255 chars) |
| `items` | array | no | Array of member asset wrappers |
| `items[].assetId` | uuid | no | Attached asset UUID |
| `items[].asset.id` | uuid | no | Asset UUID |
| `items[].asset.name` | string | no | Equipment display name |
| `items[].asset.assetTag` | string | yes | Physical barcode/tag identifier |
| `items[].asset.status` | string | yes | `"online"`, `"offline_planned"`, `"offline_unplanned"`, `"decommissioned"` |

**Pagination / sorting / filtering:** Unpaginated full list; sorted alphabetically by `name`.

**Errors**
| HTTP status | When | Response body shape |
|---|---|---|
| 401 | Missing or invalid auth Bearer token | `{ "statusCode": 401, "message": "Unauthorized" }` |
| 403 | Forbidden access | `{ "statusCode": 403, "message": "Forbidden resource" }` |

**Side effects:** None.
**Mobile notes:** Stale time: 60 seconds. Offline cached via TanStack Query persister.

---

### Create Asset Collection
- **Method & path:** `POST /api/v1/asset-collections`
- **Purpose:** Creates a new named collection of assets.
- **Auth / role:** Bearer token; `owner`, `admin`.
- **Used by screens:** Create / Edit Collection Sheet (`/equipment/collections/manage-sheet`).

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| header | `Authorization` | string | yes | `Bearer <token>` | `Bearer eyJhbGci...` |
| body | `name` | string | yes | 1 to 255 characters, trimmed | `"HVAC Units — Building A"` |

**Output — success (HTTP 201)**
```json
{
  "id": "c1d2e3f4-a5b6-7c8d-9e0f-1a2b3c4d5e6f",
  "tenantId": "e0a1b2c3-d4e5-f6a7-b8c9-d0e1f2a3b4c5",
  "name": "HVAC Units — Building A",
  "items": []
}
```
| Field | Type | Nullable | Notes |
|---|---|---|---|
| `id` | uuid | no | Newly assigned Collection UUID |
| `name` | string | no | Assigned name |
| `items` | array | no | Empty array initialized on creation |

**Errors**
| HTTP status | When | Response body shape |
|---|---|---|
| 400 | Missing or invalid name string | `{ "statusCode": 400, "message": ["name should not be empty", "name must be shorter than or equal to 255 characters"] }` |
| 401 | Missing Bearer token | `{ "statusCode": 401, "message": "Unauthorized" }` |
| 403 | Role lacks settings manage permission | `{ "statusCode": 403, "message": "Forbidden resource" }` |

**Side effects:** Creates collection record; audit log event recorded.
**Mobile notes:** Offline-queueable: Yes with temporary client UUID.

---

### Update Asset Collection
- **Method & path:** `PATCH /api/v1/asset-collections/{id}`
- **Purpose:** Renames an existing asset collection.
- **Auth / role:** Bearer token; `owner`, `admin`.
- **Used by screens:** Create / Edit Collection Sheet (`/equipment/collections/manage-sheet`).

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| path | `id` | uuid | yes | Valid collection UUID | `c1d2e3f4-a5b6-7c8d-9e0f-1a2b3c4d5e6f` |
| body | `name` | string | yes | 1 to 255 characters | `"Primary HVAC Units — Plant 1"` |

**Output — success (HTTP 200)**
```json
{
  "id": "c1d2e3f4-a5b6-7c8d-9e0f-1a2b3c4d5e6f",
  "tenantId": "e0a1b2c3-d4e5-f6a7-b8c9-d0e1f2a3b4c5",
  "name": "Primary HVAC Units — Plant 1"
}
```
| Field | Type | Nullable | Notes |
|---|---|---|---|
| `id` | uuid | no | Collection UUID |
| `name` | string | no | Updated name |

**Errors**
| HTTP status | When | Response body shape |
|---|---|---|
| 400 | Validation error | `{ "statusCode": 400, "message": "name cannot be empty" }` |
| 404 | Collection not found | `{ "statusCode": 404, "message": "Collection not found" }` |

**Side effects:** Updates collection record.
**Mobile notes:** Retry-safe: Yes (idempotent).

---

### Delete Asset Collection
- **Method & path:** `DELETE /api/v1/asset-collections/{id}`
- **Purpose:** Permanently deletes the collection and detaches its member items. Does NOT delete the physical assets.
- **Auth / role:** Bearer token; `owner`, `admin`.
- **Used by screens:** Collection Detail & Member Assets (`/equipment/collections/[id]`), Action Sheet on directory.

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| path | `id` | uuid | yes | Valid collection UUID | `c1d2e3f4-a5b6-7c8d-9e0f-1a2b3c4d5e6f` |

**Output — success (HTTP 204)**
Empty body.

**Errors**
| HTTP status | When | Response body shape |
|---|---|---|
| 401 | Unauthorized | `{ "statusCode": 401, "message": "Unauthorized" }` |
| 403 | Forbidden | `{ "statusCode": 403, "message": "Forbidden resource" }` |
| 404 | Collection does not exist | `{ "statusCode": 404, "message": "Collection not found" }` |

**Side effects:** Removes collection link entries in database.
**Mobile notes:** Invalidate `['/api/v1/asset-collections']` cache on success.

---

### Add Asset to Collection
- **Method & path:** `POST /api/v1/asset-collections/{id}/items`
- **Purpose:** Attaches an asset to the designated collection. The asset must belong to the caller's tenant.
- **Auth / role:** Bearer token; `owner`, `admin`, `manager`.
- **Used by screens:** Add Asset to Collection Sheet (`/equipment/collections/add-asset-sheet`).

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| path | `id` | uuid | yes | Collection UUID | `c1d2e3f4-a5b6-7c8d-9e0f-1a2b3c4d5e6f` |
| body | `assetId` | uuid | yes | Asset UUID belonging to tenant | `"b1a2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d"` |

**Output — success (HTTP 201)**
```json
{
  "collectionId": "c1d2e3f4-a5b6-7c8d-9e0f-1a2b3c4d5e6f",
  "assetId": "b1a2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d",
  "createdAt": "2026-10-15T14:30:00.000Z"
}
```
| Field | Type | Nullable | Notes |
|---|---|---|---|
| `collectionId` | uuid | no | Collection identifier |
| `assetId` | uuid | no | Added asset identifier |
| `createdAt` | ISO 8601 string | no | Addition timestamp |

**Errors**
| HTTP status | When | Response body shape |
|---|---|---|
| 400 | Invalid assetId format | `{ "statusCode": 400, "message": "assetId must be a UUID" }` |
| 404 | Collection or Asset not found | `{ "statusCode": 404, "message": "Asset not found" }` |
| 409 | Asset already in collection | `{ "statusCode": 409, "message": "Asset already present in this collection" }` |

**Side effects:** Inserts relation row.
**Mobile notes:** Optimistic UI update supported (immediately add to local list, rollback on failure).

---

### Remove Asset from Collection
- **Method & path:** `DELETE /api/v1/asset-collections/{id}/items/{assetId}`
- **Purpose:** Removes an asset association from the collection.
- **Auth / role:** Bearer token; `owner`, `admin`, `manager`.
- **Used by screens:** Collection Detail & Member Assets (`/equipment/collections/[id]`).

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| path | `id` | uuid | yes | Collection UUID | `c1d2e3f4-a5b6-7c8d-9e0f-1a2b3c4d5e6f` |
| path | `assetId` | uuid | yes | Asset UUID to detach | `b1a2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d` |

**Output — success (HTTP 204)**
Empty body.

**Errors**
| HTTP status | When | Response body shape |
|---|---|---|
| 401 | Unauthorized | `{ "statusCode": 401, "message": "Unauthorized" }` |
| 404 | Link not found | `{ "statusCode": 404, "message": "Item not found in collection" }` |

**Side effects:** Removes relation row.
**Mobile notes:** Swipe-to-delete invokes this with immediate optimistic removal.

---

## Shared types & enums

```typescript
export interface CreateAssetCollectionDto {
  name: string; // maxLength: 255
}

export interface UpdateAssetCollectionDto {
  name?: string; // maxLength: 255
}

export interface AddCollectionItemDto {
  assetId: string; // UUID
}
```

## Status/state transitions
Asset collections are groupings without a multi-stage lifecycle state machine. Membership transitions:
- `Detached` → `Attached` via `POST /api/v1/asset-collections/{id}/items`
- `Attached` → `Detached` via `DELETE /api/v1/asset-collections/{id}/items/{assetId}`

## Open questions
- `UNKNOWN — needs confirmation`: Does `POST /api/v1/asset-collections` accept an initial list of `assetIds?: string[]` on creation, or must items always be appended in separate calls?
- `UNKNOWN — needs confirmation`: Is there a limit to how many assets can belong to a single collection?

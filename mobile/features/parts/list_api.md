# Parts — API Specification

### List Parts
- **Method & path:** `GET /api/v1/inventory/parts`
- **Purpose:** Retrieves all parts in the catalog with unit costs, inventory counts, categories, and low-stock flags.
- **Auth / role:** Bearer token; `owner`, `admin`, `manager`, `technician`, `viewer`.
- **Used by screens:** Parts Catalog Directory (`/(tabs)/supply/parts`), Part selector pickers.

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| header | `Authorization` | string | yes | `Bearer <token>` | `Bearer eyJhbGci...` |
| query | `lowStockOnly` | string | no | `"true"` or `"false"` | `"true"` |
| query | `search` | string | no | Search name, SKU, barcode | `"Filter"` |

**Output — success (HTTP 200)**
```json
[
  {
    "id": "p1a2b3c4-d5e6-7f8a-9b0c-1d2e3f4a5b6c",
    "tenantId": "e0a1b2c3-d4e5-f6a7-b8c9-d0e1f2a3b4c5",
    "siteId": "a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d",
    "name": "Intake Air Filter Cartridge",
    "sku": "AF-902-X",
    "barcode": "PART-AF-902",
    "unitOfMeasure": "pcs",
    "costPerUnit": 42.0,
    "quantityOnHand": 3,
    "minimumQuantity": 10,
    "maximumQuantity": 50,
    "categoryId": "c1a2b3c4-d5e6-7f8a-9b0c-1d2e3f4a5b6c",
    "category": {
      "id": "c1a2b3c4-d5e6-7f8a-9b0c-1d2e3f4a5b6c",
      "name": "HVAC",
      "color": "#0891B2"
    },
    "createdAt": "2026-02-10T09:00:00.000Z",
    "updatedAt": "2026-09-01T14:20:00.000Z"
  }
]
```
| Field | Type | Nullable | Notes |
|---|---|---|---|
| `id` | uuid | no | Part UUID |
| `name` | string | no | Display name |
| `sku` | string | yes | Manufacturer Part Number / SKU |
| `costPerUnit` | number | no | Unit cost in USD |
| `quantityOnHand` | number | no | Total aggregate across all locations |
| `minimumQuantity` | number | no | Safety stock threshold |

**Errors**
| HTTP status | When | Response body shape |
|---|---|---|
| 401 | Missing token | `{ "statusCode": 401, "message": "Unauthorized" }` |

**Side effects:** None.
**Mobile notes:** Stale time: 60 seconds.

---

### Create Part
- **Method & path:** `POST /api/v1/inventory/parts`
- **Purpose:** Registers a new spare part in the catalog.
- **Auth / role:** Bearer token; `owner`, `admin`, `manager`, `technician`.
- **Used by screens:** Create / Edit Part Sheet (`/supply/parts/create-edit`).

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| body | `name` | string | yes | 1–255 characters | `"High Temp Gasket Seal"` |
| body | `sku` | string | no | Max 100 characters | `"GSK-HT-44"` |
| body | `description` | string | no | Max 1000 characters | `"Silicone blend for steam fittings"` |
| body | `unitOfMeasure` | string | no | Defaults to "pcs" | `"pcs"` |
| body | `costPerUnit` | number | yes | Min 0 | `14.50` |
| body | `quantityOnHand` | number | no | Initial stock | `20` |
| body | `minimumQuantity` | number | no | Reorder alert point | `5` |
| body | `categoryId` | uuid | no | Category UUID | `"c1a2b3c4..."` |
| body | `locationIds` | array | no | Array of location UUIDs | `["e1f2a3b4..."]` |
| body | `vendorIds` | array | no | Preferred vendor UUIDs | `["v1a2b3c4..."]` |

**Output — success (HTTP 201)**
Returns created `Part` object.

---

### Update Part
- **Method & path:** `PATCH /api/v1/inventory/parts/{id}`
- **Purpose:** Updates part specifications, pricing, or categorization.
- **Auth / role:** Bearer token; `owner`, `admin`, `manager`, `technician`.
- **Used by screens:** Create / Edit Part Sheet (`/supply/parts/create-edit`).

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| path | `id` | uuid | yes | Part UUID | `"p1a2b3c4-d5e6-7f8a-9b0c-1d2e3f4a5b6c"` |
| body | `name` | string | no | 1–255 chars | `"Intake Air Filter Cartridge (HEPA)"` |
| body | `costPerUnit` | number | no | Positive float | `48.00` |

**Output — success (HTTP 200)**
Returns updated `Part` object.

---

### Delete Part
- **Method & path:** `DELETE /api/v1/inventory/parts/{id}`
- **Purpose:** Permanently deletes the part definition.
- **Auth / role:** Bearer token; `owner`, `admin`.
- **Used by screens:** Part Profile (`/supply/parts/[id]`).

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| path | `id` | uuid | yes | Part UUID | `"p1a2b3c4-d5e6-7f8a-9b0c-1d2e3f4a5b6c"` |

**Output — success (HTTP 204)**
Empty body.

---

## Shared types & enums

```typescript
export interface CreatePartDto {
  name: string;
  sku?: string;
  description?: string;
  unitOfMeasure?: string;
  costPerUnit: number;
  quantityOnHand?: number;
  minimumQuantity?: number;
  categoryId?: string;
  locationIds?: string[];
  vendorIds?: string[];
}

export interface UpdatePartDto {
  name?: string;
  sku?: string;
  description?: string;
  unitOfMeasure?: string;
  costPerUnit?: number;
  quantityOnHand?: number;
  minimumQuantity?: number;
  categoryId?: string;
  locationIds?: string[];
  vendorIds?: string[];
}
```

## Status/state transitions
Parts do not have operational states; they reflect stock levels (`in_stock`, `low_stock`, `out_of_stock`).

## Open questions
- `UNKNOWN — needs confirmation`: Does deleting a part require stock on hand to be 0 at all locations first?

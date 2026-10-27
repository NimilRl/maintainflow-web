# Inventory — API Specification

### List Inventory Stock
- **Method & path:** `GET /api/v1/inventory/parts`
- **Purpose:** Retrieves stock on hand, bin locations, and minimum/maximum safety thresholds for parts across warehouse locations.
- **Auth / role:** Bearer token; `owner`, `admin`, `manager`, `technician`, `viewer`.
- **Used by screens:** Stockroom & Bin Inventory Screen (`/(tabs)/supply/inventory`).

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| header | `Authorization` | string | yes | `Bearer <token>` | `Bearer eyJhbGci...` |
| header | `X-Site-Id` | uuid | no | Scoped site UUID | `a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d` |
| query | `locationId` | uuid | no | Filter to specific warehouse bin/room | `e1f2a3b4-c5d6-7e8f-9a0b-1c2d3e4f5a6b` |
| query | `lowStock` | boolean | no | Filter items below `minimumQuantity` | `true` |
| query | `search` | string | no | Search part name or SKU | `"Bearing"` |

**Output — success (HTTP 200)**
```json
[
  {
    "id": "i1a2b3c4-d5e6-7f8a-9b0c-1d2e3f4a5b6c",
    "partId": "p1a2b3c4-d5e6-7f8a-9b0c-1d2e3f4a5b6c",
    "locationId": "e1f2a3b4-c5d6-7e8f-9a0b-1c2d3e4f5a6b",
    "quantityOnHand": 24,
    "minimumQuantity": 10,
    "maximumQuantity": 100,
    "part": {
      "id": "p1a2b3c4-d5e6-7f8a-9b0c-1d2e3f4a5b6c",
      "name": "6205 Deep Groove Ball Bearing",
      "sku": "SKF-6205-2RS",
      "costPerUnit": 18.5
    },
    "location": {
      "id": "e1f2a3b4-c5d6-7e8f-9a0b-1c2d3e4f5a6b",
      "name": "Bin B-04 (Warehouse 1)",
      "barcode": "BIN-W1-B04"
    }
  }
]
```
| Field | Type | Nullable | Notes |
|---|---|---|---|
| `quantityOnHand` | number | no | Physical inventory count in this location |
| `minimumQuantity` | number | yes | Minimum reorder threshold |
| `maximumQuantity` | number | yes | Bin capacity ceiling |

**Errors**
| HTTP status | When | Response body shape |
|---|---|---|
| 401 | Unauthorized | `{ "statusCode": 401, "message": "Unauthorized" }` |

**Side effects:** None.
**Mobile notes:** Stale time: 30 seconds.

---

### Adjust Inventory Stock
- **Method & path:** `POST /api/v1/inventory/adjustments`
- **Purpose:** Records stock level changes (increment, decrement, or exact count) with an audit reason and updates quantity on hand atomically.
- **Auth / role:** Bearer token; `owner`, `admin`, `manager`, `technician`.
- **Used by screens:** Stock Adjustment Sheet (`/supply/inventory/adjust`).

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| body | `partId` | uuid | yes | Part UUID | `"p1a2b3c4-d5e6-7f8a-9b0c-1d2e3f4a5b6c"` |
| body | `locationId` | uuid | yes | Stockroom location UUID | `"e1f2a3b4-c5d6-7e8f-9a0b-1c2d3e4f5a6b"` |
| body | `quantity` | number | yes | Amount to adjust (positive/negative or target) | `5` |
| body | `reason` | string | yes | Adjustment justification | `"Damaged during shipment unloading"` |
| body | `notes` | string | no | Technician notes | `"Box was crushed by forklift"` |

**Output — success (HTTP 201)**
```json
{
  "id": "t1a2b3c4-d5e6-7f8a-9b0c-1d2e3f4a5b6c",
  "partId": "p1a2b3c4-d5e6-7f8a-9b0c-1d2e3f4a5b6c",
  "locationId": "e1f2a3b4-c5d6-7e8f-9a0b-1c2d3e4f5a6b",
  "quantityDelta": 5,
  "newQuantityOnHand": 29,
  "reason": "Damaged during shipment unloading",
  "createdAt": "2026-10-15T16:00:00.000Z"
}
```

**Errors**
| HTTP status | When | Response body shape |
|---|---|---|
| 400 | Negative stock result or missing reason | `{ "statusCode": 400, "message": "Adjustment would result in negative quantity" }` |
| 404 | Part or Location not found | `{ "statusCode": 404, "message": "Part not found" }` |

**Side effects:** Inserts transaction into inventory ledger; updates stock quantity.

---

### Transfer Inventory Between Locations
- **Method & path:** `POST /api/v1/inventory/transfers`
- **Purpose:** Atomically decrements stock at source location and increments at destination in a single database transaction. Supports `Idempotency-Key` header.
- **Auth / role:** Bearer token; `owner`, `admin`, `manager`, `technician`.
- **Used by screens:** Bin-to-Bin & Facility Transfer Sheet (`/supply/inventory/transfer`).

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| header | `Idempotency-Key` | uuid/string | no | Safe replay UUID | `"9a0b1c2d-3e4f-5a6b-7c8d-9e0f1a2b3c4d"` |
| body | `partId` | uuid | yes | Part UUID | `"p1a2b3c4-d5e6-7f8a-9b0c-1d2e3f4a5b6c"` |
| body | `fromLocationId` | uuid | yes | Source location UUID | `"e1f2a3b4-c5d6-7e8f-9a0b-1c2d3e4f5a6b"` |
| body | `toLocationId` | uuid | yes | Destination location UUID (must != from) | `"f2a3b4c5-d6e7-8f9a-0b1c-2d3e4f5a6b7c"` |
| body | `quantity` | number | yes | Min 1 integer | `10` |
| body | `notes` | string | no | Transfer memo | `"Moving stock to Line 2 satellite cage"` |

**Output — success (HTTP 201)**
```json
{
  "transferId": "x1a2b3c4-d5e6-7f8a-9b0c-1d2e3f4a5b6c",
  "partId": "p1a2b3c4-d5e6-7f8a-9b0c-1d2e3f4a5b6c",
  "quantity": 10,
  "fromLocationId": "e1f2a3b4-c5d6-7e8f-9a0b-1c2d3e4f5a6b",
  "toLocationId": "f2a3b4c5-d6e7-8f9a-0b1c-2d3e4f5a6b7c",
  "transferredAt": "2026-10-15T16:30:00.000Z"
}
```

**Errors**
| HTTP status | When | Response body shape |
|---|---|---|
| 400 | Source equals destination | `{ "statusCode": 400, "message": "Source and destination locations cannot be identical" }` |
| 409 | Insufficient stock at source | `{ "statusCode": 409, "message": "Insufficient stock at source location" }` |

---

### Execute Physical Cycle Count
- **Method & path:** `POST /api/v1/inventory/cycle-counts`
- **Purpose:** Submits physical stock count values for a warehouse location, calculates variances, and updates stock with atomic ledger entries.
- **Auth / role:** Bearer token; `owner`, `admin`, `manager`, `technician`.
- **Used by screens:** Physical Cycle Count Audit Screen (`/supply/inventory/cycle-count`).

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| body | `locationId` | uuid | yes | Audited location UUID | `"e1f2a3b4-c5d6-7e8f-9a0b-1c2d3e4f5a6b"` |
| body | `counts` | array | yes | Array of item counts | `[{"partId": "p1...", "countedQuantity": 22}]` |
| body | `counts[].partId` | uuid | yes | Part UUID | `"p1a2b3c4-d5e6-7f8a-9b0c-1d2e3f4a5b6c"` |
| body | `counts[].countedQuantity` | number | yes | Min 0 integer | `22` |
| body | `counts[].notes` | string | no | Auditor observation | `"Found extra 2 units in adjacent bin"` |

**Output — success (HTTP 201)**
```json
{
  "auditId": "a9b8c7d6-e5f4-3a2b-1c0d-e1f2a3b4c5d6",
  "locationId": "e1f2a3b4-c5d6-7e8f-9a0b-1c2d3e4f5a6b",
  "totalItemsAudited": 12,
  "discrepanciesCount": 2,
  "completedAt": "2026-10-15T17:00:00.000Z"
}
```

---

### Query Inventory Transaction Ledger
- **Method & path:** `GET /api/v1/inventory/transactions`
- **Purpose:** Returns chronological inventory ledger rows (transfers, adjustments, WO issues, purchase order receipts).
- **Auth / role:** Bearer token; `owner`, `admin`, `manager`, `technician`, `viewer`.
- **Used by screens:** Stock Transaction Ledger Screen (`/supply/inventory/transactions`).

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| query | `partId` | uuid | no | Filter to single part history | `"p1a2b3c4-d5e6-7f8a-9b0c-1d2e3f4a5b6c"` |
| query | `locationId` | uuid | no | Filter to specific warehouse | `"e1f2a3b4-c5d6-7e8f-9a0b-1c2d3e4f5a6b"` |
| query | `limit` | number | no | 1 to 100 (default 50) | `50` |

**Output — success (HTTP 200)**
```json
[
  {
    "id": "tx1a2b3c-d4e5-f6a7-b8c9-d0e1f2a3b4c5",
    "partId": "p1a2b3c4-d5e6-7f8a-9b0c-1d2e3f4a5b6c",
    "locationId": "e1f2a3b4-c5d6-7e8f-9a0b-1c2d3e4f5a6b",
    "transactionType": "ADJUSTMENT",
    "quantity": 5,
    "balanceAfter": 29,
    "user": {
      "firstName": "Alex",
      "lastName": "Vance"
    },
    "createdAt": "2026-10-15T16:00:00.000Z"
  }
]
```

---

## Shared types & enums

```typescript
export interface AdjustInventoryDto {
  partId: string;
  locationId: string;
  quantity: number;
  reason: string;
  notes?: string;
}

export interface TransferInventoryDto {
  partId: string;
  fromLocationId: string;
  toLocationId: string;
  quantity: number;
  notes?: string;
}

export interface CycleCountDto {
  locationId: string;
  counts: Array<{
    partId: string;
    countedQuantity: number;
    notes?: string;
  }>;
}
```

## Status/state transitions
Inventory records have balance transitions governed by atomic database transactions:
`Current Balance` ± `Quantity Delta` = `Balance After`.

## Open questions
- `UNKNOWN — needs confirmation`: Does the system support negative inventory quantities in cases where urgent maintenance consumed parts before the receiving purchase order was recorded?
- `UNKNOWN — needs confirmation`: Are part transfers between sites in different timezones/countries tracked with an "In-Transit" shipping status, or are all transfers immediate intra-facility movements?

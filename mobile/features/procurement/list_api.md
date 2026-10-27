# Procurement — API Specification

### List Purchase Orders
- **Method & path:** `GET /api/v1/procurement/purchase-orders`
- **Purpose:** Retrieves all purchase orders for the active tenant, with support for status filtering, vendor filtering, and pagination.
- **Auth / role:** Bearer token; `owner`, `admin`, `manager`.
- **Used by screens:** Purchase Orders Directory (`/(tabs)/supply/purchase-orders`).

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| header | `Authorization` | string | yes | `Bearer <token>` | `Bearer eyJhbGci...` |
| header | `X-Site-Id` | uuid | no | Scoped site UUID | `a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d` |
| query | `status` | string | no | `"draft"`, `"pending_approval"`, `"approved"`, `"partially_received"`, `"received"`, `"cancelled"` | `"pending_approval"` |
| query | `vendorId` | uuid | no | Filter to specific vendor | `"v1a2b3c4-d5e6-7f8a-9b0c-1d2e3f4a5b6c"` |

**Output — success (HTTP 200)**
```json
[
  {
    "id": "po1a2b3c-d4e5-f6a7-b8c9-d0e1f2a3b4c5",
    "siteId": "a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d",
    "poNumber": "PO-1084",
    "status": "approved",
    "vendorId": "v1a2b3c4-d5e6-7f8a-9b0c-1d2e3f4a5b6c",
    "expectedDate": "2026-10-25T00:00:00.000Z",
    "notes": "Urgent order for assembly line maintenance",
    "createdAt": "2026-10-15T12:00:00.000Z",
    "vendor": {
      "id": "v1a2b3c4-d5e6-7f8a-9b0c-1d2e3f4a5b6c",
      "name": "Grainger Industrial Supply"
    },
    "items": [
      {
        "id": "poi1a2b3-c4d5-e6f7-a8b9-c0d1e2f3a4b5",
        "partId": "p1a2b3c4-d5e6-7f8a-9b0c-1d2e3f4a5b6c",
        "quantityOrdered": 20,
        "quantityReceived": 0,
        "unitCost": 18.5
      }
    ]
  }
]
```
| Field | Type | Nullable | Notes |
|---|---|---|---|
| `id` | uuid | no | Purchase Order UUID |
| `poNumber` | string | no | Order identifier (e.g. `PO-1084`) |
| `status` | enum | no | Current workflow state |
| `vendor` | object | no | Supplier details |
| `items` | array | no | Line items ordered |

**Errors**
| HTTP status | When | Response body shape |
|---|---|---|
| 401 | Unauthorized | `{ "statusCode": 401, "message": "Unauthorized" }` |
| 403 | Forbidden role | `{ "statusCode": 403, "message": "Forbidden resource" }` |

**Side effects:** None.
**Mobile notes:** Stale time: 60 seconds.

---

### Create Purchase Order
- **Method & path:** `POST /api/v1/procurement/purchase-orders`
- **Purpose:** Creates a new draft purchase order with vendor reference and line items.
- **Auth / role:** Bearer token; `owner`, `admin`, `manager`.
- **Used by screens:** Create Purchase Order Form (`/supply/purchase-orders/create`).

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| body | `vendorId` | uuid | yes | Vendor UUID | `"v1a2b3c4-d5e6-7f8a-9b0c-1d2e3f4a5b6c"` |
| body | `poNumber` | string | no | Custom PO number (auto-generated if omitted) | `"PO-2026-99"` |
| body | `expectedDate` | ISO date | no | Expected delivery date | `"2026-10-30T00:00:00.000Z"` |
| body | `notes` | string | no | Delivery instructions | `"Deliver to Dock 4"` |
| body | `items` | array | yes | Min 1 line item | `[{"partId": "p1...", "quantityOrdered": 10, "unitCost": 25.0}]` |

**Output — success (HTTP 201)**
Returns created `PurchaseOrderResponseDto`.

---

### Submit Purchase Order
- **Method & path:** `POST /api/v1/procurement/purchase-orders/{id}/submit`
- **Purpose:** Submits a draft purchase order for administrative approval. Transitions status: `draft` → `pending_approval`.
- **Auth / role:** Bearer token; `owner`, `admin`, `manager`.
- **Used by screens:** Purchase Order Detail Screen (`/supply/purchase-orders/[id]`).

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| path | `id` | uuid | yes | PO UUID | `"po1a2b3c-d4e5-f6a7-b8c9-d0e1f2a3b4c5"` |

**Output — success (HTTP 200)**
Returns updated PO with `status: "pending_approval"`.

---

### Approve Purchase Order
- **Method & path:** `POST /api/v1/procurement/purchase-orders/{id}/approve`
- **Purpose:** Approves a pending purchase order and authorizes shipment. Transitions status: `pending_approval` → `approved`.
- **Auth / role:** Bearer token; `owner`, `admin` only.
- **Used by screens:** Purchase Order Detail Screen (`/supply/purchase-orders/[id]`).

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| path | `id` | uuid | yes | PO UUID | `"po1a2b3c-d4e5-f6a7-b8c9-d0e1f2a3b4c5"` |

**Output — success (HTTP 200)**
Returns updated PO with `status: "approved"`.

---

### Receive Purchase Order Shipment
- **Method & path:** `POST /api/v1/procurement/purchase-orders/{id}/receive`
- **Purpose:** Receives items into warehouse stock. Automatically increments inventory, writes ledger transactions, and advances status to `partially_received` or `received`.
- **Auth / role:** Bearer token; `owner`, `admin`, `manager`.
- **Used by screens:** Receive Parts & Stock Increment Sheet (`/supply/purchase-orders/receive`).

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| path | `id` | uuid | yes | PO UUID | `"po1a2b3c-d4e5-f6a7-b8c9-d0e1f2a3b4c5"` |
| body | `locationId` | uuid | yes | Destination stockroom UUID | `"e1f2a3b4-c5d6-7e8f-9a0b-1c2d3e4f5a6b"` |
| body | `notes` | string | no | Receiving slip memo | `"Delivered via FedEx Freight"` |

**Output — success (HTTP 200)**
```json
{
  "id": "po1a2b3c-d4e5-f6a7-b8c9-d0e1f2a3b4c5",
  "status": "received",
  "receivedAt": "2026-10-15T16:00:00.000Z"
}
```

---

### Cancel Purchase Order
- **Method & path:** `POST /api/v1/procurement/purchase-orders/{id}/cancel`
- **Purpose:** Cancels an unfulfilled order. Transitions status to `cancelled`.
- **Auth / role:** Bearer token; `owner`, `admin`, `manager`.
- **Used by screens:** PO Detail action menu.

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| path | `id` | uuid | yes | PO UUID | `"po1a2b3c-d4e5-f6a7-b8c9-d0e1f2a3b4c5"` |

**Output — success (HTTP 200)**
Returns updated PO with `status: "cancelled"`.

---

### Delete Purchase Order
- **Method & path:** `DELETE /api/v1/procurement/purchase-orders/{id}`
- **Purpose:** Permanently deletes a draft purchase order.
- **Auth / role:** Bearer token; `owner`, `admin`.
- **Used by screens:** PO Detail menu.

**Output — success (HTTP 204)**
Empty body.

---

## Shared types & enums

```typescript
export type PurchaseOrderStatus =
  | "draft"
  | "pending_approval"
  | "approved"
  | "partially_received"
  | "received"
  | "cancelled";

export interface CreatePurchaseOrderItemDto {
  partId: string;
  quantityOrdered: number;
  unitCost: number;
  notes?: string;
}

export interface CreatePurchaseOrderDto {
  vendorId: string;
  poNumber?: string;
  notes?: string;
  expectedDate?: string;
  items: CreatePurchaseOrderItemDto[];
}

export interface ReceivePurchaseOrderDto {
  locationId: string;
  notes?: string;
}
```

## Status/state transitions
- `draft` → `pending_approval`: via `POST /submit` (Manager/Admin)
- `pending_approval` → `approved`: via `POST /approve` (Owner/Admin only)
- `approved` → `partially_received` / `received`: via `POST /receive`
- `draft` or `pending_approval` or `approved` → `cancelled`: via `POST /cancel`

## Open questions
- `UNKNOWN — needs confirmation`: Does the system support partial line item receiving where only a subset of quantities are confirmed in a delivery?

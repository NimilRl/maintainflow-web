# Requests — API Specification

### List all work requests
- **Method & path:** `GET /api/v1/work-requests`
- **Purpose:** Retrieves all submitted work requests for the current tenant/site, including approval status, requester info, and linked asset/location details.
- **Auth / role:** Bearer token required. Allowed roles: `ALL` (requesters see permitted requests, managers see all).
- **Used by screens:** `/(tabs)/requests`

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| header | `X-Site-Id` | string (uuid) | no | Filter to specific site | `"c7a1024e-4b6d-472e-9d2c-c5188f612089"` |

**Output — success (HTTP 200)**
```json
[
  {
    "id": "e812d4fa-6029-45bc-8a47-cf4216834b92",
    "tenantId": "tenant-001",
    "siteId": "site-main-01",
    "title": "Hydraulic line leaking on Press 3",
    "description": "Oil observed pooling beneath primary cylinder seal.",
    "status": "pending",
    "priority": "HIGH",
    "locationId": "loc-bldg-2",
    "assetId": "asset-press-03",
    "requestedById": "usr-john-doe",
    "requestedBy": {
      "id": "usr-john-doe",
      "firstName": "John",
      "lastName": "Doe",
      "email": "johndoe@example.com"
    },
    "location": {
      "id": "loc-bldg-2",
      "name": "Building B - Stamping Line"
    },
    "asset": {
      "id": "asset-press-03",
      "name": "Hydraulic Press #3",
      "assetTag": "AST-PR-003"
    },
    "workOrderId": null,
    "workOrder": null,
    "reviewNotes": null,
    "reviewedById": null,
    "reviewedAt": null,
    "createdAt": "2026-10-15T14:32:00.000Z",
    "updatedAt": "2026-10-15T14:32:00.000Z"
  }
]
```
| Field | Type | Nullable | Notes |
|---|---|---|---|
| `id` | string (uuid) | no | Primary key |
| `title` | string | no | Request summary |
| `description` | string | yes | Details |
| `status` | enum | no | `pending`, `approved`, `declined`, `cancelled` |
| `priority` | enum | yes | `NONE`, `LOW`, `MEDIUM`, `HIGH`, `URGENT` |
| `requestedBy` | object | yes | Requester user profile |
| `asset` | object | yes | Linked asset record |
| `location` | object | yes | Linked location record |
| `workOrder` | object | yes | Created WO if approved |
| `createdAt` | string | no | ISO timestamp |

**Pagination / sorting / filtering:** Array response. Client-side filtered by status (`pending`, `approved`, `declined`) and search string.
**Errors**
| HTTP status | When | Response body shape |
|---|---|---|
| `401` | Unauthenticated | `{ "statusCode": 401, "message": "Unauthorized" }` |

**Side effects:** None.
**Mobile notes:** TanStack Query key: `['/api/v1/work-requests']`. Stale time 30s.

---

### Create a new work request
- **Method & path:** `POST /api/v1/work-requests`
- **Purpose:** Submits a new maintenance request from field staff or operators.
- **Auth / role:** Bearer token required. Allowed roles: `ALL`.
- **Used by screens:** `/(tabs)/requests/new`

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| body | `title` | string | yes | Min 1 char, max 255 chars | `"Cooling pump vibrating loudly"` |
| body | `description` | string | no | Max 2000 chars | `"Bearing vibration noted during shift 2."` |
| body | `locationId` | string (uuid) | no | Valid location UUID | `"loc-bldg-2"` |
| body | `assetId` | string (uuid) | no | Valid asset UUID | `"asset-pump-09"` |
| body | `priority` | enum | no | `NONE`, `LOW`, `MEDIUM`, `HIGH`, `URGENT` | `"HIGH"` |

**Output — success (HTTP 201)**
```json
{
  "id": "e812d4fa-6029-45bc-8a47-cf4216834b92",
  "title": "Cooling pump vibrating loudly",
  "status": "pending",
  "priority": "HIGH",
  "createdAt": "2026-10-15T15:00:00.000Z"
}
```

**Errors**
| HTTP status | When | Response body shape |
|---|---|---|
| `400` | Validation failure | `{ "statusCode": 400, "message": "title is required" }` |
| `401` | Unauthorized | `{ "statusCode": 401, "message": "Unauthorized" }` |

**Side effects:** Dispatches in-app notification to maintenance managers.
**Mobile notes:** Offline-queueable with mutation retry. Invalidates `['/api/v1/work-requests']`.

---

### Retrieve a work request by ID
- **Method & path:** `GET /api/v1/work-requests/{id}`
- **Purpose:** Gets full details of a specific work request including comments and audit timeline.
- **Auth / role:** Bearer token required. Allowed roles: `ALL`.
- **Used by screens:** `/(tabs)/requests/[id]`

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| path | `id` | string (uuid) | yes | Valid work request UUID | `"e812d4fa-6029-45bc-8a47-cf4216834b92"` |

**Output — success (HTTP 200)**
```json
{
  "id": "e812d4fa-6029-45bc-8a47-cf4216834b92",
  "title": "Cooling pump vibrating loudly",
  "description": "Bearing vibration noted during shift 2.",
  "status": "pending",
  "priority": "HIGH",
  "locationId": "loc-bldg-2",
  "assetId": "asset-pump-09",
  "requestedBy": { "id": "u-1", "firstName": "John", "lastName": "Doe" },
  "createdAt": "2026-10-15T15:00:00.000Z",
  "updatedAt": "2026-10-15T15:00:00.000Z"
}
```

---

### Update a pending work request
- **Method & path:** `PATCH /api/v1/work-requests/{id}`
- **Purpose:** Modifies details (title, description, asset, priority) of an unapproved work request.
- **Auth / role:** Bearer token required. Allowed roles: `ADMIN`, `SUPER_ADMIN`, `MAINTENANCE_MANAGER`, or original requester.
- **Used by screens:** `/(tabs)/requests/[id]`

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| path | `id` | string (uuid) | yes | Request UUID | `"e812d4fa-6029-45bc-8a47-cf4216834b92"` |
| body | `title` | string | no | Max 255 chars | `"Updated request title"` |
| body | `description` | string | no | Max 2000 chars | `"Additional description"` |
| body | `priority` | enum | no | `NONE`, `LOW`, `MEDIUM`, `HIGH`, `URGENT` | `"URGENT"` |

**Output — success (HTTP 200)**
```json
{
  "id": "e812d4fa-6029-45bc-8a47-cf4216834b92",
  "status": "pending",
  "priority": "URGENT",
  "updatedAt": "2026-10-15T15:30:00.000Z"
}
```

---

### Add a comment to a work request
- **Method & path:** `POST /api/v1/work-requests/{id}/comments`
- **Purpose:** Appends a message or clarification to the discussion timeline.
- **Auth / role:** Bearer token required. Allowed roles: `ALL`.
- **Used by screens:** `/(tabs)/requests/[id]`

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| path | `id` | string (uuid) | yes | Request UUID | `"e812d4fa-6029-45bc-8a47-cf4216834b92"` |
| body | `comment` | string | yes | 1–1000 chars | `"Can you specify which pump motor section?"` |

**Output — success (HTTP 201)**
```json
{
  "id": "comment-9921",
  "requestId": "e812d4fa-6029-45bc-8a47-cf4216834b92",
  "authorId": "usr-reviewer-01",
  "comment": "Can you specify which pump motor section?",
  "createdAt": "2026-10-15T15:35:00.000Z"
}
```

---

### Approve a work request and convert it into a Work Order
- **Method & path:** `POST /api/v1/work-requests/{id}/approve`
- **Purpose:** Transitions a pending request to approved status, increments the work order counter, and generates a corresponding Work Order linking asset and location.
- **Auth / role:** Bearer token required. Allowed roles: `ADMIN`, `SUPER_ADMIN`, `MAINTENANCE_MANAGER`, `PLANT_MANAGER`.
- **Used by screens:** `/(tabs)/requests/[id]`, `/(tabs)/requests` (quick swipe)

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| path | `id` | string (uuid) | yes | Request UUID | `"e812d4fa-6029-45bc-8a47-cf4216834b92"` |
| body | `reviewNotes` | string | no | Max 500 chars | `"Approved for immediate repair. Dispatching tech."` |

**Output — success (HTTP 201)**
```json
{
  "id": "e812d4fa-6029-45bc-8a47-cf4216834b92",
  "status": "approved",
  "workOrderId": "wo-uuid-8832",
  "workOrder": {
    "id": "wo-uuid-8832",
    "woNumber": "WO-1049",
    "title": "Cooling pump vibrating loudly"
  },
  "reviewNotes": "Approved for immediate repair. Dispatching tech.",
  "reviewedAt": "2026-10-15T15:40:00.000Z"
}
```
| Field | Type | Nullable | Notes |
|---|---|---|---|
| `workOrderId` | string | no | Generated Work Order UUID |
| `workOrder.woNumber` | string | no | Generated display number (e.g. `WO-1049`) |

**Side effects:** Work Order created; notification dispatched to assigned technician; work order cache invalidated.

---

### Decline a work request
- **Method & path:** `POST /api/v1/work-requests/{id}/decline`
- **Purpose:** Transitions a pending request to declined status with reviewer explanation notes.
- **Auth / role:** Bearer token required. Allowed roles: `ADMIN`, `SUPER_ADMIN`, `MAINTENANCE_MANAGER`, `PLANT_MANAGER`.
- **Used by screens:** `/(tabs)/requests/[id]/decline`

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| path | `id` | string (uuid) | yes | Request UUID | `"e812d4fa-6029-45bc-8a47-cf4216834b92"` |
| body | `reviewNotes` | string | no | Max 500 chars | `"Duplicate of existing open work order WO-1041."` |

**Output — success (HTTP 201)**
```json
{
  "id": "e812d4fa-6029-45bc-8a47-cf4216834b92",
  "status": "declined",
  "reviewNotes": "Duplicate of existing open work order WO-1041.",
  "reviewedAt": "2026-10-15T15:42:00.000Z"
}
```

---

## Shared types & enums

### RequestStatus
```typescript
export type RequestStatus = 'pending' | 'approved' | 'declined' | 'cancelled';
```

### WorkOrderPriority
```typescript
export type Priority = 'NONE' | 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
```

---

## Status/state transitions
- `pending` ➔ `approved` (Triggered by Manager via `/approve`; creates Work Order).
- `pending` ➔ `declined` (Triggered by Manager via `/decline` with mandatory reason).
- `pending` ➔ `cancelled` (Triggered by Requester or Manager).
- Approved and declined states are terminal.

---

## Open questions
- `UNKNOWN — needs confirmation`: Can requesters cancel their own requests before a manager reviews them via mobile?
- `UNKNOWN — needs confirmation`: Does `POST /api/v1/work-requests` accept multipart image attachments directly, or must photos be uploaded via `POST /api/v1/attachments` first?

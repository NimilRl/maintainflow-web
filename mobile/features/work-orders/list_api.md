# Work Orders — API Specification

### List all work orders
- **Method & path:** `GET /api/v1/work-orders`
- **Purpose:** Retrieves paginated work orders with filtering by status, priority, category, asset, assignee, and dates.
- **Auth / role:** Bearer token required. Allowed roles: `ALL`.
- **Used by screens:** `/(tabs)/work-orders`, `/(tabs)/work-orders/calendar`, `/(tabs)/work-orders/workload`

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| query | `status` | string | no | `open`, `in_progress`, `on_hold`, `complete`, `cancelled` | `"open"` |
| query | `priority` | string | no | `none`, `low`, `medium`, `high` | `"high"` |
| query | `assetId` | string (uuid) | no | Valid asset UUID | `"a4f210e8-0b5c-4a37-bce4-64893701639d"` |
| query | `assigneeId` | string (uuid) | no | Valid user UUID | `"usr-01"` |
| query | `page` | number | no | Min 1 | `1` |
| query | `pageSize` | number | no | Min 1, max 100 | `50` |
| header | `X-Site-Id` | string (uuid) | no | Filter to specific site | `"c7a1024e-4b6d-472e-9d2c-c5188f612089"` |

**Output — success (HTTP 200)**
```json
{
  "data": [
    {
      "id": "wo-1049",
      "tenantId": "tenant-001",
      "siteId": "c7a1024e-4b6d-472e-9d2c-c5188f612089",
      "woNumber": "WO-1049",
      "title": "Replace conveyor motor drive belt",
      "description": "Bearing vibration noted during shift 2.",
      "priority": "high",
      "workType": "corrective",
      "status": "in_progress",
      "dueDate": "2026-10-18T17:00:00.000Z",
      "startDate": "2026-10-16T08:00:00.000Z",
      "startedAt": "2026-10-16T08:15:00.000Z",
      "completedAt": null,
      "estimatedHours": 3.5,
      "estimatedMinutes": 0,
      "requiresApproval": false,
      "approvalStatus": "not_applicable",
      "category": { "id": "cat-01", "name": "Mechanical" },
      "location": { "id": "loc-01", "name": "Packaging Line B" },
      "assets": [{ "assetId": "ast-01", "asset": { "id": "ast-01", "name": "Conveyor 3", "assetTag": "AST-003" } }],
      "assignees": [{ "userId": "usr-01", "user": { "id": "usr-01", "firstName": "Carlos", "lastName": "Mendoza" } }],
      "createdAt": "2026-10-15T10:00:00.000Z",
      "updatedAt": "2026-10-16T08:15:00.000Z"
    }
  ],
  "meta": { "page": 1, "pageSize": 50, "total": 1 }
}
```

---

### Create a work order
- **Method & path:** `POST /api/v1/work-orders`
- **Purpose:** Creates a new work order, optionally cloning checklist procedures from a template.
- **Auth / role:** Bearer token required. Allowed roles: `ADMIN`, `SUPER_ADMIN`, `MAINTENANCE_MANAGER`, `TECHNICIAN`.
- **Used by screens:** `/(tabs)/work-orders/new`

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| body | `title` | string | yes | 1–255 characters | `"Emergency compressor shutdown check"` |
| body | `description` | string | no | Max 5000 characters | `"Compressor tripped on high thermal limit."` |
| body | `priority` | enum | no | `none`, `low`, `medium`, `high` | `"high"` |
| body | `workType` | enum | no | `corrective`, `preventive`, `inspection`, `emergency`, `other` | `"emergency"` |
| body | `assetId` | string (uuid) | no | Valid asset UUID | `"ast-01"` |
| body | `locationId` | string (uuid) | no | Valid location UUID | `"loc-01"` |
| body | `categoryId` | string (uuid) | no | Valid category UUID | `"cat-01"` |
| body | `templateId` | string (uuid) | no | Valid template UUID | `"tpl-001"` |
| body | `dueDate` | string (ISO) | no | Valid ISO 8601 date | `"2026-10-18T17:00:00.000Z"` |
| body | `estimatedHours`| number | no | Number >= 0 | `2.5` |
| body | `assigneeUserIds`| array (string)| no| Array of user UUIDs | `["usr-01"]` |

**Output — success (HTTP 201)**
```json
{
  "id": "wo-1050",
  "woNumber": "WO-1050",
  "title": "Emergency compressor shutdown check",
  "status": "open",
  "priority": "high",
  "workType": "emergency",
  "createdAt": "2026-10-16T15:00:00.000Z"
}
```

---

### Get work order detail by ID
- **Method & path:** `GET /api/v1/work-orders/{id}`
- **Purpose:** Retrieves complete work order record including assignees, assets, procedures, time logs, and costs.
- **Auth / role:** Bearer token required. Allowed roles: `ALL`.
- **Used by screens:** `/(tabs)/work-orders/[id]`

---

### Update a work order
- **Method & path:** `PATCH /api/v1/work-orders/{id}`
- **Purpose:** Updates work order fields (title, description, dates, priority, estimated hours).
- **Auth / role:** Bearer token required. Allowed roles: `ADMIN`, `SUPER_ADMIN`, `MAINTENANCE_MANAGER`, `TECHNICIAN`.
- **Used by screens:** `/(tabs)/work-orders/[id]/edit`

---

### Delete a work order
- **Method & path:** `DELETE /api/v1/work-orders/{id}`
- **Purpose:** Soft-deletes a work order.
- **Auth / role:** Bearer token required. Allowed roles: `ADMIN`, `SUPER_ADMIN`, `MAINTENANCE_MANAGER`.
- **Used by screens:** `/(tabs)/work-orders/[id]`

---

### Bulk status update
- **Method & path:** `POST /api/v1/work-orders/bulk-status`
- **Purpose:** Updates status across multiple selected work orders simultaneously.
- **Auth / role:** Bearer token required. Allowed roles: `ADMIN`, `SUPER_ADMIN`, `MAINTENANCE_MANAGER`.
- **Used by screens:** `/(tabs)/work-orders` (Multi-select bulk bar)

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| body | `ids` | array (string) | yes | Array of 1–100 work order UUIDs | `["wo-1049", "wo-1050"]` |
| body | `status` | enum | yes | `open`, `in_progress`, `on_hold`, `complete`, `cancelled` | `"complete"` |

**Output — success (HTTP 200)**
```json
{ "updatedCount": 2 }
```

---

### Status transitions
- `POST /api/v1/work-orders/{id}/start`: Transitions status to `in_progress`, sets `startedAt` timestamp.
- `POST /api/v1/work-orders/{id}/complete`: Transitions status to `complete`, verifies mandatory checklist items, sets `completedAt`.
- `POST /api/v1/work-orders/{id}/hold`: Transitions status to `on_hold`.
- `POST /api/v1/work-orders/{id}/cancel`: Transitions status to `cancelled`.
- `POST /api/v1/work-orders/{id}/reopen`: Reopens a completed/cancelled work order back to `open`.
- `POST /api/v1/work-orders/{id}/duplicate`: Clones work order into a fresh record.

---

### Labor timer operations
- **Method & path:** `POST /api/v1/work-orders/{id}/timer/start`
- **Purpose:** Begins a live labor tracking session for caller.
- **Method & path:** `POST /api/v1/work-orders/{id}/timer/stop`
- **Purpose:** Stops active labor tracking session and logs duration into time logs.
- **Method & path:** `POST /api/v1/work-orders/{id}/time-logs/manual`
- **Purpose:** Manually records labor hours, technician, and notes without running a stopwatch.

---

### Spare parts & inventory consumption
- **Method & path:** `POST /api/v1/work-orders/{id}/parts` (Links spare part to work order)
- **Method & path:** `DELETE /api/v1/work-orders/{id}/parts/{partId}` (Unlinks part)
- **Method & path:** `POST /api/v1/work-orders/{id}/parts/{partId}/consume`
- **Purpose:** Decrements warehouse inventory stock by specified quantity and appends cost to work order grand total.

**Input (`POST /consume`)**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| path | `id` | string (uuid) | yes | Work order UUID | `"wo-1049"` |
| path | `partId` | string (uuid) | yes | Part UUID | `"part-9912"` |
| body | `quantity` | number | yes | Number > 0 | `2` |

---

### Procedure checklist execution
- **Method & path:** `GET /api/v1/work-orders/{id}/procedures` (Lists checklist procedures)
- **Method & path:** `POST /api/v1/work-orders/{id}/procedures` (Adds a custom procedure)
- **Method & path:** `PATCH /api/v1/work-orders/{id}/procedures/{procedureId}/items/{itemId}`
- **Purpose:** Toggles or checks off an individual checklist task item with immediate optimistic UI update.

**Input (`PATCH /items/{itemId}`)**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| path | `id` | string (uuid) | yes | Work Order UUID | `"wo-1049"` |
| path | `procedureId` | string (uuid) | yes | Procedure UUID | `"proc-01"` |
| path | `itemId` | string (uuid) | yes | Item UUID | `"item-03"` |
| body | `isCompleted` | boolean | yes | `true` or `false` | `true` |

---

### Digital touch signature
- **Method & path:** `POST /api/v1/work-orders/{id}/sign`
- **Purpose:** Uploads vector or PNG signature capture, records signer name/title, and marks work order as signed.
- **Auth / role:** Bearer token required. Allowed roles: `ALL`.
- **Used by screens:** `/(tabs)/work-orders/[id]/sign`

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| path | `id` | string (uuid) | yes | Work order UUID | `"wo-1049"` |
| body | `signatureData` | string | yes | Base64 PNG data or signature stroke vector | `"data:image/png;base64,iVBORw0KGgo..."` |
| body | `signerName` | string | yes | 1–100 characters | `"Jane Doe"` |
| body | `signerTitle` | string | no | Max 100 characters | `"Plant Operations Lead"` |

**Output — success (HTTP 200)**
```json
{
  "id": "wo-1049",
  "isSigned": true,
  "signatureUrl": "https://cdn.example.com/signatures/wo-1049-sig.png",
  "signedBy": "Jane Doe",
  "signedAt": "2026-10-16T16:00:00.000Z"
}
```

---

### Cost tracking & reversal
- `POST /api/v1/work-orders/{id}/costs`: Records external contractor, rental, or miscellaneous costs.
- `GET /api/v1/work-orders/{id}/costs`: Lists itemized costs.
- `POST /api/v1/work-orders/{id}/costs/{costId}/reverse`: Reverses an erroneous cost entry with mandatory audit explanation.

---

### Discussion & comments
- `POST /api/v1/work-orders/{id}/comments`: Appends text note, photo attachment, or voice transcript to discussion thread.

---

### History & audit log
- `GET /api/v1/work-orders/{id}/history`: Returns complete immutable timeline of state transitions, technician assignments, and field edits.

---

## Shared types & enums

### WorkOrderStatus
```typescript
export type WorkOrderStatus = 'open' | 'in_progress' | 'on_hold' | 'complete' | 'cancelled';
```

### Priority
```typescript
export type Priority = 'none' | 'low' | 'medium' | 'high';
```

### WorkType
```typescript
export type WorkType = 'corrective' | 'preventive' | 'inspection' | 'emergency' | 'other';
```

---

## Status/state transitions
```
[open] ────(start)────► [in_progress] ────(complete)────► [complete]
  │                           │
(cancel)                    (hold)
  │                           ▼
  ▼                       [on_hold] ────(start)────► [in_progress]
[cancelled]                   │
                              └───(cancel)────► [cancelled]

[complete] / [cancelled] ────(reopen)────► [open]
```
- Technicians and managers can trigger transitions. `Complete` checks mandatory procedure checklist items.

---

## Open questions
- `UNKNOWN — needs confirmation`: What is the maximum file size permitted for photo attachments uploaded directly from mobile camera?
- `UNKNOWN — needs confirmation`: Does the background labor timer require GPS location stamping upon start and stop?

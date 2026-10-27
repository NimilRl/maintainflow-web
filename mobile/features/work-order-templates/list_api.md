# Work Order Templates — API Specification

### List templates
- **Method & path:** `GET /api/v1/work-orders/templates`
- **Purpose:** Retrieves all reusable work order templates, default values, and embedded procedure checklists.
- **Auth / role:** Bearer token required. Allowed roles: `ALL`.
- **Used by screens:** `/(tabs)/work-orders/templates`, `/(tabs)/work-orders/templates/[id]`, WO creation template pickers

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| query | `search` | string | no | Case-insensitive name filter, max 255 | `"HVAC Inspection"` |
| header | `X-Site-Id` | string (uuid) | no | Current active site context | `"c7a1024e-4b6d-472e-9d2c-c5188f612089"` |

**Output — success (HTTP 200)**
```json
[
  {
    "id": "tpl-001",
    "tenantId": "tenant-001",
    "name": "Chiller 90-Day Preventive Inspection",
    "defaultTitle": "Quarterly Chiller PM & Compressor Check",
    "defaultDescription": "Perform refrigerant pressure readings, oil level inspection, and coil cleaning.",
    "defaultCategoryId": "cat-hvac-01",
    "defaultPriority": "HIGH",
    "createdBy": "usr-01",
    "createdAt": "2026-01-10T10:00:00.000Z",
    "updatedAt": "2026-01-10T10:00:00.000Z",
    "procedures": [
      {
        "name": "Safety & Pre-Inspection",
        "items": [
          { "name": "Verify Lockout / Tagout applied", "isRequired": true },
          { "name": "Inspect refrigerant sight glass", "isRequired": false }
        ]
      }
    ]
  }
]
```
| Field | Type | Nullable | Notes |
|---|---|---|---|
| `id` | string (uuid) | no | Template UUID |
| `name` | string | no | Template display name |
| `defaultTitle` | string | yes | Default title pre-populated on WO |
| `defaultDescription` | string | yes | Default description |
| `defaultCategoryId` | string (uuid) | yes | Pre-set category |
| `defaultPriority` | string | yes | `none`, `low`, `medium`, `high` |
| `procedures` | array | yes | Embedded procedures and checklist tasks |

**Errors**
| HTTP status | When | Response body shape |
|---|---|---|
| `401` | Unauthorized | `{ "statusCode": 401, "message": "Unauthorized" }` |

**Side effects:** None.
**Mobile notes:** TanStack Query key: `['/api/v1/work-orders/templates']`. Stale time 24 hours (templates change infrequently).

---

### Create template
- **Method & path:** `POST /api/v1/work-orders/templates`
- **Purpose:** Saves a new work order template blueprint with procedural checklist items.
- **Auth / role:** Bearer token required. Allowed roles: `ADMIN`, `SUPER_ADMIN`, `MAINTENANCE_MANAGER`.
- **Used by screens:** `/(tabs)/work-orders/templates/new`

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| body | `name` | string | yes | 1–255 characters | `"Emergency Generator Monthly Test"` |
| body | `defaultTitle` | string | no | Max 255 characters | `"Monthly Generator Load Bank Run"` |
| body | `defaultDescription` | string | no | Multi-line text | `"30-minute full load transfer test."` |
| body | `defaultCategoryId` | string (uuid) | no | Valid category UUID | `"cat-elec-01"` |
| body | `defaultPriority` | enum | no | `NONE`, `LOW`, `MEDIUM`, `HIGH`, `URGENT` | `"HIGH"` |
| body | `procedures` | array | no | Array of procedure objects with items | `[{ "name": "Pre-Check", "items": [{ "name": "Check fuel level", "isRequired": true }] }]` |

**Output — success (HTTP 201)**
```json
{
  "id": "tpl-002",
  "name": "Emergency Generator Monthly Test",
  "defaultTitle": "Monthly Generator Load Bank Run",
  "createdAt": "2026-10-15T15:00:00.000Z"
}
```

**Errors**
| HTTP status | When | Response body shape |
|---|---|---|
| `400` | Validation error | `{ "statusCode": 400, "message": "Name is required" }` |
| `403` | Forbidden | `{ "statusCode": 403, "message": "Forbidden resource" }` |

**Side effects:** Templates cache invalidated.

---

### Update template
- **Method & path:** `PATCH /api/v1/work-orders/templates/{id}`
- **Purpose:** Updates an existing template's name, defaults, or procedural checklist.
- **Auth / role:** Bearer token required. Allowed roles: `ADMIN`, `SUPER_ADMIN`, `MAINTENANCE_MANAGER`.
- **Used by screens:** `/(tabs)/work-orders/templates/[id]/edit`

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| path | `id` | string (uuid) | yes | Template UUID | `"tpl-001"` |
| body | `name` | string | no | 1–255 chars | `"Chiller 90-Day PM (Updated)"` |
| body | `defaultTitle` | string | no | Max 255 chars | `"Quarterly Chiller PM"` |
| body | `defaultPriority` | enum | no | Valid priority enum | `"HIGH"` |
| body | `procedures` | array | no | Updated procedures structure | `[...]` |

**Output — success (HTTP 200)**
```json
{
  "id": "tpl-001",
  "name": "Chiller 90-Day PM (Updated)",
  "updatedAt": "2026-10-15T15:30:00.000Z"
}
```

---

### Delete template
- **Method & path:** `DELETE /api/v1/work-orders/templates/{id}`
- **Purpose:** Permanently deletes a template. Existing work orders created from this template remain unaffected.
- **Auth / role:** Bearer token required. Allowed roles: `ADMIN`, `SUPER_ADMIN`, `MAINTENANCE_MANAGER`.
- **Used by screens:** `/(tabs)/work-orders/templates`

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| path | `id` | string (uuid) | yes | Template UUID | `"tpl-001"` |

**Output — success (HTTP 204)**
*No content.*

---

## Shared types & enums

### CreateTemplateProcedureDto
```typescript
export interface CreateTemplateProcedureDto {
  name: string;
  items?: CreateTemplateProcedureItemDto[];
}
```

### CreateTemplateProcedureItemDto
```typescript
export interface CreateTemplateProcedureItemDto {
  name: string;
  isRequired?: boolean;
}
```

---

## Status/state transitions
- Templates are static blueprints. When a work order is instantiated from a template, the template procedures are cloned as active checklist tasks onto the work order.

---

## Open questions
- `UNKNOWN — needs confirmation`: Can templates specify default estimated durations or default assigned teams?
- `UNKNOWN — needs confirmation`: Does updating a template alter work orders that were previously created from that template?

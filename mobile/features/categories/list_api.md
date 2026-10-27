# Categories — API Specification

### List Categories
- **Method & path:** `GET /api/v1/categories`
- **Purpose:** Retrieves all category classification tags for the tenant.
- **Auth / role:** Bearer token; `owner`, `admin`, `manager`, `technician`, `viewer`.
- **Used by screens:** Categories Directory Screen (`/(tabs)/admin/categories`), Work Order / Asset form pickers.

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| header | `Authorization` | string | yes | `Bearer <token>` | `Bearer eyJhbGci...` |

**Output — success (HTTP 200)**
```json
[
  {
    "id": "c1a2b3c4-d5e6-7f8a-9b0c-1d2e3f4a5b6c",
    "tenantId": "e0a1b2c3-d4e5-f6a7-b8c9-d0e1f2a3b4c5",
    "name": "Electrical",
    "color": "#F59E0B",
    "description": "Wiring, panels, switchgear, and lighting systems",
    "createdAt": "2026-01-15T10:00:00.000Z",
    "updatedAt": "2026-06-10T14:30:00.000Z"
  }
]
```
| Field | Type | Nullable | Notes |
|---|---|---|---|
| `id` | uuid | no | Category UUID |
| `name` | string | no | Category label (1–100 chars) |
| `color` | string | yes | Color hex code or token name |
| `description` | string | yes | Max 500 characters |

**Pagination / sorting / filtering:** Unpaginated; sorted by `name ASC`.

**Errors**
| HTTP status | When | Response body shape |
|---|---|---|
| 401 | Missing or expired auth token | `{ "statusCode": 401, "message": "Unauthorized" }` |

**Side effects:** None.
**Mobile notes:** Highly cacheable. Stale time: 10 minutes.

---

### Create Category
- **Method & path:** `POST /api/v1/categories`
- **Purpose:** Creates a new category classification tag.
- **Auth / role:** Bearer token; `owner`, `admin`, `manager`.
- **Used by screens:** Create / Edit Category Sheet (`/admin/categories/manage-sheet`).

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| body | `name` | string | yes | 1–100 characters | `"HVAC"` |
| body | `color` | string | no | Color hex or string | `"#0891B2"` |
| body | `description` | string | no | Max 500 characters | `"Chillers, boilers, ventilation"` |

**Output — success (HTTP 201)**
```json
{
  "id": "c2a3b4c5-d6e7-8f9a-0b1c-2d3e4f5a6b7c",
  "name": "HVAC",
  "color": "#0891B2",
  "description": "Chillers, boilers, ventilation",
  "createdAt": "2026-10-15T17:00:00.000Z"
}
```

**Errors**
| HTTP status | When | Response body shape |
|---|---|---|
| 400 | Validation error on name | `{ "statusCode": 400, "message": "Name is required" }` |
| 409 | Category name already exists | `{ "statusCode": 409, "message": "Category name already exists" }` |

---

### Update Category
- **Method & path:** `PATCH /api/v1/categories/{id}`
- **Purpose:** Modifies category name, color indicator, or description.
- **Auth / role:** Bearer token; `owner`, `admin`, `manager`.
- **Used by screens:** Create / Edit Category Sheet (`/admin/categories/manage-sheet`).

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| path | `id` | uuid | yes | Category UUID | `"c1a2b3c4-d5e6-7f8a-9b0c-1d2e3f4a5b6c"` |
| body | `name` | string | no | 1–100 characters | `"Electrical & Instrumentation"` |
| body | `color` | string | no | Color string | `"#10B981"` |
| body | `description` | string | no | Max 500 characters | `"Includes PLC and SCADA wiring"` |

**Output — success (HTTP 200)**
Returns updated `Category` object.

---

### Delete Category
- **Method & path:** `DELETE /api/v1/categories/{id}`
- **Purpose:** Deletes category tag from tenant.
- **Auth / role:** Bearer token; `owner`, `admin`, `manager`.
- **Used by screens:** Categories Directory Screen (`/(tabs)/admin/categories`).

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| path | `id` | uuid | yes | Category UUID | `"c1a2b3c4-d5e6-7f8a-9b0c-1d2e3f4a5b6c"` |

**Output — success (HTTP 204)**
Empty body.

**Errors**
| HTTP status | When | Response body shape |
|---|---|---|
| 404 | Category not found | `{ "statusCode": 404, "message": "Category not found" }` |

---

## Shared types & enums

```typescript
export interface Category {
  id: string;
  tenantId?: string;
  name: string;
  color?: string | null;
  description?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateCategoryDto {
  name: string;
  color?: string;
  description?: string;
}

export interface UpdateCategoryDto {
  name?: string;
  color?: string;
  description?: string;
}
```

## Status/state transitions
Categories do not have a state machine.

## Open questions
- `UNKNOWN — needs confirmation`: When a category is deleted, are referencing work orders and assets set to `null` or does deletion get blocked if items are attached?

# Vendors — API Specification

### List all vendors
- **Method & path:** `GET /api/v1/vendors`
- **Purpose:** Retrieves all equipment suppliers, service contractors, and parts vendors for the caller's tenant.
- **Auth / role:** Bearer token required. Allowed roles: `ALL`.
- **Used by screens:** `/(tabs)/procurement/vendors`, PO creation vendor selectors

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| header | `Authorization` | string | yes | Bearer JWT token | `"Bearer eyJhbGciOi..."` |

**Output — success (HTTP 200)**
```json
[
  {
    "id": "v-uuid-001",
    "tenantId": "tenant-001",
    "name": "Grainger Industrial Supply",
    "contact": "Sarah Jenkins",
    "email": "sarah.j@grainger.com",
    "phone": "5551234567",
    "createdAt": "2026-01-10T10:00:00.000Z",
    "updatedAt": "2026-01-10T10:00:00.000Z"
  }
]
```
| Field | Type | Nullable | Notes |
|---|---|---|---|
| `id` | string (uuid) | no | Vendor UUID |
| `name` | string | no | Vendor company name |
| `contact` | string | yes | Primary contact name |
| `email` | string | yes | Valid email format |
| `phone` | string | yes | 10-digit phone string |

**Errors**
| HTTP status | When | Response body shape |
|---|---|---|
| `401` | Unauthorized | `{ "statusCode": 401, "message": "Unauthorized" }` |

**Side effects:** None.
**Mobile notes:** TanStack Query key: `['/api/v1/vendors']`. Stale time 15 minutes.

---

### Create a new vendor
- **Method & path:** `POST /api/v1/vendors`
- **Purpose:** Adds a new parts or service vendor to the tenant directory.
- **Auth / role:** Bearer token required. Allowed roles: `ADMIN`, `SUPER_ADMIN`, `MAINTENANCE_MANAGER`, `PROCUREMENT`.
- **Used by screens:** `/(vendors)/new`

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| body | `name` | string | yes | 1–100 characters | `"Applied Industrial Technologies"` |
| body | `contact` | string | no | Max 100 characters | `"Mark Spencer"` |
| body | `email` | string | no | Valid email format, max 100 | `"mspencer@applied.com"` |
| body | `phone` | string | no | 10 digits regex `^\d{10}$` | `"5559876543"` |

**Output — success (HTTP 201)**
```json
{
  "id": "v-uuid-002",
  "name": "Applied Industrial Technologies",
  "contact": "Mark Spencer",
  "email": "mspencer@applied.com",
  "phone": "5559876543",
  "createdAt": "2026-10-15T15:00:00.000Z"
}
```

**Errors**
| HTTP status | When | Response body shape |
|---|---|---|
| `400` | Duplicate name or validation failure | `{ "statusCode": 400, "message": "Vendor name already exists" }` |

**Side effects:** Vendors cache invalidated.

---

### Retrieve a vendor by ID
- **Method & path:** `GET /api/v1/vendors/{id}`
- **Purpose:** Fetches full profile details for a specific vendor.
- **Auth / role:** Bearer token required. Allowed roles: `ALL`.
- **Used by screens:** `/(vendors)/[id]`

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| path | `id` | string (uuid) | yes | Vendor UUID | `"v-uuid-001"` |

**Output — success (HTTP 200)**
```json
{
  "id": "v-uuid-001",
  "name": "Grainger Industrial Supply",
  "contact": "Sarah Jenkins",
  "email": "sarah.j@grainger.com",
  "phone": "5551234567",
  "createdAt": "2026-01-10T10:00:00.000Z",
  "updatedAt": "2026-01-10T10:00:00.000Z"
}
```

---

### Update vendor details
- **Method & path:** `PATCH /api/v1/vendors/{id}`
- **Purpose:** Updates supplier details (name, contact, email, phone).
- **Auth / role:** Bearer token required. Allowed roles: `ADMIN`, `SUPER_ADMIN`, `MAINTENANCE_MANAGER`.
- **Used by screens:** `/(vendors)/[id]/edit`

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| path | `id` | string (uuid) | yes | Vendor UUID | `"v-uuid-001"` |
| body | `name` | string | no | 1–100 chars | `"Grainger Industrial Supply - Branch 42"` |
| body | `contact` | string | no | Max 100 chars | `"Sarah Jenkins"` |
| body | `email` | string | no | Valid email | `"sarah.j@grainger.com"` |
| body | `phone` | string | no | 10 digits | `"5551234567"` |

**Output — success (HTTP 200)**
```json
{
  "id": "v-uuid-001",
  "name": "Grainger Industrial Supply - Branch 42",
  "updatedAt": "2026-10-15T15:30:00.000Z"
}
```

---

### Delete vendor
- **Method & path:** `DELETE /api/v1/vendors/{id}`
- **Purpose:** Deletes a vendor record from the directory.
- **Auth / role:** Bearer token required. Allowed roles: `ADMIN`, `SUPER_ADMIN`.
- **Used by screens:** `/(tabs)/procurement/vendors`

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| path | `id` | string (uuid) | yes | Vendor UUID | `"v-uuid-001"` |

**Output — success (HTTP 204)**
*No content.*

---

### Add vendor contact
- **Method & path:** `POST /api/v1/vendors/{id}/contacts`
- **Purpose:** Creates a new contact person associated with this vendor (sales rep, technician, account manager).
- **Auth / role:** Bearer token required. Allowed roles: `ADMIN`, `SUPER_ADMIN`, `MAINTENANCE_MANAGER`.
- **Used by screens:** `/(vendors)/[id]/contacts/new`

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| path | `id` | string (uuid) | yes | Vendor UUID | `"v-uuid-001"` |
| body | `name` | string | yes | 1–100 chars | `"David Miller"` |
| body | `title` | string | no | Max 100 chars | `"Field Service Technician"` |
| body | `email` | string | no | Valid email | `"dmiller@grainger.com"` |
| body | `phone` | string | no | Phone string | `"+1-555-0199"` |

**Output — success (HTTP 201)**
```json
{
  "id": "vc-9912",
  "vendorId": "v-uuid-001",
  "name": "David Miller",
  "title": "Field Service Technician",
  "email": "dmiller@grainger.com",
  "phone": "+1-555-0199",
  "createdAt": "2026-10-15T15:40:00.000Z"
}
```

---

### List vendor contacts
- **Method & path:** `GET /api/v1/vendors/{id}/contacts`
- **Purpose:** Returns all contact persons recorded for this vendor.
- **Auth / role:** Bearer token required. Allowed roles: `ALL`.
- **Used by screens:** `/(vendors)/[id]`

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| path | `id` | string (uuid) | yes | Vendor UUID | `"v-uuid-001"` |

**Output — success (HTTP 200)**
```json
[
  {
    "id": "vc-9912",
    "vendorId": "v-uuid-001",
    "name": "David Miller",
    "title": "Field Service Technician",
    "email": "dmiller@grainger.com",
    "phone": "+1-555-0199"
  }
]
```

---

### Delete vendor contact
- **Method & path:** `DELETE /api/v1/vendors/{id}/contacts/{contactId}`
- **Purpose:** Permanently removes a contact person from this vendor.
- **Auth / role:** Bearer token required. Allowed roles: `ADMIN`, `SUPER_ADMIN`, `MAINTENANCE_MANAGER`.
- **Used by screens:** `/(vendors)/[id]`

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| path | `id` | string (uuid) | yes | Vendor UUID | `"v-uuid-001"` |
| path | `contactId` | string (uuid) | yes | Contact UUID | `"vc-9912"` |

**Output — success (HTTP 204)**
*No content.*

---

## Shared types & enums

### Vendor
```typescript
export interface Vendor {
  id: string;
  tenantId?: string;
  name: string;
  contact?: string | null;
  email?: string | null;
  phone?: string | null;
  createdAt?: string;
  updatedAt?: string;
}
```

---

## Status/state transitions
- Vendors and contacts are directory entities without lifecycle status states.

---

## Open questions
- `UNKNOWN — needs confirmation`: Does phone validation strictly enforce 10 digits globally or should international phone prefixes (`+country code`) be supported for multinational suppliers?
- `UNKNOWN — needs confirmation`: Can a vendor be associated with multiple warehouse sites or are vendors tenant-wide?

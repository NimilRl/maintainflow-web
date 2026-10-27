# Sites — API Specification

### List tenant sites
- **Method & path:** `GET /api/v1/sites`
- **Purpose:** Lists all facility sites configured under the current tenant organization, with counts of associated users and assets.
- **Auth / role:** Bearer token required. Allowed roles: `ALL`.
- **Used by screens:** `/(settings)/sites`, Site switcher dropdown in header

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| query | `page` | number | no | Min 1 | `1` |
| query | `limit` | number | no | Min 1, max 100 | `50` |
| query | `search` | string | no | Case-insensitive name filter | `"Austin"` |

**Output — success (HTTP 200)**
```json
{
  "items": [
    {
      "id": "c7a1024e-4b6d-472e-9d2c-c5188f612089",
      "tenantId": "tenant-001",
      "name": "Austin Manufacturing Plant",
      "address": "900 Industrial Pkwy, Austin, TX 78744",
      "timezone": "America/Chicago",
      "publicKey": "pk_site_austin_8832a",
      "createdAt": "2026-01-10T08:00:00.000Z",
      "updatedAt": "2026-01-10T08:00:00.000Z",
      "_count": {
        "assets": 142,
        "userSiteAccess": 28
      }
    }
  ],
  "total": 1,
  "page": 1,
  "limit": 50
}
```
| Field | Type | Nullable | Notes |
|---|---|---|---|
| `items[].id` | string (uuid) | no | Site UUID |
| `items[].name` | string | no | Facility name |
| `items[].address` | string | yes | Physical address |
| `items[].timezone` | string | no | IANA timezone string |
| `items[].publicKey` | string | no | Kiosk public request key |
| `items[]._count.assets` | number | yes | Total assets located at site |
| `items[]._count.userSiteAccess` | number | yes | Total users assigned |

**Errors**
| HTTP status | When | Response body shape |
|---|---|---|
| `401` | Unauthorized | `{ "statusCode": 401, "message": "Unauthorized" }` |

**Side effects:** None.
**Mobile notes:** TanStack Query key: `['/api/v1/sites']`. Stored in Zustand `siteStore`.

---

### Create a new facility site
- **Method & path:** `POST /api/v1/sites`
- **Purpose:** Adds a new facility site to the tenant organization. Automatically provisions a public kiosk key.
- **Auth / role:** Bearer token required. Allowed roles: `ADMIN`, `SUPER_ADMIN`.
- **Used by screens:** `/(settings)/sites/new`

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| body | `name` | string | yes | 2–100 characters | `"Dallas Distribution Center"` |
| body | `address` | string | no | Max 255 characters | `"4500 Logistics Blvd, Dallas, TX"` |
| body | `timezone` | string | no | Valid IANA timezone | `"America/Chicago"` |

**Output — success (HTTP 201)**
```json
{
  "id": "site-dallas-01",
  "name": "Dallas Distribution Center",
  "address": "4500 Logistics Blvd, Dallas, TX",
  "timezone": "America/Chicago",
  "publicKey": "pk_site_dallas_9921b",
  "createdAt": "2026-10-15T12:00:00.000Z",
  "updatedAt": "2026-10-15T12:00:00.000Z"
}
```

**Errors**
| HTTP status | When | Response body shape |
|---|---|---|
| `400` | Duplicate name or validation error | `{ "statusCode": 400, "message": "Site name already exists" }` |
| `403` | Missing admin role | `{ "statusCode": 403, "message": "Forbidden resource" }` |

**Side effects:** Invalidates sites list cache.

---

### Get site details by ID
- **Method & path:** `GET /api/v1/sites/{id}`
- **Purpose:** Returns site details and associated users with assigned roles.
- **Auth / role:** Bearer token required. Allowed roles: `ALL`.
- **Used by screens:** `/(settings)/sites/[id]`

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| path | `id` | string (uuid) | yes | Site UUID | `"c7a1024e-4b6d-472e-9d2c-c5188f612089"` |

**Output — success (HTTP 200)**
```json
{
  "id": "c7a1024e-4b6d-472e-9d2c-c5188f612089",
  "tenantId": "tenant-001",
  "name": "Austin Manufacturing Plant",
  "address": "900 Industrial Pkwy, Austin, TX 78744",
  "timezone": "America/Chicago",
  "publicKey": "pk_site_austin_8832a",
  "createdAt": "2026-01-10T08:00:00.000Z",
  "updatedAt": "2026-01-10T08:00:00.000Z",
  "userSiteAccess": [
    {
      "id": "usa-01",
      "userId": "usr-01",
      "user": {
        "id": "usr-01",
        "firstName": "Alex",
        "lastName": "Rivera",
        "email": "alex@example.com"
      }
    }
  ]
}
```

**Errors**
| HTTP status | When | Response body shape |
|---|---|---|
| `404` | Site not found | `{ "statusCode": 404, "message": "Site not found" }` |

---

### Update site details
- **Method & path:** `PATCH /api/v1/sites/{id}`
- **Purpose:** Updates name, address, or timezone for the specified site facility.
- **Auth / role:** Bearer token required. Allowed roles: `ADMIN`, `SUPER_ADMIN`.
- **Used by screens:** `/(settings)/sites/[id]/edit`

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| path | `id` | string (uuid) | yes | Site UUID | `"c7a1024e-4b6d-472e-9d2c-c5188f612089"` |
| body | `name` | string | no | 2–100 characters | `"Austin Plant (Main Facility)"` |
| body | `address` | string | no | Max 255 characters | `"900 Industrial Pkwy, Suite 100"` |
| body | `timezone` | string | no | Valid IANA timezone | `"America/Chicago"` |

**Output — success (HTTP 200)**
```json
{
  "id": "c7a1024e-4b6d-472e-9d2c-c5188f612089",
  "name": "Austin Plant (Main Facility)",
  "address": "900 Industrial Pkwy, Suite 100",
  "timezone": "America/Chicago",
  "updatedAt": "2026-10-15T14:00:00.000Z"
}
```

---

### Regenerate site public portal key
- **Method & path:** `POST /api/v1/sites/{id}/regenerate-public-key`
- **Purpose:** Generates a fresh public key for public kiosk work-request submissions, invalidating any previously issued public key.
- **Auth / role:** Bearer token required. Allowed roles: `ADMIN`, `SUPER_ADMIN`.
- **Used by screens:** `/(settings)/sites/[id]`

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| path | `id` | string (uuid) | yes | Site UUID | `"c7a1024e-4b6d-472e-9d2c-c5188f612089"` |

**Output — success (HTTP 200)**
```json
{
  "id": "c7a1024e-4b6d-472e-9d2c-c5188f612089",
  "publicKey": "pk_site_austin_fresh_key_7719c",
  "updatedAt": "2026-10-15T14:15:00.000Z"
}
```

**Errors**
| HTTP status | When | Response body shape |
|---|---|---|
| `401` | Unauthorized | `{ "statusCode": 401, "message": "Unauthorized" }` |
| `403` | Forbidden | `{ "statusCode": 403, "message": "Forbidden resource" }` |
| `404` | Site not found | `{ "statusCode": 404, "message": "Site not found" }` |

**Side effects:** All existing kiosk bookmarks or QR stickers with the old key will stop accepting submissions.

---

## Shared types & enums

### SiteCountDto
```typescript
export interface SiteCountDto {
  assets?: number;
  userSiteAccess?: number;
}
```

---

## Status/state transitions
- Sites are persistent facilities. Switching active site in the client updates the `X-Site-Id` header for subsequent requests.

---

## Open questions
- `UNKNOWN — needs confirmation`: Can a user be restricted to a single site, or does every user have multi-site switching privileges?
- `UNKNOWN — needs confirmation`: Does regenerating a site's public key automatically email site managers with the new key?

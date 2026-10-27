# Users — API Specification

### List tenant users
- **Method & path:** `GET /api/v1/users`
- **Purpose:** Lists all users in the current tenant with their site assignments, assigned roles, and account statuses.
- **Auth / role:** Bearer token required. Allowed roles: `ALL`.
- **Used by screens:** `/(settings)/users`, Assignee selectors

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| query | `search` | string | no | Name or email search term | `"carlos"` |
| query | `status` | string | no | `active`, `invited`, `suspended` | `"active"` |
| query | `page` | number | no | Min 1 | `1` |
| query | `pageSize` | number | no | Min 1, max 100 | `50` |
| header | `X-Site-Id` | string (uuid) | no | Current active site context | `"c7a1024e-4b6d-472e-9d2c-c5188f612089"` |

**Output — success (HTTP 200)**
```json
{
  "data": [
    {
      "id": "usr-02",
      "email": "carlos.m@example.com",
      "firstName": "Carlos",
      "lastName": "Mendoza",
      "phone": "+1-555-0142",
      "avatarUrl": null,
      "status": "active",
      "lastLoginAt": "2026-10-15T10:14:00.000Z",
      "siteAccess": [
        {
          "userId": "usr-02",
          "siteId": "c7a1024e-4b6d-472e-9d2c-c5188f612089",
          "roleId": "role-tech-sys",
          "site": {
            "id": "c7a1024e-4b6d-472e-9d2c-c5188f612089",
            "name": "Austin Manufacturing Plant"
          },
          "role": {
            "id": "role-tech-sys",
            "name": "Technician",
            "isSystemRole": true
          }
        }
      ],
      "createdAt": "2026-01-15T09:00:00.000Z",
      "updatedAt": "2026-10-15T10:14:00.000Z"
    }
  ],
  "meta": {
    "page": 1,
    "pageSize": 50,
    "total": 1
  }
}
```
| Field | Type | Nullable | Notes |
|---|---|---|---|
| `data[].id` | string (uuid) | no | User UUID |
| `data[].email` | string | no | Work email address |
| `data[].firstName` | string | no | First name |
| `data[].lastName` | string | no | Last name |
| `data[].phone` | string | yes | Phone number |
| `data[].status` | string | no | `active`, `invited`, `suspended` |
| `data[].siteAccess` | array | no | Site and role mappings |

**Errors**
| HTTP status | When | Response body shape |
|---|---|---|
| `401` | Unauthorized | `{ "statusCode": 401, "message": "Unauthorized" }` |

**Side effects:** None.
**Mobile notes:** TanStack Query key: `['/api/v1/users']`. Stale time 5 minutes.

---

### Invite a new user
- **Method & path:** `POST /api/v1/users/invite`
- **Purpose:** Sends an email invitation to join the tenant organization with assigned role and site access.
- **Auth / role:** Bearer token required. Allowed roles: `ADMIN`, `SUPER_ADMIN`.
- **Used by screens:** `/(settings)/users/invite`

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| body | `email` | string | yes | Valid email address | `"new.tech@example.com"` |
| body | `firstName` | string | yes | 1–50 characters | `"Elena"` |
| body | `lastName` | string | yes | 1–50 characters | `"Rostova"` |
| body | `phone` | string | no | Valid phone string | `"+1-555-0188"` |
| body | `roleId` | string (uuid) | yes | Valid role UUID | `"role-tech-sys"` |
| body | `siteId` | string (uuid) | yes | Valid site UUID | `"c7a1024e-4b6d-472e-9d2c-c5188f612089"` |

**Output — success (HTTP 201)**
```json
{
  "id": "invite-9921a",
  "email": "new.tech@example.com",
  "status": "invited",
  "createdAt": "2026-10-15T15:00:00.000Z"
}
```

**Errors**
| HTTP status | When | Response body shape |
|---|---|---|
| `400` | User already exists or invalid role | `{ "statusCode": 400, "message": "A user with this email already exists" }` |
| `403` | Forbidden | `{ "statusCode": 403, "message": "Forbidden resource" }` |

**Side effects:** Invitation email sent with acceptance link; user record created in `invited` state.

---

### Resend an invitation email
- **Method & path:** `POST /api/v1/users/invites/{id}/resend`
- **Purpose:** Re-dispatches invitation email to pending invited user with refreshed token.
- **Auth / role:** Bearer token required. Allowed roles: `ADMIN`, `SUPER_ADMIN`.
- **Used by screens:** `/(settings)/users` (swipe or action menu)

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| path | `id` | string (uuid) | yes | Invite UUID | `"invite-9921a"` |

**Output — success (HTTP 200)**
```json
{ "success": true, "message": "Invitation resent" }
```

---

### Cancel a pending invite
- **Method & path:** `DELETE /api/v1/users/invites/{id}`
- **Purpose:** Revokes pending invitation token and deletes unaccepted invite record.
- **Auth / role:** Bearer token required. Allowed roles: `ADMIN`, `SUPER_ADMIN`.
- **Used by screens:** `/(settings)/users`

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| path | `id` | string (uuid) | yes | Invite UUID | `"invite-9921a"` |

**Output — success (HTTP 204)**
*No content.*

---

### List assignable roles
- **Method & path:** `GET /api/v1/users/roles`
- **Purpose:** Returns roles that can be assigned to new or existing teammates.
- **Auth / role:** Bearer token required. Allowed roles: `ALL`.
- **Used by screens:** `/(settings)/users/invite`, `/(settings)/users/[id]`

**Output — success (HTTP 200)**
```json
[
  { "id": "role-admin-sys", "name": "Admin", "isSystemRole": true },
  { "id": "role-tech-sys", "name": "Technician", "isSystemRole": true },
  { "id": "role-req-sys", "name": "Requester", "isSystemRole": true }
]
```

---

### Get user details
- **Method & path:** `GET /api/v1/users/{id}`
- **Purpose:** Fetches full user profile details including site assignments, certifications, and audit timestamps.
- **Auth / role:** Bearer token required. Allowed roles: `ALL`.
- **Used by screens:** `/(settings)/users/[id]`

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| path | `id` | string (uuid) | yes | User UUID | `"usr-02"` |

**Output — success (HTTP 200)**
```json
{
  "id": "usr-02",
  "email": "carlos.m@example.com",
  "firstName": "Carlos",
  "lastName": "Mendoza",
  "phone": "+1-555-0142",
  "status": "active",
  "siteAccess": [
    {
      "siteId": "c7a1024e-4b6d-472e-9d2c-c5188f612089",
      "role": { "name": "Technician" }
    }
  ]
}
```

---

### Update user details
- **Method & path:** `PATCH /api/v1/users/{id}`
- **Purpose:** Updates user profile information (names, phone).
- **Auth / role:** Bearer token required. Allowed roles: `ADMIN`, `SUPER_ADMIN` or the user themselves.
- **Used by screens:** `/(settings)/users/[id]`

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| path | `id` | string (uuid) | yes | User UUID | `"usr-02"` |
| body | `firstName` | string | no | 1–50 chars | `"Carlos"` |
| body | `lastName` | string | no | 1–50 chars | `"Mendoza-Cruz"` |
| body | `phone` | string | no | Phone string | `"+1-555-0199"` |

**Output — success (HTTP 200)**
```json
{
  "id": "usr-02",
  "firstName": "Carlos",
  "lastName": "Mendoza-Cruz",
  "updatedAt": "2026-10-15T15:45:00.000Z"
}
```

---

### Suspend a user
- **Method & path:** `POST /api/v1/users/{id}/suspend`
- **Purpose:** Changes user status from active to suspended, immediately revoking login privileges.
- **Auth / role:** Bearer token required. Allowed roles: `ADMIN`, `SUPER_ADMIN`.
- **Used by screens:** `/(settings)/users/[id]`, `/(settings)/users`

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| path | `id` | string (uuid) | yes | User UUID | `"usr-02"` |

**Output — success (HTTP 200)**
```json
{
  "id": "usr-02",
  "status": "suspended",
  "updatedAt": "2026-10-15T15:50:00.000Z"
}
```

---

### Reactivate a suspended user
- **Method & path:** `POST /api/v1/users/{id}/reactivate`
- **Purpose:** Restores a suspended user back to active status.
- **Auth / role:** Bearer token required. Allowed roles: `ADMIN`, `SUPER_ADMIN`.
- **Used by screens:** `/(settings)/users/[id]`, `/(settings)/users`

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| path | `id` | string (uuid) | yes | User UUID | `"usr-02"` |

**Output — success (HTTP 200)**
```json
{
  "id": "usr-02",
  "status": "active",
  "updatedAt": "2026-10-15T15:52:00.000Z"
}
```

---

### Soft delete a user
- **Method & path:** `DELETE /api/v1/users/{id}`
- **Purpose:** Soft-deletes user record and clears active sessions.
- **Auth / role:** Bearer token required. Allowed roles: `ADMIN`, `SUPER_ADMIN`.
- **Used by screens:** `/(settings)/users/[id]`

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| path | `id` | string (uuid) | yes | User UUID | `"usr-02"` |

**Output — success (HTTP 204)**
*No content.*

---

### Add a certification or skill to a user
- **Method & path:** `POST /api/v1/users/{id}/skills`
- **Purpose:** Records a skill qualification, certification date, optional expiration date, and certificate document URL.
- **Auth / role:** Bearer token required. Allowed roles: `ADMIN`, `SUPER_ADMIN`, `MAINTENANCE_MANAGER`.
- **Used by screens:** `/(settings)/users/[id]/skills/new`

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| path | `id` | string (uuid) | yes | User UUID | `"usr-02"` |
| body | `skillName` | string | yes | 1–255 chars | `"EPA 608 Universal HVAC"` |
| body | `certifyingBody` | string | no | Max 255 chars | `"Air Conditioning Contractors of America"` |
| body | `certifiedAt` | string (ISO) | yes | Valid ISO date | `"2025-05-10T00:00:00Z"` |
| body | `expiresAt` | string (ISO) | no | Valid ISO date | `"2028-05-10T00:00:00Z"` |
| body | `certificateUrl` | string (url) | no | Valid URL | `"https://cdn.example.com/certs/epa-608.pdf"` |

**Output — success (HTTP 201)**
```json
{
  "id": "skill-01",
  "userId": "usr-02",
  "skillName": "EPA 608 Universal HVAC",
  "certifiedAt": "2025-05-10T00:00:00Z",
  "expiresAt": "2028-05-10T00:00:00Z"
}
```

---

### List user skills and certifications
- **Method & path:** `GET /api/v1/users/{id}/skills`
- **Purpose:** Retrieves all recorded qualifications and skills for the user, ordered by certification date descending.
- **Auth / role:** Bearer token required. Allowed roles: `ALL`.
- **Used by screens:** `/(settings)/users/[id]`

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| path | `id` | string (uuid) | yes | User UUID | `"usr-02"` |

**Output — success (HTTP 200)**
```json
[
  {
    "id": "skill-01",
    "userId": "usr-02",
    "skillName": "EPA 608 Universal HVAC",
    "certifyingBody": "ACCA",
    "certifiedAt": "2025-05-10T00:00:00Z",
    "expiresAt": "2028-05-10T00:00:00Z",
    "certificateUrl": "https://cdn.example.com/certs/epa-608.pdf"
  }
]
```

---

## Shared types & enums

### UserStatus
```typescript
export type UserStatus = 'active' | 'invited' | 'suspended';
```

---

## Status/state transitions
- `invited` ➔ `active` (When invited user accepts email invitation and sets password).
- `active` ➔ `suspended` (Triggered by Admin via `/suspend`).
- `suspended` ➔ `active` (Triggered by Admin via `/reactivate`).
- Any state ➔ `deleted` (Via `DELETE /api/v1/users/{id}`).

---

## Open questions
- `UNKNOWN — needs confirmation`: Can administrators set custom expiry durations for invitation tokens from mobile?
- `UNKNOWN — needs confirmation`: Does `POST /api/v1/users/{id}/skills` accept direct image uploads for certification licenses or must an external URL be provided?

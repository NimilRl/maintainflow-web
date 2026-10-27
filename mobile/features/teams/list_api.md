# Teams — API Specification

### List teams
- **Method & path:** `GET /api/v1/teams`
- **Purpose:** Retrieves all maintenance teams, their assigned sites, and member technician user lists.
- **Auth / role:** Bearer token required. Allowed roles: `ALL`.
- **Used by screens:** `/(settings)/teams`, `/(settings)/teams/[id]`, Work Order assignment pickers

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| query | `siteId` | string (uuid) | no | Filter to specific site | `"c7a1024e-4b6d-472e-9d2c-c5188f612089"` |
| header | `X-Site-Id` | string (uuid) | no | Current active site context | `"c7a1024e-4b6d-472e-9d2c-c5188f612089"` |

**Output — success (HTTP 200)**
```json
[
  {
    "id": "team-elec-01",
    "name": "Electrical & Controls Team",
    "siteId": "c7a1024e-4b6d-472e-9d2c-c5188f612089",
    "createdAt": "2026-01-15T10:00:00.000Z",
    "updatedAt": "2026-01-15T10:00:00.000Z",
    "members": [
      {
        "id": "usr-01",
        "firstName": "Alex",
        "lastName": "Rivera",
        "email": "alex.rivera@example.com"
      },
      {
        "id": "usr-02",
        "firstName": "Carlos",
        "lastName": "Mendoza",
        "email": "carlos.m@example.com"
      }
    ]
  }
]
```
| Field | Type | Nullable | Notes |
|---|---|---|---|
| `id` | string (uuid) | no | Team UUID |
| `name` | string | no | Team name |
| `siteId` | string (uuid) | yes | Site UUID |
| `members` | array | yes | Array of user member summaries |
| `createdAt` | string | yes | ISO timestamp |

**Errors**
| HTTP status | When | Response body shape |
|---|---|---|
| `401` | Unauthorized | `{ "statusCode": 401, "message": "Unauthorized" }` |

**Side effects:** None.
**Mobile notes:** TanStack Query key: `['/api/v1/teams']`. Stale time 5 minutes.

---

### Create a team
- **Method & path:** `POST /api/v1/teams`
- **Purpose:** Creates a new maintenance team, optionally with initial members.
- **Auth / role:** Bearer token required. Allowed roles: `ADMIN`, `SUPER_ADMIN`, `MAINTENANCE_MANAGER`.
- **Used by screens:** `/(settings)/teams/new`

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| body | `name` | string | yes | 1–255 characters | `"Mechanical Overhaul Crew"` |
| body | `siteId` | string (uuid) | no | Target site UUID | `"c7a1024e-4b6d-472e-9d2c-c5188f612089"` |
| body | `memberUserIds` | array (string) | no | Array of valid user UUIDs | `["usr-01", "usr-02"]` |

**Output — success (HTTP 201)**
```json
{
  "id": "team-mech-02",
  "name": "Mechanical Overhaul Crew",
  "siteId": "c7a1024e-4b6d-472e-9d2c-c5188f612089",
  "createdAt": "2026-10-15T15:00:00.000Z",
  "members": []
}
```

**Errors**
| HTTP status | When | Response body shape |
|---|---|---|
| `400` | Validation failure | `{ "statusCode": 400, "message": "Team name already exists" }` |
| `403` | Forbidden | `{ "statusCode": 403, "message": "Forbidden resource" }` |

**Side effects:** Teams cache invalidated; audit log written.

---

### Update a team
- **Method & path:** `PATCH /api/v1/teams/{id}`
- **Purpose:** Updates team name and/or replaces the member list. If `memberUserIds` is provided the entire membership is replaced.
- **Auth / role:** Bearer token required. Allowed roles: `ADMIN`, `SUPER_ADMIN`, `MAINTENANCE_MANAGER`.
- **Used by screens:** `/(settings)/teams/[id]/edit`

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| path | `id` | string (uuid) | yes | Team UUID | `"team-elec-01"` |
| body | `name` | string | no | 1–255 characters | `"Electrical & Instrumentation Team"` |
| body | `memberUserIds` | array (string) | no | Full replacement array of user UUIDs | `["usr-01", "usr-02", "usr-03"]` |

**Output — success (HTTP 200)**
```json
{
  "id": "team-elec-01",
  "name": "Electrical & Instrumentation Team",
  "updatedAt": "2026-10-15T15:30:00.000Z"
}
```

**Errors**
| HTTP status | When | Response body shape |
|---|---|---|
| `404` | Team not found | `{ "statusCode": 404, "message": "Team not found" }` |

**Side effects:** Invalidates `['/api/v1/teams']`.

---

### Delete a team
- **Method & path:** `DELETE /api/v1/teams/{id}`
- **Purpose:** Deletes a maintenance team and cleans up team memberships and assignments.
- **Auth / role:** Bearer token required. Allowed roles: `ADMIN`, `SUPER_ADMIN`, `MAINTENANCE_MANAGER`.
- **Used by screens:** `/(settings)/teams`

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| path | `id` | string (uuid) | yes | Team UUID | `"team-elec-01"` |

**Output — success (HTTP 204)**
*No content.*

**Errors**
| HTTP status | When | Response body shape |
|---|---|---|
| `401` | Unauthorized | `{ "statusCode": 401, "message": "Unauthorized" }` |
| `403` | Forbidden | `{ "statusCode": 403, "message": "Forbidden resource" }` |
| `404` | Team not found | `{ "statusCode": 404, "message": "Team not found" }` |

**Side effects:** Unassigns team memberships.

---

## Shared types & enums

### Team
```typescript
export interface Team {
  id: string;
  name: string;
  siteId?: string;
  members?: Array<{ id: string; firstName: string; lastName: string; email: string }>;
  createdAt?: string;
  updatedAt?: string;
}
```

---

## Status/state transitions
- Teams do not possess lifecycle state transitions. Memberships can be added or replaced dynamically.

---

## Open questions
- `UNKNOWN — needs confirmation`: Can a technician belong to multiple teams concurrently?
- `UNKNOWN — needs confirmation`: Does deleting a team unassign or block existing work orders assigned to that team?

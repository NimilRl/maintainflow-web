# Roles — API Specification

### List all roles with their permission keys
- **Method & path:** `GET /api/v1/roles`
- **Purpose:** Fetches all available system and custom roles along with their granular permission mappings.
- **Auth / role:** Bearer token required. Allowed roles: `ADMIN`, `SUPER_ADMIN` (or users with `canManageSettings`).
- **Used by screens:** `/(settings)/roles`, `/(settings)/roles/[id]`

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| header | `Authorization` | string | yes | Bearer JWT token | `"Bearer eyJhbGciOi..."` |

**Output — success (HTTP 200)**
```json
[
  {
    "id": "role-admin-sys",
    "name": "Admin",
    "isSystemRole": true,
    "tenantId": null,
    "rolePermissions": [
      {
        "permission": {
          "id": "perm-wo-create",
          "key": "work_orders:create",
          "description": "Create new work orders"
        }
      },
      {
        "permission": {
          "id": "perm-wo-delete",
          "key": "work_orders:delete",
          "description": "Delete existing work orders"
        }
      }
    ]
  },
  {
    "id": "role-cust-supervisor",
    "name": "Shift Supervisor",
    "isSystemRole": false,
    "tenantId": "tenant-001",
    "rolePermissions": [
      {
        "permission": {
          "id": "perm-wo-create",
          "key": "work_orders:create",
          "description": "Create new work orders"
        }
      }
    ]
  }
]
```
| Field | Type | Nullable | Notes |
|---|---|---|---|
| `id` | string (uuid) | no | Role primary identifier |
| `name` | string | no | Display name of role |
| `isSystemRole` | boolean | no | If true, role is protected and immutable |
| `tenantId` | string (uuid) | yes | Null for global system roles; tenant UUID for custom roles |
| `rolePermissions` | array | no | Array of assigned permission objects |

**Errors**
| HTTP status | When | Response body shape |
|---|---|---|
| `401` | Unauthorized | `{ "statusCode": 401, "message": "Unauthorized" }` |
| `403` | Forbidden / Missing permissions | `{ "statusCode": 403, "message": "Forbidden resource" }` |

**Side effects:** None.
**Mobile notes:** Stale time 15 minutes. Cached for user assignment dropdowns.

---

### Create a custom role
- **Method & path:** `POST /api/v1/roles`
- **Purpose:** Creates a custom role for the caller tenant with optional initial permissions.
- **Auth / role:** Bearer token required. Allowed roles: `ADMIN`, `SUPER_ADMIN`.
- **Used by screens:** `/(settings)/roles/new`

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| body | `name` | string | yes | Max 100 characters | `"Lead Electrical Technician"` |
| body | `description` | string | no | Max 500 characters | `"Electrical team lead with part approval access"` |
| body | `permissionKeys` | array (string) | no | Array of valid permission keys | `["work_orders:create", "parts:issue"]` |
| body | `permissionIds` | array (string) | no | Array of valid permission UUIDs | `["perm-wo-create"]` |

**Output — success (HTTP 201)**
```json
{
  "id": "role-uuid-new",
  "name": "Lead Electrical Technician",
  "isSystemRole": false,
  "tenantId": "tenant-001",
  "rolePermissions": [
    {
      "permission": {
        "id": "perm-wo-create",
        "key": "work_orders:create",
        "description": "Create new work orders"
      }
    }
  ]
}
```

**Errors**
| HTTP status | When | Response body shape |
|---|---|---|
| `400` | Duplicate name or validation error | `{ "statusCode": 400, "message": "Role name already exists" }` |
| `403` | Forbidden | `{ "statusCode": 403, "message": "Forbidden resource" }` |

**Side effects:** Role added; audit log entry written.
**Mobile notes:** Not offline-queueable. Requires live verification.

---

### Update a custom role
- **Method & path:** `PATCH /api/v1/roles/{id}`
- **Purpose:** Updates custom role name and/or permissions. System roles cannot be modified. Changing a role's permissions takes effect on the next token refresh.
- **Auth / role:** Bearer token required. Allowed roles: `ADMIN`, `SUPER_ADMIN`.
- **Used by screens:** `/(settings)/roles/[id]/edit`

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| path | `id` | string (uuid) | yes | Custom role UUID | `"role-cust-supervisor"` |
| body | `name` | string | no | Max 100 characters | `"Shift Supervisor (Senior)"` |
| body | `description` | string | no | Max 500 characters | `"Updated role description"` |
| body | `permissionKeys` | array (string) | no | Array of permission keys | `["work_orders:create", "work_orders:close"]` |
| body | `permissionIds` | array (string) | no | Array of permission UUIDs | `["perm-wo-create"]` |

**Output — success (HTTP 200)**
```json
{
  "id": "role-cust-supervisor",
  "name": "Shift Supervisor (Senior)",
  "isSystemRole": false,
  "rolePermissions": [
    {
      "permission": {
        "id": "perm-wo-create",
        "key": "work_orders:create",
        "description": "Create new work orders"
      }
    }
  ]
}
```

**Errors**
| HTTP status | When | Response body shape |
|---|---|---|
| `400` | Cannot modify system role | `{ "statusCode": 400, "message": "System roles cannot be modified" }` |
| `404` | Role not found | `{ "statusCode": 404, "message": "Role not found" }` |

**Side effects:** Active users with this role will receive updated permission sets upon subsequent token refresh.

---

### Delete a custom role
- **Method & path:** `DELETE /api/v1/roles/{id}`
- **Purpose:** Deletes a custom role. System roles and roles currently assigned to users cannot be deleted.
- **Auth / role:** Bearer token required. Allowed roles: `ADMIN`, `SUPER_ADMIN`.
- **Used by screens:** `/(settings)/roles`

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| path | `id` | string (uuid) | yes | Custom role UUID | `"role-cust-supervisor"` |

**Output — success (HTTP 204)**
*No content.*

**Errors**
| HTTP status | When | Response body shape |
|---|---|---|
| `400` | Role in use or system role | `{ "statusCode": 400, "message": "Role is currently assigned to 3 active users" }` |
| `404` | Role not found | `{ "statusCode": 404, "message": "Role not found" }` |

**Side effects:** Invalidates roles cache.

---

## Shared types & enums

### RoleResponseDto
```typescript
export interface RoleResponseDto {
  id: string;
  name: string;
  isSystemRole: boolean;
  tenantId?: string | null;
  rolePermissions: RolePermissionItemDto[];
}
```

---

## Status/state transitions
- Custom roles are created active and can be edited or deleted. System roles (`Admin`, `Technician`, `Requester`) are perpetual and immutable.

---

## Open questions
- `UNKNOWN — needs confirmation`: Can roles assigned to active users be edited, or must all assigned users be unassigned first?
- `UNKNOWN — needs confirmation`: Is there a dedicated endpoint to fetch the full catalog of available system permissions, or is it inferred from existing roles?

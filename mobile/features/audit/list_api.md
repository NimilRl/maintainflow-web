# Audit Log — API Specification

### List Audit Logs
- **Method & path:** `GET /api/v1/audit-logs`
- **Purpose:** Queries the immutable compliance audit ledger for mutations across the tenant, supporting filtering and cursor-based pagination.
- **Auth / role:** Bearer token; `owner`, `admin` only (requires settings manage permission).
- **Used by screens:** Audit Log Timeline Screen (`/(tabs)/admin/audit-log`), Audit Entry Inspector (`/admin/audit-log/[id]`).

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| header | `Authorization` | string | yes | `Bearer <token>` | `Bearer eyJhbGci...` |
| query | `entityType` | string | no | e.g. `"WorkOrder"`, `"Asset"`, `"User"`, `"Role"`, `"Site"` | `"WorkOrder"` |
| query | `userId` | uuid | no | Actor user UUID | `"u1a2b3c4-d5e6-7f8a-9b0c-1d2e3f4a5b6c"` |
| query | `action` | string | no | e.g. `"create"`, `"update"`, `"delete"`, `"login"`, `"status_change"` | `"update"` |
| query | `startDate` | ISO 8601 | no | Filter logs created on or after date | `"2026-10-01T00:00:00.000Z"` |
| query | `endDate` | ISO 8601 | no | Filter logs created on or before date | `"2026-10-15T23:59:59.000Z"` |
| query | `cursor` | uuid | no | ID of last record from previous page | `"l1a2b3c4-d5e6-7f8a-9b0c-1d2e3f4a5b6c"` |
| query | `limit` | number | no | 1 to 100 (default 50) | `50` |

**Output — success (HTTP 200)**
```json
{
  "items": [
    {
      "id": "l1a2b3c4-d5e6-7f8a-9b0c-1d2e3f4a5b6c",
      "action": "UPDATE",
      "entityType": "WorkOrder",
      "entityId": "w1a2b3c4-d5e6-7f8a-9b0c-1d2e3f4a5b6c",
      "userId": "u1a2b3c4-d5e6-7f8a-9b0c-1d2e3f4a5b6c",
      "userEmail": "admin@maintainflow.com",
      "createdAt": "2026-10-15T14:22:10.000Z",
      "metadata": {
        "statusFrom": "open",
        "statusTo": "in_progress",
        "ip": "192.168.1.100",
        "userAgent": "MaintainFlow-iOS/1.0"
      }
    }
  ],
  "total": 1420,
  "page": 1,
  "pageSize": 50,
  "hasNextPage": true
}
```
| Field | Type | Nullable | Notes |
|---|---|---|---|
| `items` | array | no | List of audit event records |
| `items[].id` | uuid | no | Audit entry identifier |
| `items[].action` | string | no | Action verb (`CREATE`, `UPDATE`, `DELETE`, etc.) |
| `items[].entityType` | string | no | Affected resource type |
| `items[].entityId` | string | no | Target resource identifier |
| `items[].userId` | uuid | yes | Actor identifier (null for system automated jobs) |
| `items[].userEmail` | string | yes | Actor email |
| `items[].metadata` | object | yes | Additional diagnostic payload and diff |
| `items[].createdAt` | ISO 8601 | no | Event timestamp |
| `hasNextPage` | boolean | no | Indicator for cursor loading |

**Pagination / sorting / filtering:** Cursor-based pagination using the `cursor` parameter (pass `lastItem.id`). Sorted by `createdAt DESC`.

**Errors**
| HTTP status | When | Response body shape |
|---|---|---|
| 401 | Missing token | `{ "statusCode": 401, "message": "Unauthorized" }` |
| 403 | Non-admin/owner role | `{ "statusCode": 403, "message": "Forbidden resource" }` |

**Side effects:** None (read-only query).
**Mobile notes:** Stale time: 30 seconds. Infinite-scroll queries append items smoothly.

---

## Shared types & enums

```typescript
export interface AuditLogEntry {
  id: string;
  action: string;
  entityType: string;
  entityId: string;
  userId?: string;
  userEmail?: string;
  metadata?: Record<string, unknown>;
  createdAt: string;
}
```

## Status/state transitions
The audit log is an append-only ledger. It has no status transitions.

## Open questions
- `UNKNOWN — needs confirmation`: Can audit logs be cleared or archived via an API endpoint, or are they strictly immutable and permanent?

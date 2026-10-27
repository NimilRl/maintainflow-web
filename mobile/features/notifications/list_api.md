# Notifications — API Specification

### List Notifications
- **Method & path:** `GET /api/v1/notifications`
- **Purpose:** Retrieves paginated notifications scoped strictly to the authenticated user.
- **Auth / role:** Bearer token; all authenticated users (`owner`, `admin`, `manager`, `technician`, `viewer`, `requester`).
- **Used by screens:** Mobile Notification Center (`/(tabs)/notifications`), Topbar Notification Bell.

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| header | `Authorization` | string | yes | `Bearer <token>` | `Bearer eyJhbGci...` |
| query | `unreadOnly` | boolean | no | Filter to unread only | `false` |
| query | `page` | number | no | Min 1 (default 1) | `1` |
| query | `pageSize` | number | no | 1 to 100 (default 20) | `20` |

**Output — success (HTTP 200)**
```json
{
  "items": [
    {
      "id": "n1a2b3c4-d5e6-7f8a-9b0c-1d2e3f4a5b6c",
      "userId": "u1a2b3c4-d5e6-7f8a-9b0c-1d2e3f4a5b6c",
      "type": "WORK_ORDER_ASSIGNED",
      "title": "New Work Order Assigned",
      "body": "You were assigned to WO-1048: Centrifugal Pump Overhaul.",
      "isRead": false,
      "entityType": "work_order",
      "entityId": "w1a2b3c4-d5e6-7f8a-9b0c-1d2e3f4a5b6c",
      "createdAt": "2026-10-15T16:45:00.000Z"
    }
  ],
  "total": 12,
  "unreadCount": 3,
  "page": 1,
  "pageSize": 20,
  "hasNextPage": false
}
```
| Field | Type | Nullable | Notes |
|---|---|---|---|
| `items[].id` | uuid | no | Notification UUID |
| `items[].type` | string | no | Event category code |
| `items[].title` | string | no | Header notification text |
| `items[].body` | string | yes | Message body summary |
| `items[].isRead` | boolean | no | Read/unread flag |
| `items[].entityType` | string | yes | Target resource type (`work_order`, `asset`, `request`) |
| `items[].entityId` | uuid | yes | Target resource UUID for deep linking |
| `items[].createdAt` | ISO 8601 | no | Event creation timestamp |

**Errors**
| HTTP status | When | Response body shape |
|---|---|---|
| 401 | Missing or invalid auth token | `{ "statusCode": 401, "message": "Unauthorized" }` |

**Side effects:** None.
**Mobile notes:** Polled every 30–60 seconds in foreground or refreshed upon receiving a background push notification.

---

### Mark Notification as Read
- **Method & path:** `PATCH /api/v1/notifications/{id}/read`
- **Purpose:** Marks an individual notification as read. Scoped to the caller.
- **Auth / role:** Bearer token; owner of the notification.
- **Used by screens:** Mobile Notification Center (`/(tabs)/notifications`), Notification tap.

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| path | `id` | uuid | yes | Notification UUID | `"n1a2b3c4-d5e6-7f8a-9b0c-1d2e3f4a5b6c"` |

**Output — success (HTTP 200)**
```json
{
  "id": "n1a2b3c4-d5e6-7f8a-9b0c-1d2e3f4a5b6c",
  "isRead": true,
  "readAt": "2026-10-15T17:00:00.000Z"
}
```

**Errors**
| HTTP status | When | Response body shape |
|---|---|---|
| 404 | Notification not found or belongs to other user | `{ "statusCode": 404, "message": "Notification not found" }` |

**Side effects:** Decrements unread badge count.
**Mobile notes:** Optimistic update: mark read in local state immediately.

---

## Shared types & enums

```typescript
export interface Notification {
  id: string;
  type: string;
  title: string;
  body?: string;
  isRead: boolean;
  createdAt: string;
  entityType?: string;
  entityId?: string;
}
```

## Status/state transitions
- `isRead = false` (Unread) → `isRead = true` (Read) via `PATCH /notifications/{id}/read`.

## Open questions
- `UNKNOWN — needs confirmation`: What are all the supported notification `type` enum strings (e.g. `WORK_ORDER_ASSIGNED`, `ASSET_OFFLINE`, `ESCALATION_ALERT`, `COMMENT_MENTION`)?
- `UNKNOWN — needs confirmation`: Is there an API endpoint for registering FCM / APNs device tokens?

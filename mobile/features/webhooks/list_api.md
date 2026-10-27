# Webhooks — API Specification

### List registered webhooks
- **Method & path:** `GET /api/v1/webhooks`
- **Purpose:** Lists all configured webhook subscriptions belonging to the active tenant.
- **Auth / role:** Bearer token required. Allowed roles: `ADMIN`, `SUPER_ADMIN`.
- **Used by screens:** `/(settings)/webhooks`

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| header | `Authorization` | string | yes | Bearer JWT token | `"Bearer eyJhbGciOi..."` |

**Output — success (HTTP 200)**
```json
[
  {
    "id": "wh-9912a",
    "tenantId": "tenant-001",
    "url": "https://erp.company.com/cmms-events",
    "secret": "whsec_982ab17...",
    "events": [
      "work_order.created",
      "work_order.completed"
    ],
    "isActive": true,
    "description": "Enterprise ERP sync endpoint",
    "createdAt": "2026-01-10T12:00:00.000Z",
    "updatedAt": "2026-01-10T12:00:00.000Z"
  }
]
```
| Field | Type | Nullable | Notes |
|---|---|---|---|
| `id` | string (uuid) | no | Webhook primary key |
| `url` | string (url) | no | HTTPS callback URL |
| `secret` | string | no | HMAC-SHA256 signing secret |
| `events` | array (string) | no | Array of event names |
| `isActive` | boolean | no | Active status |
| `description` | string | yes | Destination description |

**Errors**
| HTTP status | When | Response body shape |
|---|---|---|
| `401` | Unauthorized | `{ "statusCode": 401, "message": "Unauthorized" }` |
| `403` | Missing admin role | `{ "statusCode": 403, "message": "Forbidden resource" }` |

**Side effects:** None.
**Mobile notes:** Stale time 5 minutes.

---

### Register webhook callback endpoint
- **Method & path:** `POST /api/v1/webhooks`
- **Purpose:** Registers a new webhook callback URL, generates an HMAC secret, and begins dispatching events.
- **Auth / role:** Bearer token required. Allowed roles: `ADMIN`, `SUPER_ADMIN`.
- **Used by screens:** `/(settings)/webhooks/new`

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| body | `url` | string (url) | yes | Valid HTTPS URL | `"https://erp.company.com/cmms-events"` |
| body | `events` | array (string) | yes | Array of valid event identifiers | `["work_order.created", "work_order.completed"]` |
| body | `description` | string | no | Max 500 characters | `"ERP sync integration"` |

**Output — success (HTTP 201)**
```json
{
  "id": "wh-9912a",
  "url": "https://erp.company.com/cmms-events",
  "secret": "whsec_0918ab23c45def...",
  "events": [
    "work_order.created",
    "work_order.completed"
  ],
  "isActive": true,
  "description": "ERP sync integration",
  "createdAt": "2026-10-15T15:00:00.000Z"
}
```

**Errors**
| HTTP status | When | Response body shape |
|---|---|---|
| `400` | Invalid URL or missing events | `{ "statusCode": 400, "message": "url must be a valid URL" }` |
| `403` | Forbidden | `{ "statusCode": 403, "message": "Forbidden resource" }` |

**Side effects:** HMAC-SHA256 secret generated and returned; invalidates webhooks list.

---

### Delete webhook subscription
- **Method & path:** `DELETE /api/v1/webhooks/{id}`
- **Purpose:** Permanently removes a webhook subscription and its associated delivery logs.
- **Auth / role:** Bearer token required. Allowed roles: `ADMIN`, `SUPER_ADMIN`.
- **Used by screens:** `/(settings)/webhooks`

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| path | `id` | string (uuid) | yes | Webhook UUID | `"wh-9912a"` |

**Output — success (HTTP 204)**
*No content.*

**Errors**
| HTTP status | When | Response body shape |
|---|---|---|
| `404` | Webhook not found | `{ "statusCode": 404, "message": "Webhook not found" }` |

**Side effects:** Event dispatching terminates immediately; delivery history wiped.

---

### Get webhook delivery history
- **Method & path:** `GET /api/v1/webhooks/{id}/deliveries`
- **Purpose:** Retrieves recent delivery attempt logs and responses for a specific webhook.
- **Auth / role:** Bearer token required. Allowed roles: `ADMIN`, `SUPER_ADMIN`.
- **Used by screens:** `/(settings)/webhooks/[id]/deliveries`

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| path | `id` | string (uuid) | yes | Webhook UUID | `"wh-9912a"` |

**Output — success (HTTP 200)**
```json
[
  {
    "id": "del-001",
    "webhookId": "wh-9912a",
    "eventType": "work_order.created",
    "statusCode": 200,
    "responseBody": "{\"status\":\"received\"}",
    "durationMs": 142,
    "error": null,
    "createdAt": "2026-10-15T15:10:00.000Z"
  },
  {
    "id": "del-002",
    "webhookId": "wh-9912a",
    "eventType": "work_order.completed",
    "statusCode": 500,
    "responseBody": "Internal Server Error",
    "durationMs": 502,
    "error": "HTTP 500 returned by destination",
    "createdAt": "2026-10-15T15:15:00.000Z"
  }
]
```
| Field | Type | Nullable | Notes |
|---|---|---|---|
| `id` | string (uuid) | no | Delivery log attempt ID |
| `eventType` | string | no | Triggered event name |
| `statusCode` | number | yes | Remote HTTP status code |
| `responseBody` | string | yes | Remote server response snippet |
| `durationMs` | number | yes | Roundtrip time in milliseconds |
| `error` | string | yes | Error message if delivery failed |
| `createdAt` | string | no | ISO timestamp of delivery attempt |

---

## Shared types & enums

### COMMON_WEBHOOK_EVENTS
```typescript
export const COMMON_WEBHOOK_EVENTS = [
  'work_order.created',
  'work_order.updated',
  'work_order.completed',
  'request.created',
  'request.approved',
  'asset.updated',
  'pm.triggered',
] as const;
```

---

## Status/state transitions
- Webhooks are created active (`isActive: true`).

---

## Open questions
- `UNKNOWN — needs confirmation`: Does the webhook service support manual redelivery/replay of failed webhook deliveries from mobile?
- `UNKNOWN — needs confirmation`: Can webhook URLs use non-standard ports or HTTP for local staging environments?

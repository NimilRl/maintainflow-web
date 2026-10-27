# Public Portal — API Specification

### Submit a work request via public portal / kiosk
- **Method & path:** `POST /api/v1/public/work-requests`
- **Purpose:** Submits a maintenance request using a per-site public key. Rate-limited to 5 requests per minute per IP. Returns only the public tracking code without exposing internal tenant data.
- **Auth / role:** Public / Unauthenticated (No Bearer token required).
- **Used by screens:** `/(public)/submit-request`

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| body | `publicKey` | string | yes | Max 64 chars, per-site public key | `"pk_site_main_hq_92817"` |
| body | `title` | string | yes | Max 255 chars, summary of issue | `"Conveyor belt jamming at station 4"` |
| body | `description` | string | no | Max 5000 chars, detailed explanation | `"Motor grinding sound observed before stopping."` |
| body | `assetId` | string (uuid) | no | Valid asset UUID | `"a4f210e8-0b5c-4a37-bce4-64893701639d"` |
| body | `locationId` | string (uuid) | no | Valid location UUID | `"f81d4fae-7dec-11d0-a765-00a0c91e6bf6"` |
| body | `priority` | enum | no | `NONE`, `LOW`, `MEDIUM`, `HIGH`, `URGENT` | `"HIGH"` |
| body | `requesterName` | string | no | Max 100 chars | `"Jane Doe"` |
| body | `requesterEmail` | string | no | Max 255 chars, valid email format | `"jane.doe@example.com"` |
| body | `requesterPhone` | string | no | Max 50 chars, valid phone format | `"+1-555-0199"` |
| body | `captchaToken` | string | no | Max 2000 chars, verification response | `"0.v1_sample_captcha_token..."` |

**Output — success (HTTP 201)**
```json
{
  "trackingCode": "REQ-2026-9812A"
}
```
| Field | Type | Nullable | Notes (enum values, units, date format) |
|---|---|---|---|
| `trackingCode` | string | no | Unique public alphanumeric tracking code |

**Pagination / sorting / filtering:** Not applicable (single submission endpoint).

**Errors**
| HTTP status | When | Response body shape |
|---|---|---|
| `400` | Bad request or invalid input / captcha validation failed | `{ "statusCode": 400, "message": "Invalid public key or captcha token" }` |
| `404` | Site public key not found or deactivated | `{ "statusCode": 404, "message": "Site not found for provided key" }` |
| `429` | Rate limit exceeded (> 5 requests/min per IP) | `{ "statusCode": 429, "message": "Too Many Requests" }` |

**Side effects:** Internal work request created in pending state, notifications queued for facility manager.
**Mobile notes:** Not offline-queueable (requires live captcha & instant tracking code return). Retry-safe with fresh captcha token. Stale time: not applicable.

---

## Shared types & enums

### WorkOrderPriority
```typescript
export type WorkOrderPriority = 'NONE' | 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
```

---

## Status/state transitions
- Upon successful submission, a work request record is generated with initial status `PENDING` (or tenant-configured triage status). No transitions occur directly in the public portal.

---

## Open questions
- `UNKNOWN — needs confirmation`: What mobile CAPTCHA SDK will be adopted (Turnstile webview or reCAPTCHA v3)?
- `UNKNOWN — needs confirmation`: Is there an unauthenticated status lookup endpoint planned for guests querying by `trackingCode`?

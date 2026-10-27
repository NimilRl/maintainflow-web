# Company — API Specification

### Get Company Profile
- **Method & path:** `GET /api/v1/company`
- **Purpose:** Returns organization profile details, corporate branding, default timezone, and locale.
- **Auth / role:** Bearer token; all authenticated roles (`owner`, `admin`, `manager`, `technician`, `viewer`, `requester`).
- **Used by screens:** Company Settings Screen (`/(tabs)/admin/company-settings`), Global Header / Workspace Brand Indicator.

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| header | `Authorization` | string | yes | `Bearer <token>` | `Bearer eyJhbGci...` |

**Output — success (HTTP 200)**
```json
{
  "id": "e0a1b2c3-d4e5-f6a7-b8c9-d0e1f2a3b4c5",
  "name": "Acme Manufacturing",
  "slug": "acme-manufacturing",
  "logoUrl": "https://storage.maintainflow.com/logos/acme.png",
  "brandColor": "#0D6D66",
  "defaultTimezone": "America/New_York",
  "defaultLocale": "en-US",
  "createdAt": "2026-01-01T00:00:00.000Z",
  "updatedAt": "2026-10-10T12:00:00.000Z"
}
```
| Field | Type | Nullable | Notes |
|---|---|---|---|
| `id` | uuid | no | Tenant Organization UUID |
| `name` | string | no | Organization display name |
| `slug` | string | no | Subdomain / URL slug |
| `logoUrl` | string | yes | Hosted company logo URL |
| `brandColor` | string | yes | CSS Hex color code (e.g. `"#0D6D66"`) |
| `defaultTimezone` | string | yes | Default IANA timezone |
| `defaultLocale` | string | yes | BCP-47 locale tag |

**Errors**
| HTTP status | When | Response body shape |
|---|---|---|
| 401 | Missing or invalid auth token | `{ "statusCode": 401, "message": "Unauthorized" }` |

**Side effects:** None.
**Mobile notes:** Stale time: 10 minutes.

---

### Update Company Profile
- **Method & path:** `PATCH /api/v1/company`
- **Purpose:** Updates organization name, corporate logo URL, brand color, default timezone, or locale.
- **Auth / role:** Bearer token; `owner`, `admin` only (requires `org.manage` permission).
- **Used by screens:** Company Settings Screen (`/(tabs)/admin/company-settings`).

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| header | `Authorization` | string | yes | `Bearer <token>` | `Bearer eyJhbGci...` |
| body | `name` | string | no | Max 255 characters | `"Acme Global Industries"` |
| body | `logoUrl` | string | no | Valid URL string | `"https://storage..."` |
| body | `brandColor` | string | no | Hex regex `/^#[0-9A-Fa-f]{3,8}$/` | `"#1E4F9A"` |
| body | `defaultTimezone` | string | no | Max 50 chars | `"America/Chicago"` |
| body | `defaultLocale` | string | no | Max 10 chars | `"en-US"` |

**Output — success (HTTP 200)**
```json
{
  "id": "e0a1b2c3-d4e5-f6a7-b8c9-d0e1f2a3b4c5",
  "name": "Acme Global Industries",
  "brandColor": "#1E4F9A",
  "defaultTimezone": "America/Chicago",
  "updatedAt": "2026-10-15T18:00:00.000Z"
}
```

**Errors**
| HTTP status | When | Response body shape |
|---|---|---|
| 400 | Invalid payload format or brandColor regex fail | `{ "statusCode": 400, "message": "Must be a CSS hex color" }` |
| 401 | Unauthorized | `{ "statusCode": 401, "message": "Unauthorized" }` |
| 403 | Non-admin role | `{ "statusCode": 403, "message": "Forbidden resource" }` |

**Side effects:** Updates organization profile; invalidates cached tenant settings.
**Mobile notes:** Invalidate `['/api/v1/company']` query key on mutation success.

---

## Shared types & enums

```typescript
export interface UpdateCompanyDto {
  name?: string;
  logoUrl?: string;
  brandColor?: string;
  defaultTimezone?: string;
  defaultLocale?: string;
}
```

## Status/state transitions
The company profile does not have a workflow state machine.

## Open questions
- `UNKNOWN — needs confirmation`: Are changes to `defaultTimezone` automatically propagated to existing scheduled work orders and preventive maintenance routines?

# Search — API Specification

### Global full-text search
- **Method & path:** `GET /api/v1/search`
- **Purpose:** Full-text search across assets, work orders, inventory parts, and vendors using PostgreSQL tsvector and GIN indexes. Results are tenant-scoped, permission-aware (omitting entities caller cannot view), ranked by relevance score, and paginated.
- **Auth / role:** Bearer token required. Allowed roles: `ALL` (results filtered according to caller's permissions).
- **Used by screens:** `/(tabs)/search`, `/(search)/scan-lookup`

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| query | `q` | string | yes | Min 1 char, search keyword or barcode text | `"Conveyor motor"` |
| query | `type` | enum | no | `asset`, `work_order`, `part`, `vendor` | `"asset"` |
| query | `page` | number | no | Min 1, default 1 | `1` |
| query | `limit` | number | no | Min 1, max 100, default 20 | `20` |
| query | `siteId` | string (uuid) | no | Filter to specific site UUID | `"c7a1024e-4b6d-472e-9d2c-c5188f612089"` |
| header | `X-Site-Id` | string (uuid) | no | Current active site context | `"c7a1024e-4b6d-472e-9d2c-c5188f612089"` |

**Output — success (HTTP 200)**
```json
{
  "query": "Conveyor motor",
  "page": 1,
  "limit": 20,
  "totalHits": 4,
  "totalPages": 1,
  "countsByType": {
    "asset": 2,
    "work_order": 1,
    "part": 1,
    "vendor": 0
  },
  "results": [
    {
      "id": "asset-conv-001",
      "type": "asset",
      "title": "Main Packaging Conveyor Motor",
      "subtitle": "AST-MOT-042",
      "snippet": "3-Phase 480V Induction Motor installed on primary packaging line",
      "siteId": "c7a1024e-4b6d-472e-9d2c-c5188f612089",
      "metadata": {
        "status": "OPERATIONAL",
        "location": "Packaging Hall B"
      },
      "score": 0.892
    },
    {
      "id": "wo-uuid-5512",
      "type": "work_order",
      "title": "Replace conveyor motor drive belt",
      "subtitle": "WO-1038",
      "snippet": "Scheduled PM replacement of belt tensioner and drive pulley",
      "siteId": "c7a1024e-4b6d-472e-9d2c-c5188f612089",
      "metadata": {
        "status": "OPEN",
        "priority": "HIGH"
      },
      "score": 0.741
    }
  ]
}
```
| Field | Type | Nullable | Notes |
|---|---|---|---|
| `query` | string | no | Search query executed |
| `page` | number | no | Current page |
| `limit` | number | no | Limit per page |
| `totalHits` | number | no | Total results matching query |
| `totalPages` | number | no | Total calculated pages |
| `countsByType` | object | no | Map of matched counts per entity type |
| `results[].id` | string (uuid) | no | Target record UUID |
| `results[].type` | enum | no | `asset`, `work_order`, `part`, `vendor` |
| `results[].title` | string | no | Primary record display name |
| `results[].subtitle` | string | yes | Code, SKU, or WO number |
| `results[].snippet` | string | yes | Context excerpt with match snippet |
| `results[].siteId` | string | yes | Associated site UUID |
| `results[].score` | number | no | PostgreSQL full-text rank score |

**Pagination / sorting / filtering:** Paginated via `page` and `limit`. Sorted automatically by `score` descending. Filtered by `type` and `siteId`.

**Errors**
| HTTP status | When | Response body shape |
|---|---|---|
| `400` | Missing `q` parameter | `{ "statusCode": 400, "message": "q parameter must not be empty" }` |
| `401` | Unauthorized | `{ "statusCode": 401, "message": "Unauthorized" }` |

**Side effects:** None (read-only query).
**Mobile notes:** Debounced by 300ms on text input. Stale time: 10 seconds. Results cached in memory.

---

## Shared types & enums

### SearchControllerSearchType
```typescript
export type SearchControllerSearchType = 'asset' | 'work_order' | 'part' | 'vendor';
```

### SearchCountsByTypeDto
```typescript
export interface SearchCountsByTypeDto {
  asset?: number;
  work_order?: number;
  part?: number;
  vendor?: number;
}
```

---

## Status/state transitions
- Search is a query engine. No status transitions exist.

---

## Open questions
- `UNKNOWN — needs confirmation`: Does the search endpoint support fuzzy matching or spelling correction for typographical errors?
- `UNKNOWN — needs confirmation`: What is the maximum number of recent search terms stored in local device storage?

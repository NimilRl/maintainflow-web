# Escalation Rules — API Specification

### List Escalation Rules
- **Method & path:** `GET /api/v1/escalation-rules`
- **Purpose:** Retrieves all escalation rules configured for the tenant.
- **Auth / role:** Bearer token; `owner`, `admin`.
- **Used by screens:** Escalation Rules Directory Screen (`/(tabs)/admin/escalations`).

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| header | `Authorization` | string | yes | `Bearer <token>` | `Bearer eyJhbGci...` |

**Output — success (HTTP 200)**
```json
[
  {
    "id": "r1a2b3c4-d5e6-7f8a-9b0c-1d2e3f4a5b6c",
    "tenantId": "e0a1b2c3-d4e5-f6a7-b8c9-d0e1f2a3b4c5",
    "appliesTo": "work_order",
    "isActive": true,
    "escalateToUserId": null,
    "escalateToRoleId": "system-role-manager",
    "conditions": [
      {
        "field": "priority",
        "op": "eq",
        "value": "high"
      },
      {
        "field": "age_hours",
        "op": "gte",
        "value": "4"
      }
    ],
    "createdAt": "2026-03-01T10:00:00.000Z",
    "updatedAt": "2026-08-15T12:00:00.000Z"
  }
]
```
| Field | Type | Nullable | Notes |
|---|---|---|---|
| `id` | uuid | no | Rule UUID |
| `appliesTo` | enum | no | `"work_order"` or `"purchase_order"` |
| `isActive` | boolean | no | Active/inactive state |
| `conditions` | array | no | Array of rule condition objects |
| `conditions[].field` | enum | no | `"priority"`, `"status"`, `"age_hours"`, `"overdue"`, `"unassigned"` |
| `conditions[].op` | enum | no | `"eq"`, `"in"`, `"gte"` |
| `conditions[].value` | string | no | Target value to evaluate against |
| `escalateToUserId` | uuid | yes | Target user recipient |
| `escalateToRoleId` | string | yes | Target role recipient |

**Errors**
| HTTP status | When | Response body shape |
|---|---|---|
| 401 | Missing token | `{ "statusCode": 401, "message": "Unauthorized" }` |
| 403 | Forbidden role | `{ "statusCode": 403, "message": "Forbidden resource" }` |

**Side effects:** None.
**Mobile notes:** Stale time: 60 seconds.

---

### Create Escalation Rule
- **Method & path:** `POST /api/v1/escalation-rules`
- **Purpose:** Creates a new automated escalation policy.
- **Auth / role:** Bearer token; `owner`, `admin`.
- **Used by screens:** Rule Builder & Condition Configurator (`/admin/escalations/rule-builder`).

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| body | `appliesTo` | enum | yes | `"work_order"`, `"purchase_order"` | `"work_order"` |
| body | `conditions` | array | yes | Min 1 condition object | `[{"field": "overdue", "op": "eq", "value": "true"}]` |
| body | `escalateToUserId` | uuid | no | Required if `escalateToRoleId` is null | `null` |
| body | `escalateToRoleId` | string | no | Required if `escalateToUserId` is null | `"system-role-admin"` |
| body | `isActive` | boolean | no | Defaults to true | `true` |

**Output — success (HTTP 201)**
Returns created escalation rule object.

**Errors**
| HTTP status | When | Response body shape |
|---|---|---|
| 400 | Missing conditions or target recipient | `{ "statusCode": 400, "message": "At least one condition required" }` |

---

### Update Escalation Rule
- **Method & path:** `PATCH /api/v1/escalation-rules/{id}`
- **Purpose:** Updates conditions, targets, or toggles active state of a rule.
- **Auth / role:** Bearer token; `owner`, `admin`.
- **Used by screens:** Quick toggle switch on directory, Rule Builder sheet.

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| path | `id` | uuid | yes | Rule UUID | `"r1a2b3c4-d5e6-7f8a-9b0c-1d2e3f4a5b6c"` |
| body | `isActive` | boolean | no | Toggle switch state | `false` |
| body | `conditions` | array | no | Updated conditions list | `[...]` |

**Output — success (HTTP 200)**
Returns updated rule object.

---

### Delete Escalation Rule
- **Method & path:** `DELETE /api/v1/escalation-rules/{id}`
- **Purpose:** Permanently deletes an escalation rule.
- **Auth / role:** Bearer token; `owner`, `admin`.
- **Used by screens:** Escalation Rules Directory Screen (`/(tabs)/admin/escalations`).

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| path | `id` | uuid | yes | Rule UUID | `"r1a2b3c4-d5e6-7f8a-9b0c-1d2e3f4a5b6c"` |

**Output — success (HTTP 204)**
Empty body.

---

## Shared types & enums

```typescript
export enum EscalationTargetEnum {
  WORK_ORDER = "work_order",
  PURCHASE_ORDER = "purchase_order",
}

export enum EscalationConditionDtoField {
  PRIORITY = "priority",
  STATUS = "status",
  AGE_HOURS = "age_hours",
  OVERDUE = "overdue",
  UNASSIGNED = "unassigned",
}

export enum EscalationConditionDtoOp {
  EQ = "eq",
  IN = "in",
  GTE = "gte",
}
```

## Status/state transitions
Rules themselves only transition between `isActive = true` (Armed / Active) and `isActive = false` (Paused / Disabled).

## Open questions
- `UNKNOWN — needs confirmation`: Can escalation rules perform automated state transitions (e.g. automatically bumping a Work Order priority from Medium to High) or do they exclusively trigger notifications?

# Auth — API Specification

### Login
- **Method & path:** `POST /api/v1/auth/login`
- **Purpose:** Verifies user credentials and company slug, issuing an access JWT and a refresh JWT along with user profile and site permissions.
- **Auth / role:** Public unauthenticated endpoint.
- **Used by screens:** Sign In Screen (`/auth/login`).

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| body | `email` | string | yes | Valid email address | `"technician@maintainflow.com"` |
| body | `password` | string | yes | Min 8 characters | `"SecurePassword123!"` |
| body | `companySlug` | string | no | Subdomain/company slug identifier | `"acme-manufacturing"` |

**Output — success (HTTP 200)**
```json
{
  "user": {
    "id": "u1a2b3c4-d5e6-7f8a-9b0c-1d2e3f4a5b6c",
    "email": "technician@maintainflow.com",
    "firstName": "Alex",
    "lastName": "Vance",
    "tenantId": "e0a1b2c3-d4e5-f6a7-b8c9-d0e1f2a3b4c5",
    "phone": "+1-555-0199",
    "avatarUrl": null,
    "status": "active",
    "siteAccess": [
      {
        "siteId": "a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d",
        "roleId": "system-role-technician",
        "roleName": "Technician",
        "site": {
          "id": "a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d",
          "name": "Main Plant"
        }
      }
    ]
  },
  "company": {
    "id": "e0a1b2c3-d4e5-f6a7-b8c9-d0e1f2a3b4c5",
    "name": "Acme Manufacturing",
    "slug": "acme-manufacturing"
  },
  "sites": [
    {
      "id": "a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d",
      "name": "Main Plant",
      "timezone": "America/New_York"
    }
  ],
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refreshToken": "d8e9f0a1-b2c3-4d5e-6f7a-8b9c0d1e2f3a"
}
```
| Field | Type | Nullable | Notes |
|---|---|---|---|
| `accessToken` | string | no | Short-lived JWT Bearer token |
| `refreshToken` | string | no | Long-lived refresh token stored in SecureStore |
| `user` | object | no | User profile & site access mappings |
| `company` | object | yes | Tenant details |
| `sites` | array | no | Facilities user is authorized to access |

**Errors**
| HTTP status | When | Response body shape |
|---|---|---|
| 400 | Invalid payload format | `{ "statusCode": 400, "message": ["email must be an email"] }` |
| 401 | Invalid credentials or inactive user | `{ "statusCode": 401, "message": "Invalid email or password" }` |

**Side effects:** Creates new active session record in database.
**Mobile notes:** Store `accessToken` and `refreshToken` in `expo-secure-store`. Never in AsyncStorage.

---

### Signup (Organization Registration)
- **Method & path:** `POST /api/v1/auth/signup`
- **Purpose:** Registers a new organization, tenant workspace, primary site, and creates the first `owner` admin user.
- **Auth / role:** Public unauthenticated endpoint.
- **Used by screens:** Organization Registration Screen (`/auth/signup`).

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| body | `email` | string | yes | Valid email | `"founder@acme.com"` |
| body | `password` | string | yes | Min 8 characters | `"ComplexPass123!"` |
| body | `firstName` | string | yes | Min 1 char | `"Sarah"` |
| body | `lastName` | string | yes | Min 1 char | `"Connor"` |
| body | `companyName` | string | yes | 1–100 chars | `"Cyberdyne Systems"` |
| body | `siteName` | string | no | Facility name (defaults to "Main Facility") | `"Building 4"` |
| body | `timezone` | string | no | IANA timezone | `"America/Los_Angeles"` |

**Output — success (HTTP 201)**
Returns exact same structure as `POST /api/v1/auth/login` (`LoginResponseData` with tokens).

**Errors**
| HTTP status | When | Response body shape |
|---|---|---|
| 400 | Validation error | `{ "statusCode": 400, "message": ["password is too weak"] }` |
| 409 | Email already registered | `{ "statusCode": 409, "message": "Email is already in use" }` |

---

### Refresh Access Token
- **Method & path:** `POST /api/v1/auth/refresh`
- **Purpose:** Exchanges a valid refresh token for a fresh access token without user credentials.
- **Auth / role:** Refresh token Bearer header or body payload.
- **Used by screens:** Automated background network client interceptor.

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| body | `refreshToken` | string | yes | Active refresh token UUID | `"d8e9f0a1-b2c3-4d5e-6f7a-8b9c0d1e2f3a"` |

**Output — success (HTTP 200)**
```json
{
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refreshToken": "e9f0a1b2-c3d4-5e6f-7a8b-9c0d1e2f3a4b"
}
```

**Errors**
| HTTP status | When | Response body shape |
|---|---|---|
| 401 | Refresh token expired, revoked, or invalid | `{ "statusCode": 401, "message": "Invalid refresh token" }` |

**Mobile notes:** On 401, mobile app clears secure store and resets navigation to `/auth/login`.

---

### Logout
- **Method & path:** `POST /api/v1/auth/logout`
- **Purpose:** Revokes the current device session and invalidates the active refresh token.
- **Auth / role:** Bearer token; any authenticated user.
- **Used by screens:** Sidebar Drawer logout button, Settings.

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| header | `Authorization` | string | yes | `Bearer <token>` | `Bearer eyJhbGci...` |
| body | `refreshToken` | string | no | Optional token to invalidate | `"d8e9f0a1..."` |

**Output — success (HTTP 200)**
```json
{
  "message": "Logged out successfully"
}
```

---

### Get Authenticated User Profile (`Me`)
- **Method & path:** `GET /api/v1/auth/me`
- **Purpose:** Fetches current user account details, avatar, assigned roles, and site access list.
- **Auth / role:** Bearer token; any authenticated user.
- **Used by screens:** Global App Header, User Profile, Security.

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| header | `Authorization` | string | yes | `Bearer <token>` | `Bearer eyJhbGci...` |

**Output — success (HTTP 200)**
```json
{
  "id": "u1a2b3c4-d5e6-7f8a-9b0c-1d2e3f4a5b6c",
  "email": "technician@maintainflow.com",
  "firstName": "Alex",
  "lastName": "Vance",
  "phone": "+1-555-0199",
  "avatarUrl": "https://api.maintainflow.com/avatars/u1.jpg",
  "status": "active",
  "tenantId": "e0a1b2c3-d4e5-f6a7-b8c9-d0e1f2a3b4c5",
  "siteAccess": [
    {
      "siteId": "a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d",
      "role": {
        "id": "technician",
        "name": "Technician",
        "slug": "technician"
      }
    }
  ]
}
```

---

### Update Own Profile
- **Method & path:** `PATCH /api/v1/auth/me`
- **Purpose:** Updates first name, last name, phone number, or avatar image of current user.
- **Auth / role:** Bearer token; any authenticated user.
- **Used by screens:** Profile Edit Screen (`/settings/profile`).

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| body | `firstName` | string | no | Min 1 char | `"Alexander"` |
| body | `lastName` | string | no | Min 1 char | `"Vance"` |
| body | `phone` | string | no | Phone string | `"+1-555-0144"` |
| body | `avatarUrl` | string | no | Valid URL | `"https://storage..."` |

**Output — success (HTTP 200)**
Returns updated user profile object.

---

### Change Password
- **Method & path:** `POST /api/v1/auth/change-password`
- **Purpose:** Updates user password after verifying current credentials and invalidates all other active sessions.
- **Auth / role:** Bearer token; any authenticated user.
- **Used by screens:** Security & Active Sessions Screen (`/auth/security`).

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| body | `currentPassword` | string | yes | Current password | `"OldPass123!"` |
| body | `newPassword` | string | yes | Min 8 characters | `"NewSecurePass456!"` |

**Output — success (HTTP 204)**
Empty body.

---

### Forgot Password
- **Method & path:** `POST /api/v1/auth/forgot-password`
- **Purpose:** Sends password reset instructions with one-time token to user email. Rate-limited to 3 requests per minute. Always returns 200 to prevent user enumeration.
- **Auth / role:** Public unauthenticated endpoint.
- **Used by screens:** Forgot Password Screen (`/auth/forgot-password`).

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| body | `email` | string | yes | Registered email | `"user@example.com"` |

**Output — success (HTTP 200)**
```json
{
  "message": "If an account with that email exists, password reset instructions have been sent."
}
```

---

### Reset Password
- **Method & path:** `POST /api/v1/auth/reset-password`
- **Purpose:** Validates one-time reset token, sets new password, and revokes previous sessions.
- **Auth / role:** Public unauthenticated endpoint.
- **Used by screens:** Reset Password Screen (`/auth/reset-password`).

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| body | `token` | string | yes | One-time token from email link | `"t1a2b3c4d5..."` |
| body | `newPassword` | string | yes | Min 8 characters | `"FreshPassword789!"` |

**Output — success (HTTP 200)**
```json
{
  "message": "Password has been successfully reset. You may now log in with your new password."
}
```

---

### List Active Sessions
- **Method & path:** `GET /api/v1/auth/sessions`
- **Purpose:** Returns list of active device sessions and logins for the current user.
- **Auth / role:** Bearer token; any authenticated user.
- **Used by screens:** Security & Active Sessions Screen (`/auth/security`).

**Output — success (HTTP 200)**
```json
[
  {
    "id": "s1a2b3c4-d5e6-7f8a-9b0c-1d2e3f4a5b6c",
    "ip": "72.14.201.5",
    "userAgent": "MaintainFlow-iOS/1.2 (iPhone 15 Pro)",
    "current": true,
    "lastActiveAt": "2026-10-15T16:30:00.000Z",
    "createdAt": "2026-10-10T09:00:00.000Z"
  }
]
```

---

### Revoke Session
- **Method & path:** `DELETE /api/v1/auth/sessions/{id}`
- **Purpose:** Remotely invalidates a specific active session.
- **Auth / role:** Bearer token; any authenticated user.
- **Used by screens:** Security & Active Sessions Screen (`/auth/security`).

**Output — success (HTTP 204)**
Empty body.

---

### Logout All Sessions
- **Method & path:** `POST /api/v1/auth/logout-all`
- **Purpose:** Revokes all active refresh tokens and sessions for user across all devices.
- **Auth / role:** Bearer token; any authenticated user.
- **Used by screens:** Security & Active Sessions Screen (`/auth/security`).

**Output — success (HTTP 204)**
Empty body.

---

### Accept Invite
- **Method & path:** `POST /api/v1/users/accept-invite`
- **Purpose:** Accepts tenant membership invitation and initializes password for invited user.
- **Auth / role:** Public unauthenticated endpoint.
- **Used by screens:** Accept Team Invite Screen (`/auth/accept-invite`).

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| body | `inviteToken` | string | yes | Token from invite email URL | `"inv_98412894..."` |
| body | `password` | string | yes | Min 8 characters | `"MyPassword123!"` |

**Output — success (HTTP 200)**
```json
{
  "message": "Invite accepted successfully. Please sign in."
}
```

---

## Shared types & enums

```typescript
export interface AuthUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: "owner" | "admin" | "manager" | "technician" | "requester" | "operator" | "viewer";
  avatarUrl?: string | null;
  phone?: string | null;
  tenantId?: string;
}

export interface UserSession {
  id: string;
  ip: string;
  userAgent: string;
  current: boolean;
  lastActiveAt: string;
  createdAt: string;
}
```

## Status/state transitions
- User Session: `Active` → `Revoked` / `Expired` via `/auth/logout`, `/auth/sessions/{id}`, or `/auth/logout-all`.
- Password: `Current` → `Rotated` via `/auth/change-password` or `/auth/reset-password`.

## Open questions
- `UNKNOWN — needs confirmation`: Does `POST /api/v1/auth/refresh` support sliding session expirations, or is there a hard maximum ceiling on session lifespan?

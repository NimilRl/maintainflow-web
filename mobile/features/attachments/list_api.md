# Attachments — API Specification

### Get Presigned Upload URL
- **Method & path:** `POST /api/v1/attachments/presigned-url`
- **Purpose:** Initiates the 3-step file upload flow by generating a secure presigned S3/storage PUT URL.
- **Auth / role:** Bearer token; `owner`, `admin`, `manager`, `technician`, `requester`.
- **Used by screens:** Photo Capture & Upload BottomSheet (`/attachments/upload-sheet`).

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| header | `Authorization` | string | yes | `Bearer <token>` | `Bearer eyJhbGci...` |
| body | `fileName` | string | yes | File name with extension | `"motor_bearing_failure.jpg"` |
| body | `fileType` | string | yes | MIME type (`image/jpeg`, `image/png`, `application/pdf`) | `"image/jpeg"` |
| body | `size` | number | yes | File size in bytes (max 52,428,800 bytes / 50MB) | `2458900` |
| body | `ownerType` | enum | yes | `"asset"`, `"work_order"`, `"part"`, `"request"` | `"work_order"` |
| body | `ownerId` | uuid | yes | UUID of the host entity | `"w1a2b3c4-d5e6-7f8a-9b0c-1d2e3f4a5b6c"` |

**Output — success (HTTP 201)**
```json
{
  "uploadUrl": "https://storage.maintainflow.com/tenants/e0a1/attachments/motor_bearing.jpg?X-Amz-Signature=...",
  "key": "tenants/e0a1/attachments/motor_bearing.jpg",
  "method": "PUT",
  "headers": {
    "Content-Type": "image/jpeg"
  }
}
```
| Field | Type | Nullable | Notes |
|---|---|---|---|
| `uploadUrl` | string | no | Temporary presigned upload destination |
| `key` | string | no | Object storage key identifier |
| `method` | string | no | HTTP method for upload (typically `"PUT"`) |
| `headers` | object | yes | Required headers to pass when executing PUT |

**Errors**
| HTTP status | When | Response body shape |
|---|---|---|
| 400 | File too large or unsupported type | `{ "statusCode": 400, "message": "File size exceeds 50MB limit" }` |
| 401 | Unauthorized | `{ "statusCode": 401, "message": "Unauthorized" }` |

**Side effects:** Pre-allocates object storage slot.
**Mobile notes:** Mobile client executes HTTP PUT directly to `uploadUrl` with binary payload.

---

### Confirm Attachment Upload
- **Method & path:** `POST /api/v1/attachments/confirm`
- **Purpose:** Confirms successful S3 PUT upload, creates the database attachment record, and associates it with the owner entity.
- **Auth / role:** Bearer token; `owner`, `admin`, `manager`, `technician`, `requester`.
- **Used by screens:** Photo Capture & Upload BottomSheet (`/attachments/upload-sheet`).

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| body | `key` | string | yes | Storage key from presigned step | `"tenants/e0a1/attachments/motor_bearing.jpg"` |
| body | `ownerType` | enum | yes | `"asset"`, `"work_order"`, `"part"`, `"request"` | `"work_order"` |
| body | `ownerId` | uuid | yes | Host entity UUID | `"w1a2b3c4-d5e6-7f8a-9b0c-1d2e3f4a5b6c"` |
| body | `fileName` | string | yes | Display file name | `"motor_bearing_failure.jpg"` |
| body | `fileType` | string | yes | MIME type | `"image/jpeg"` |
| body | `fileSizeBytes` | number | yes | Size in bytes | `2458900` |

**Output — success (HTTP 201)**
```json
{
  "id": "a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d",
  "fileName": "motor_bearing_failure.jpg",
  "fileType": "image/jpeg",
  "fileSizeBytes": 2458900,
  "key": "tenants/e0a1/attachments/motor_bearing.jpg",
  "ownerType": "work_order",
  "ownerId": "w1a2b3c4-d5e6-7f8a-9b0c-1d2e3f4a5b6c",
  "createdAt": "2026-10-15T16:00:00.000Z",
  "uploadedBy": {
    "id": "u1a2b3c4-d5e6-7f8a-9b0c-1d2e3f4a5b6c",
    "firstName": "John",
    "lastName": "Doe"
  }
}
```

---

### List Attachments for Entity
- **Method & path:** `GET /api/v1/attachments/{ownerType}/{ownerId}`
- **Purpose:** Retrieves all file attachments linked to a designated entity.
- **Auth / role:** Bearer token; `owner`, `admin`, `manager`, `technician`, `requester`, `viewer`.
- **Used by screens:** Attachment Gallery & Document List Screen (`/attachments/gallery`).

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| path | `ownerType` | enum | yes | `"asset"`, `"work_order"`, `"part"`, `"request"` | `"work_order"` |
| path | `ownerId` | uuid | yes | Entity UUID | `"w1a2b3c4-d5e6-7f8a-9b0c-1d2e3f4a5b6c"` |

**Output — success (HTTP 200)**
```json
[
  {
    "id": "a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d",
    "fileName": "motor_bearing_failure.jpg",
    "fileType": "image/jpeg",
    "fileSizeBytes": 2458900,
    "key": "tenants/e0a1/attachments/motor_bearing.jpg",
    "ownerType": "work_order",
    "ownerId": "w1a2b3c4-d5e6-7f8a-9b0c-1d2e3f4a5b6c",
    "createdAt": "2026-10-15T16:00:00.000Z",
    "uploadedBy": {
      "id": "u1a2b3c4-d5e6-7f8a-9b0c-1d2e3f4a5b6c",
      "firstName": "John",
      "lastName": "Doe"
    }
  }
]
```

---

### Get Presigned Download URL
- **Method & path:** `GET /api/v1/attachments/{id}/download`
- **Purpose:** Returns a temporary presigned download URL for viewing or downloading the full-resolution file.
- **Auth / role:** Bearer token; any role with entity access.
- **Used by screens:** Full-Screen Photo Lightbox (`/attachments/lightbox`), Document Viewer.

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| path | `id` | uuid | yes | Attachment UUID | `"a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d"` |

**Output — success (HTTP 200)**
```json
{
  "downloadUrl": "https://storage.maintainflow.com/tenants/e0a1/attachments/motor_bearing.jpg?X-Amz-Signature=...",
  "fileName": "motor_bearing_failure.jpg",
  "fileType": "image/jpeg",
  "expiresInSeconds": 3600
}
```

---

### Upload File (Multipart Fallback)
- **Method & path:** `POST /api/v1/attachments/{ownerType}/{ownerId}`
- **Purpose:** Direct multipart/form-data upload fallback if direct S3 PUT fails or is blocked by network proxies.
- **Auth / role:** Bearer token; `owner`, `admin`, `manager`, `technician`, `requester`.
- **Used by screens:** Photo Capture & Upload BottomSheet (`/attachments/upload-sheet`).

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| path | `ownerType` | enum | yes | `"asset"`, `"work_order"`, `"part"`, `"request"` | `"asset"` |
| path | `ownerId` | uuid | yes | Host UUID | `"b1a2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d"` |
| body | `file` | binary / multipart | yes | Max 50MB file | binary |

**Output — success (HTTP 201)**
Returns `AttachmentResponseDto` object.

---

### Delete Attachment
- **Method & path:** `DELETE /api/v1/attachments/{id}`
- **Purpose:** Deletes the attachment record and removes the object from storage.
- **Auth / role:** Bearer token; `owner`, `admin`, `manager`, or original uploader.
- **Used by screens:** Attachment Gallery (`/attachments/gallery`), Photo Lightbox.

**Input**
| Where | Field | Type | Required | Validation / allowed values | Example |
|---|---|---|---|---|---|
| path | `id` | uuid | yes | Attachment UUID | `"a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d"` |

**Output — success (HTTP 204)**
Empty body.

---

## Shared types & enums

```typescript
export type AttachmentOwnerType =
  | "asset"
  | "work_order"
  | "part"
  | "request";
```

## Status/state transitions
Attachments do not have multi-state lifecycles. They are created (`POST /confirm` or multipart upload) and permanently removed (`DELETE /attachments/{id}`).

## Open questions
- `UNKNOWN — needs confirmation`: What is the expiration window of presigned download URLs (e.g. 1 hour / 3600 seconds)?
- `UNKNOWN — needs confirmation`: Does the storage provider support direct image transformations (e.g. `?w=300&h=300` query parameters) for low-bandwidth mobile thumbnails?

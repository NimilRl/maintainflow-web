# API Swagger Summary

## Header

| Field | Value |
|---|---|
| OpenAPI Version | 3.0.0 |
| API Title | CMMS API |
| API Version | 1.0 |
| Number of Paths | 143 |
| Number of Operations | 195 |

### Servers

| URL | Description |
|---|---|
| `http://localhost:3000` | Local development |

---

## Operations by Tag

### Analytics

| Method | Path | Summary | Auth | Request Body Schema | Success Status | Response Schema | Error Codes | X-Site-Id |
|---|---|---|---|---|---|---|---|---|
| GET | `/api/v1/analytics/costs-by-type` | Work-order costs grouped by cost type | bearer | — | 200 | inline | 400,401,403,500 | Yes |
| GET | `/api/v1/analytics/costs-over-time` | Work-order costs over the last 6 months | bearer | — | 200 | inline | 400,401,403,500 | Yes |
| GET | `/api/v1/analytics/wo-status` | Work-order count by status | bearer | — | 200 | inline | 400,401,403,500 | Yes |
| GET | `/api/v1/analytics/asset-status` | Asset count by status | bearer | — | 200 | inline | 400,401,403,500 | Yes |
| GET | `/api/v1/analytics/kpis` | Executive KPI summary dashboard metrics | bearer | — | 200 | KpiSummaryResponseDto | 400,401,403,500 | — |
| GET | `/api/v1/analytics/mttr-mtbf` | Mean Time to Repair (MTTR) and Mean Time Between Failures (MTBF) | bearer | — | 200 | MttrMtbfResponseDto | 400,401,403,500 | — |
| GET | `/api/v1/analytics/pm-compliance` | Preventive maintenance (PM) compliance metrics | bearer | — | 200 | PmComplianceResponseDto | 400,401,403,500 | — |
| GET | `/api/v1/analytics/asset-costs` | Asset cost roll-up aggregations | bearer | — | 200 | AssetCostRollupResponseDto | 400,401,403,500 | — |

### Asset Collections

| Method | Path | Summary | Auth | Request Body Schema | Success Status | Response Schema | Error Codes | X-Site-Id |
|---|---|---|---|---|---|---|---|---|
| GET | `/api/v1/asset-collections` | List asset collections | bearer | — | 200 | inline | 401,403 | — |
| POST | `/api/v1/asset-collections` | Create asset collection | bearer | CreateAssetCollectionDto | 201 | inline | 400,401,403 | — |
| GET | `/api/v1/asset-collections/{id}` | Get asset collection | bearer | — | 200 | inline | 401,403,404 | — |
| PATCH | `/api/v1/asset-collections/{id}` | Update asset collection | bearer | UpdateAssetCollectionDto | 200 | inline | 400,401,403,404 | — |
| DELETE | `/api/v1/asset-collections/{id}` | Delete asset collection | bearer | — | 204 | — | 401,403,404 | — |
| POST | `/api/v1/asset-collections/{id}/items` | Add asset to collection | bearer | AddCollectionItemDto | 201 | inline | 400,401,403,404,409 | — |
| DELETE | `/api/v1/asset-collections/{id}/items/{assetId}` | Remove asset from collection | bearer | — | 204 | — | 401,403,404 | — |

### Assets

| Method | Path | Summary | Auth | Request Body Schema | Success Status | Response Schema | Error Codes | X-Site-Id |
|---|---|---|---|---|---|---|---|---|
| POST | `/api/v1/assets` | Create an asset | bearer | CreateAssetDto | 201 | inline | 400,401,403,500 | Yes |
| GET | `/api/v1/assets` | List assets | bearer | — | 200 | inline | 400,401,403,500 | Yes |
| POST | `/api/v1/assets/import` | Import assets from CSV or structured rows | bearer | ImportAssetsDto | 200 | ImportAssetsResponseDto | 400,401,403,500 | — |
| GET | `/api/v1/assets/hierarchy` | Asset hierarchy tree | bearer | — | 200 | inline | 400,401,403,500 | Yes |
| GET | `/api/v1/assets/lookup-by-qr` | Lookup asset by QR / barcode | bearer | — | 200 | inline | 400,401,403,404,500 | — |
| GET | `/api/v1/assets/{id}` | Get asset by ID | bearer | — | 200 | inline | 400,401,403,404,500 | — |
| PATCH | `/api/v1/assets/{id}` | Update asset | bearer | UpdateAssetDto | 200 | inline | 400,401,403,404,500 | — |
| DELETE | `/api/v1/assets/{id}` | Delete asset | bearer | — | 204 | — | 400,401,403,404,500 | — |
| POST | `/api/v1/assets/{id}/status` | Change asset status | bearer | UpdateAssetStatusDto | 200 | inline | 400,401,403,404,500 | — |
| GET | `/api/v1/assets/{id}/history` | Get asset status history | bearer | — | 200 | inline | 400,401,403,404,500 | — |
| POST | `/api/v1/assets/{id}/downtime` | Log asset downtime event | bearer | CreateAssetDowntimeDto | 201 | inline | 400,401,403,404,409,500 | — |
| PATCH | `/api/v1/assets/{id}/downtime/{downtimeId}` | End asset downtime event | bearer | UpdateAssetDowntimeDto | 200 | inline | 400,401,403,404,409,500 | — |

### Attachments

| Method | Path | Summary | Auth | Request Body Schema | Success Status | Response Schema | Error Codes | X-Site-Id |
|---|---|---|---|---|---|---|---|---|
| POST | `/api/v1/attachments/presigned-url` | Generate presigned S3 upload URL | bearer | GetPresignedUrlDto | 200 | PresignedUrlResponseDto | 400,401,403,404 | — |
| POST | `/api/v1/attachments/confirm` | Confirm S3 upload and record attachment | bearer | ConfirmAttachmentDto | 201 | AttachmentResponseDto | 400,401,403,404 | — |
| GET | `/api/v1/attachments/{id}/download-url` | Get presigned download URL for attachment | bearer | — | 200 | DownloadUrlResponseDto | 401,403,404 | — |
| POST | `/api/v1/attachments/{ownerType}/{ownerId}` | Upload file attachment (multipart fallback) | bearer | — | 201 | AttachmentResponseDto | 400,401,403,404 | — |
| GET | `/api/v1/attachments/{ownerType}/{ownerId}` | List attachments for entity | bearer | — | 200 | inline | 401,403,404 | — |
| DELETE | `/api/v1/attachments/{id}` | Delete attachment by ID | bearer | — | 204 | — | 401,403,404 | — |

### Audit Logs

| Method | Path | Summary | Auth | Request Body Schema | Success Status | Response Schema | Error Codes | X-Site-Id |
|---|---|---|---|---|---|---|---|---|
| GET | `/api/v1/audit-logs` | Query tenant audit logs (compliance ledger) | bearer | — | 200 | inline | 401,403 | — |

### Auth

| Method | Path | Summary | Auth | Request Body Schema | Success Status | Response Schema | Error Codes | X-Site-Id |
|---|---|---|---|---|---|---|---|---|
| POST | `/api/v1/auth/signup` | Register a new company and admin user | public | SignupDto | 201 | SignupResponseDto | 400,409 | — |
| POST | `/api/v1/auth/login` | Authenticate with email + password (+ optional companySlug) | public | LoginDto | 200 | LoginResponseDto | 400,401,409,429 | — |
| POST | `/api/v1/auth/refresh` | Rotate refresh token and issue a new token pair | public | RefreshTokenDto | 200 | RefreshTokenResponseDto | 400,401,429 | — |
| POST | `/api/v1/auth/logout` | Revoke the current session | bearer | — | 204 | — | 401 | — |
| GET | `/api/v1/auth/sessions` | List active sessions for the authenticated user | bearer | — | 200 | inline | 401 | — |
| DELETE | `/api/v1/auth/sessions/{id}` | Revoke a specific active session | bearer | — | 204 | — | 401,404 | — |
| POST | `/api/v1/auth/logout-all` | Revoke all sessions across all devices | bearer | — | 204 | — | 401 | — |
| GET | `/api/v1/auth/me` | Get the authenticated user profile | bearer | — | 200 | UserMeResponseDto | 401 | — |
| PATCH | `/api/v1/auth/me` | Update own profile | bearer | UpdateMeDto | 200 | UpdateMeResponseDto | 400,401 | — |
| POST | `/api/v1/auth/me` **DEPRECATED** | Get the authenticated user (POST — deprecated; use GET /auth/me) | bearer | — | 200 | LegacyMeResponseDto | 401 | — |
| POST | `/api/v1/auth/change-password` | Change own password | bearer | ChangePasswordDto | 204 | — | 400,401 | — |
| POST | `/api/v1/auth/forgot-password` | Request a password-reset email | bearer | ForgotPasswordDto | 200 | MessageResponseDto | 400,429 | — |
| POST | `/api/v1/auth/reset-password` | Reset password using a one-time token | bearer | ResetPasswordDto | 200 | MessageResponseDto | 400,401,429 | — |

### Categories

| Method | Path | Summary | Auth | Request Body Schema | Success Status | Response Schema | Error Codes | X-Site-Id |
|---|---|---|---|---|---|---|---|---|
| POST | `/api/v1/categories` | Create a category | bearer | CreateCategoryDto | 201 | inline | 400,401,403,500 | — |
| GET | `/api/v1/categories` | List categories | bearer | — | 200 | inline | 400,401,403,500 | — |
| GET | `/api/v1/categories/{id}` | Get category by ID | bearer | — | 200 | inline | 400,401,403,404,500 | — |
| PATCH | `/api/v1/categories/{id}` | Update category | bearer | UpdateCategoryDto | 200 | inline | 400,401,403,404,500 | — |
| DELETE | `/api/v1/categories/{id}` | Delete category | bearer | — | 204 | — | 400,401,403,404,500 | — |

### Company

| Method | Path | Summary | Auth | Request Body Schema | Success Status | Response Schema | Error Codes | X-Site-Id |
|---|---|---|---|---|---|---|---|---|
| GET | `/api/v1/company` | Get company profile | bearer | — | 200 | inline | 401 | — |
| PATCH | `/api/v1/company` | Update company profile | bearer | UpdateCompanyDto | 200 | inline | 400,401,403 | — |

### Escalation Rules

| Method | Path | Summary | Auth | Request Body Schema | Success Status | Response Schema | Error Codes | X-Site-Id |
|---|---|---|---|---|---|---|---|---|
| GET | `/api/v1/escalation-rules` | List escalation rules | bearer | — | 200 | inline | 401,403 | — |
| POST | `/api/v1/escalation-rules` | Create escalation rule | bearer | CreateEscalationRuleDto | 201 | inline | 400,401,403 | — |
| GET | `/api/v1/escalation-rules/{id}` | Get escalation rule | bearer | — | 200 | inline | 401,403,404 | — |
| PATCH | `/api/v1/escalation-rules/{id}` | Update escalation rule | bearer | UpdateEscalationRuleDto | 200 | inline | 400,401,403,404 | — |
| DELETE | `/api/v1/escalation-rules/{id}` | Delete escalation rule | bearer | — | 204 | — | 401,403,404 | — |

### Health

| Method | Path | Summary | Auth | Request Body Schema | Success Status | Response Schema | Error Codes | X-Site-Id |
|---|---|---|---|---|---|---|---|---|
| GET | `/api/v1/health` | Liveness probe | bearer | — | 200 | inline | 503 | — |
| GET | `/api/v1/ready` | Readiness probe | bearer | — | 200 | inline | 503 | — |

### Inventory

| Method | Path | Summary | Auth | Request Body Schema | Success Status | Response Schema | Error Codes | X-Site-Id |
|---|---|---|---|---|---|---|---|---|
| POST | `/api/v1/inventory/parts` | Create a part | bearer | CreatePartDto | 201 | inline | 400,401,403,500 | Yes |
| GET | `/api/v1/inventory/parts` | List parts | bearer | — | 200 | inline | 400,401,403,500 | Yes |
| GET | `/api/v1/inventory/parts/{id}` | Get part by ID | bearer | — | 200 | inline | 400,401,403,404,500 | — |
| PATCH | `/api/v1/inventory/parts/{id}` | Update part details | bearer | UpdatePartDto | 200 | inline | 400,401,403,404,500 | — |
| DELETE | `/api/v1/inventory/parts/{id}` | Soft-delete a part | bearer | — | 204 | — | 400,401,403,404,500 | — |
| POST | `/api/v1/inventory/parts/{id}/adjust` | Adjust stock quantity | bearer | AdjustInventoryDto | 201 | inline | 400,401,403,404,409,500 | — |
| GET | `/api/v1/inventory/transactions` | Query inventory transaction history (stock ledger) | bearer | — | 200 | inline | 400,401,403,500 | — |
| POST | `/api/v1/inventory/transfers` | Transfer parts between inventory locations | bearer | TransferInventoryDto | 201 | inline | 400,401,403,404,409,500 | — |
| POST | `/api/v1/inventory/cycle-counts` | Perform inventory cycle count with atomic ledger adjustments | bearer | CycleCountDto | 201 | CycleCountResponseDto | 400,401,403,404,500 | — |

### Locations

| Method | Path | Summary | Auth | Request Body Schema | Success Status | Response Schema | Error Codes | X-Site-Id |
|---|---|---|---|---|---|---|---|---|
| POST | `/api/v1/locations` | Create a location | bearer | CreateLocationDto | 201 | inline | 400,401,403,500 | Yes |
| GET | `/api/v1/locations` | List locations | bearer | — | 200 | inline | 400,401,403,500 | Yes |
| GET | `/api/v1/locations/{id}` | Get location by ID | bearer | — | 200 | inline | 400,401,403,404,500 | — |
| PATCH | `/api/v1/locations/{id}` | Update location | bearer | UpdateLocationDto | 200 | inline | 400,401,403,404,500 | — |
| DELETE | `/api/v1/locations/{id}` | Delete location | bearer | — | 204 | — | 400,401,403,404,500 | — |

### Meters

| Method | Path | Summary | Auth | Request Body Schema | Success Status | Response Schema | Error Codes | X-Site-Id |
|---|---|---|---|---|---|---|---|---|
| POST | `/api/v1/meters` | Create a meter | bearer | CreateMeterDto | 201 | inline | 400,401,403,404 | — |
| GET | `/api/v1/meters` | List meters | bearer | — | 200 | inline | 401,403 | — |
| GET | `/api/v1/meters/{id}` | Get meter details | bearer | — | 200 | inline | 401,403,404 | — |
| POST | `/api/v1/meters/{id}/readings` | Submit a meter reading | bearer | SubmitMeterReadingDto | 201 | inline | 400,401,403,404 | — |

### Notifications

| Method | Path | Summary | Auth | Request Body Schema | Success Status | Response Schema | Error Codes | X-Site-Id |
|---|---|---|---|---|---|---|---|---|
| GET | `/api/v1/notifications` | List notifications | bearer | — | 200 | inline | 401 | — |
| PATCH | `/api/v1/notifications/{id}/read` | Mark notification as read | bearer | — | 200 | inline | 401,404 | — |

### Preventive Maintenance

| Method | Path | Summary | Auth | Request Body Schema | Success Status | Response Schema | Error Codes | X-Site-Id |
|---|---|---|---|---|---|---|---|---|
| GET | `/api/v1/preventive-maintenance/jobs/status` | BullMQ job queue health for PM generation | bearer | — | 200 | inline | 400,401,403,500 | — |
| POST | `/api/v1/preventive-maintenance` | Create a PM plan | bearer | CreatePmDto | 201 | inline | 400,401,403,500 | Yes |
| GET | `/api/v1/preventive-maintenance` | List PM plans | bearer | — | 200 | inline | 400,401,403,500 | Yes |
| POST | `/api/v1/preventive-maintenance/preview` | Preview schedule occurrences | bearer | PreviewScheduleDto | 200 | inline | 400,401,403,500 | — |
| GET | `/api/v1/preventive-maintenance/upcoming` | List upcoming occurrences across active PM plans | bearer | — | 200 | UpcomingResponseDto | 400,401,403,500 | Yes |
| GET | `/api/v1/preventive-maintenance/{id}` | Get PM plan by ID | bearer | — | 200 | inline | 400,401,403,404,500 | — |
| PATCH | `/api/v1/preventive-maintenance/{id}` | Update PM plan | bearer | UpdatePmDto | 200 | inline | 400,401,403,404,500 | — |
| DELETE | `/api/v1/preventive-maintenance/{id}` | Soft-delete a PM plan | bearer | — | 204 | — | 400,401,403,404,500 | — |
| POST | `/api/v1/preventive-maintenance/{id}/skip-next` | Skip the next scheduled occurrence | bearer | — | 200 | inline | 400,401,403,404,409,500 | — |
| PATCH | `/api/v1/preventive-maintenance/{id}/toggle` | Toggle PM plan active/inactive | bearer | — | 200 | inline | 400,401,403,404,500 | — |
| POST | `/api/v1/preventive-maintenance/{id}/run-now` | Generate a work order immediately | bearer | — | 201 | RunNowResponseDto | 400,401,403,404,409,500 | — |

### Procurement

| Method | Path | Summary | Auth | Request Body Schema | Success Status | Response Schema | Error Codes | X-Site-Id |
|---|---|---|---|---|---|---|---|---|
| POST | `/api/v1/procurement/purchase-orders` | Create a new purchase order | bearer | CreatePurchaseOrderDto | 201 | PurchaseOrderResponseDto | 400,401,403,404,409,500 | — |
| GET | `/api/v1/procurement/purchase-orders` | List purchase orders with pagination | bearer | — | 200 | PaginatedPurchaseOrdersResponseDto | 400,401,403,500 | — |
| GET | `/api/v1/procurement/purchase-orders/{id}` | Get purchase order details | bearer | — | 200 | PurchaseOrderResponseDto | 400,401,403,404,500 | — |
| DELETE | `/api/v1/procurement/purchase-orders/{id}` | Delete draft or cancelled purchase order | bearer | — | 204 | — | 400,401,403,404,500 | — |
| POST | `/api/v1/procurement/purchase-orders/{id}/submit` | Submit purchase order for approval | bearer | — | 200 | PurchaseOrderResponseDto | 400,401,403,404,500 | — |
| POST | `/api/v1/procurement/purchase-orders/{id}/approve` | Approve purchase order | bearer | — | 200 | PurchaseOrderResponseDto | 400,401,403,404,500 | — |
| POST | `/api/v1/procurement/purchase-orders/{id}/cancel` | Cancel purchase order | bearer | — | 200 | PurchaseOrderResponseDto | 400,401,403,404,500 | — |
| POST | `/api/v1/procurement/purchase-orders/{id}/receive` | Receive purchase order shipment and increment stock ledger | bearer | ReceivePurchaseOrderDto | 200 | PurchaseOrderResponseDto | 400,401,403,404,500 | — |

### Public Work Requests

| Method | Path | Summary | Auth | Request Body Schema | Success Status | Response Schema | Error Codes | X-Site-Id |
|---|---|---|---|---|---|---|---|---|
| POST | `/api/v1/public/work-requests` | Submit a work request via public portal / kiosk | bearer | CreatePublicWorkRequestDto | 201 | PublicWorkRequestResponseDto | 400,404,429 | — |

### Reports

| Method | Path | Summary | Auth | Request Body Schema | Success Status | Response Schema | Error Codes | X-Site-Id |
|---|---|---|---|---|---|---|---|---|
| GET | `/api/v1/reports/kpis` | Executive maintenance KPIs report | bearer | — | 200 | KpiReportResponseDto | 400,401,403,500 | Yes |
| GET | `/api/v1/reports/pm-compliance` | Preventive maintenance compliance report | bearer | — | 200 | PmComplianceReportResponseDto | 400,401,403,500 | Yes |
| GET | `/api/v1/reports/technician-productivity` | Technician productivity and labor report | bearer | — | 200 | TechnicianProductivityResponseDto | 400,401,403,500 | Yes |
| GET | `/api/v1/reports/cost-summary` | Maintenance cost summary report | bearer | — | 200 | CostSummaryReportResponseDto | 400,401,403,500 | Yes |

### Roles

| Method | Path | Summary | Auth | Request Body Schema | Success Status | Response Schema | Error Codes | X-Site-Id |
|---|---|---|---|---|---|---|---|---|
| GET | `/api/v1/roles` | List all roles with their permission keys | bearer | — | 200 | inline | 401,403 | — |
| POST | `/api/v1/roles` | Create a custom role | bearer | CreateRoleDto | 201 | RoleResponseDto | 400,401,403 | — |
| PATCH | `/api/v1/roles/{id}` | Update a custom role | bearer | UpdateRoleDto | 200 | RoleResponseDto | 400,401,403,404 | — |
| DELETE | `/api/v1/roles/{id}` | Delete a custom role | bearer | — | 204 | — | 400,401,403,404 | — |

### Search

| Method | Path | Summary | Auth | Request Body Schema | Success Status | Response Schema | Error Codes | X-Site-Id |
|---|---|---|---|---|---|---|---|---|
| GET | `/api/v1/search` | Global full-text search | bearer | — | 200 | SearchResponseDto | 400,401,403,500 | Yes |

### Sites

| Method | Path | Summary | Auth | Request Body Schema | Success Status | Response Schema | Error Codes | X-Site-Id |
|---|---|---|---|---|---|---|---|---|
| POST | `/api/v1/sites` | Create a new site facility | bearer | CreateSiteDto | 201 | SiteResponseDto | 400,401,403 | — |
| GET | `/api/v1/sites` | List tenant sites | bearer | — | 200 | inline | 401,403 | — |
| GET | `/api/v1/sites/{id}` | Get site details by ID | bearer | — | 200 | SiteDetailResponseDto | 401,403,404 | — |
| PATCH | `/api/v1/sites/{id}` | Update site details | bearer | UpdateSiteDto | 200 | SiteResponseDto | 400,401,403,404 | — |
| POST | `/api/v1/sites/{id}/regenerate-public-key` | Regenerate site public portal key | bearer | — | 200 | SiteResponseDto | 401,403,404 | — |

### Sync

| Method | Path | Summary | Auth | Request Body Schema | Success Status | Response Schema | Error Codes | X-Site-Id |
|---|---|---|---|---|---|---|---|---|
| POST | `/api/v1/sync/pull` | Delta sync pull for mobile clients | bearer | SyncPullRequestDto | 200 | SyncPullResponseDto | 400,401,403,404,500 | Yes |

### Teams

| Method | Path | Summary | Auth | Request Body Schema | Success Status | Response Schema | Error Codes | X-Site-Id |
|---|---|---|---|---|---|---|---|---|
| GET | `/api/v1/teams` | List teams | bearer | — | 200 | inline | 401,403 | — |
| POST | `/api/v1/teams` | Create a team | bearer | CreateTeamDto | 201 | inline | 400,401,403 | — |
| PATCH | `/api/v1/teams/{id}` | Update a team | bearer | UpdateTeamDto | 200 | inline | 400,401,403,404 | — |
| DELETE | `/api/v1/teams/{id}` | Delete a team | bearer | — | 204 | — | 401,403,404 | — |

### Users

| Method | Path | Summary | Auth | Request Body Schema | Success Status | Response Schema | Error Codes | X-Site-Id |
|---|---|---|---|---|---|---|---|---|
| POST | `/api/v1/users/invite` | Invite a new user to the tenant | bearer | InviteUserDto | 201 | InviteUserResponseDto | 400,401,403,409 | — |
| POST | `/api/v1/users/accept-invite` | Accept an invitation and set password | public | AcceptInviteDto | 200 | UserResponseDto | 400 | — |
| GET | `/api/v1/users` | List tenant users | bearer | — | 200 | PaginatedUsersResponseDto | 401,403 | — |
| GET | `/api/v1/users/roles` **DEPRECATED** | List roles (deprecated — use GET /roles) | bearer | — | 200 | inline | 401,403 | — |
| GET | `/api/v1/users/{id}` | Get user details by ID | bearer | — | 200 | UserDetailResponseDto | 401,403,404 | — |
| PATCH | `/api/v1/users/{id}` | Update user profile | bearer | UpdateUserDto | 200 | UserResponseDto | 400,401,403,404 | — |
| DELETE | `/api/v1/users/{id}` | Soft-delete a user | bearer | — | 204 | — | 400,401,403,404 | — |
| POST | `/api/v1/users/{id}/suspend` | Suspend a user account | bearer | — | 200 | UserResponseDto | 400,401,403,404 | — |
| POST | `/api/v1/users/{id}/site-access` | Grant or update site access for a user | bearer | GrantSiteAccessDto | 200 | UserActionMessageResponseDto | 400,401,403,404 | — |
| DELETE | `/api/v1/users/{id}/site-access/{siteId}` | Revoke site access from a user | bearer | — | 204 | — | 401,403 | — |
| POST | `/api/v1/users/{id}/resend-invite` | Resend invite email with a fresh token | bearer | — | 200 | UserActionMessageResponseDto | 400,401,403,404 | — |
| DELETE | `/api/v1/users/{id}/invite` | Cancel a pending invite | bearer | — | 200 | UserActionMessageResponseDto | 400,401,403,404 | — |
| POST | `/api/v1/users/{id}/reactivate` | Reactivate a suspended user | bearer | — | 200 | UserResponseDto | 400,401,403,404 | — |
| POST | `/api/v1/users/{id}/skills` | Add a certification or skill to a user | bearer | AddSkillDto | 201 | UserSkillResponseDto | 400,401,403,404 | — |
| GET | `/api/v1/users/{id}/skills` | List user skills and certifications | bearer | — | 200 | inline | 401,403,404 | — |

### Vendors

| Method | Path | Summary | Auth | Request Body Schema | Success Status | Response Schema | Error Codes | X-Site-Id |
|---|---|---|---|---|---|---|---|---|
| POST | `/api/v1/vendors` | Create a vendor | bearer | CreateVendorDto | 201 | inline | 400,401,403,500 | — |
| GET | `/api/v1/vendors` | List vendors | bearer | — | 200 | inline | 400,401,403,500 | — |
| GET | `/api/v1/vendors/{id}` | Get vendor by ID | bearer | — | 200 | inline | 400,401,403,404,500 | — |
| PATCH | `/api/v1/vendors/{id}` | Update vendor | bearer | UpdateVendorDto | 200 | inline | 400,401,403,404,500 | — |
| DELETE | `/api/v1/vendors/{id}` | Delete vendor | bearer | — | 204 | — | 400,401,403,404,500 | — |
| POST | `/api/v1/vendors/{id}/contacts` | Add vendor contact | bearer | CreateVendorContactDto | 201 | VendorContactResponseDto | 400,401,403,404,500 | — |
| GET | `/api/v1/vendors/{id}/contacts` | List vendor contacts | bearer | — | 200 | inline | 400,401,403,404,500 | — |
| DELETE | `/api/v1/vendors/{id}/contacts/{contactId}` | Delete vendor contact | bearer | — | 204 | — | 400,401,403,404,500 | — |

### Webhooks

| Method | Path | Summary | Auth | Request Body Schema | Success Status | Response Schema | Error Codes | X-Site-Id |
|---|---|---|---|---|---|---|---|---|
| POST | `/api/v1/webhooks` | Register webhook callback endpoint | bearer | CreateWebhookDto | 201 | WebhookResponseDto | 400,401,403,500 | — |
| GET | `/api/v1/webhooks` | List registered webhooks | bearer | — | 200 | inline | 400,401,403,500 | — |
| DELETE | `/api/v1/webhooks/{id}` | Delete webhook subscription | bearer | — | 204 | — | 400,401,403,500 | — |
| GET | `/api/v1/webhooks/{id}/deliveries` | Get webhook delivery history | bearer | — | 200 | inline | 400,401,403,500 | — |

### Work Orders

| Method | Path | Summary | Auth | Request Body Schema | Success Status | Response Schema | Error Codes | X-Site-Id |
|---|---|---|---|---|---|---|---|---|
| GET | `/api/v1/work-orders/templates` | List work order templates | bearer | — | 200 | inline | 400,401,403,500 | — |
| POST | `/api/v1/work-orders/templates` | Create a work order template | bearer | CreateWoTemplateDto | 201 | inline | 400,401,403,500 | — |
| PATCH | `/api/v1/work-orders/templates/{id}` | Update a work order template | bearer | UpdateWoTemplateDto | 200 | inline | 400,401,403,404,500 | — |
| DELETE | `/api/v1/work-orders/templates/{id}` | Delete a work order template | bearer | — | 204 | — | 400,401,403,404,500 | — |
| POST | `/api/v1/work-orders` | Create a work order | bearer | CreateWorkOrderDto | 201 | inline | 400,401,403,500 | Yes |
| GET | `/api/v1/work-orders` | List work orders | bearer | — | 200 | inline | 400,401,403,500 | Yes |
| POST | `/api/v1/work-orders/bulk-status` | Bulk update work order status | bearer | BulkStatusDto | 200 | BulkStatusResponseDto | 400,401,403,500 | — |
| GET | `/api/v1/work-orders/{id}` | Get a work order by ID | bearer | — | 200 | inline | 400,401,403,404,500 | — |
| PATCH | `/api/v1/work-orders/{id}` | Update a work order | bearer | UpdateWorkOrderDto | 200 | inline | 400,401,403,404,500 | — |
| DELETE | `/api/v1/work-orders/{id}` | Soft-delete a work order | bearer | — | 204 | — | 400,401,403,404,500 | — |
| GET | `/api/v1/work-orders/{id}/print` | Get print-ready work order HTML | bearer | — | 200 | — | 400,401,403,404,500 | — |
| POST | `/api/v1/work-orders/{id}/start` | Start a work order | bearer | — | 200 | inline | 400,401,403,404,409,500 | — |
| POST | `/api/v1/work-orders/{id}/complete` | Complete a work order | bearer | CompleteWorkOrderDto | 200 | inline | 400,401,403,404,409,500 | — |
| POST | `/api/v1/work-orders/{id}/cancel` | Cancel a work order | bearer | CancelWorkOrderDto | 200 | inline | 400,401,403,404,409,500 | — |
| POST | `/api/v1/work-orders/{id}/hold` | Place a work order on hold | bearer | HoldWorkOrderDto | 200 | inline | 400,401,403,404,409,500 | — |
| POST | `/api/v1/work-orders/{id}/reopen` | Reopen a work order | bearer | ReopenWorkOrderDto | 200 | inline | 400,401,403,404,409,500 | — |
| POST | `/api/v1/work-orders/{id}/duplicate` | Duplicate a work order | bearer | DuplicateWorkOrderDto | 201 | inline | 400,401,403,404,500 | — |
| POST | `/api/v1/work-orders/{id}/assign` | Assign users or teams to a work order | bearer | AssignWorkOrderDto | 200 | inline | 400,401,403,404,500 | — |
| POST | `/api/v1/work-orders/{id}/timer/start` | Start a labour timer | bearer | — | 201 | inline | 400,401,403,404,409,500 | — |
| POST | `/api/v1/work-orders/{id}/timer/stop` | Stop the running labour timer | bearer | StopTimerDto | 200 | inline | 400,401,403,404,500 | — |
| POST | `/api/v1/work-orders/{id}/timer/manual` | Add a manual time log | bearer | AddManualTimeLogDto | 201 | inline | 400,401,403,404,500 | — |
| POST | `/api/v1/work-orders/{id}/assets` | Link an asset to a work order | bearer | LinkAssetDto | 200 | inline | 400,401,403,404,500 | — |
| DELETE | `/api/v1/work-orders/{id}/assets/{assetId}` | Unlink an asset from a work order | bearer | — | 204 | — | 400,401,403,404,500 | — |
| GET | `/api/v1/work-orders/{id}/history` | Get work order audit history | bearer | — | 200 | inline | 400,401,403,404,500 | — |
| POST | `/api/v1/work-orders/{id}/costs` | Add a cost to a work order | bearer | AddCostDto | 201 | inline | 400,401,403,404,500 | — |
| GET | `/api/v1/work-orders/{id}/costs` | Get all costs for a work order | bearer | — | 200 | inline | 400,401,403,404,500 | — |
| POST | `/api/v1/work-orders/{id}/costs/{costId}/reverse` | Reverse a cost entry | bearer | ReverseCostDto | 200 | inline | 400,401,403,404,409,500 | — |
| POST | `/api/v1/work-orders/{id}/comments` | Add a comment to a work order | bearer | AddCommentDto | 201 | inline | 400,401,403,404,500 | — |
| POST | `/api/v1/work-orders/{id}/approve` | Approve a work order | bearer | — | 200 | inline | 400,401,403,404,409,500 | — |
| POST | `/api/v1/work-orders/{id}/reject` | Reject a work order | bearer | RejectWorkOrderDto | 200 | inline | 400,401,403,404,409,500 | — |
| POST | `/api/v1/work-orders/{id}/sub-work-orders` | Create a sub-work order | bearer | CreateWorkOrderDto | 201 | inline | 400,401,403,404,500 | Yes |
| GET | `/api/v1/work-orders/{id}/sub-work-orders` | List sub-work orders | bearer | — | 200 | inline | 400,401,403,404,500 | — |
| POST | `/api/v1/work-orders/{id}/vendors` | Link a vendor to a work order | bearer | LinkVendorDto | 200 | inline | 400,401,403,404,500 | — |
| DELETE | `/api/v1/work-orders/{id}/vendors/{vendorId}` | Unlink a vendor from a work order | bearer | — | 204 | — | 400,401,403,404,500 | — |
| POST | `/api/v1/work-orders/{id}/parts` | Reference a part on a work order | bearer | LinkPartDto | 200 | inline | 400,401,403,404,500 | — |
| DELETE | `/api/v1/work-orders/{id}/parts/{partId}` | Remove a part reference from a work order | bearer | — | 204 | — | 400,401,403,404,500 | — |
| POST | `/api/v1/work-orders/{id}/parts/consume` | Consume a part from stock | bearer | ConsumePartDto | 201 | inline | 400,401,403,404,409,500 | Yes |
| GET | `/api/v1/work-orders/{id}/procedures` | Get procedures for a work order | bearer | — | 200 | inline | 400,401,403,404,500 | — |
| POST | `/api/v1/work-orders/{id}/procedures` | Add a procedure to a work order | bearer | CreateProcedureDto | 201 | inline | 400,401,403,404,500 | — |
| PATCH | `/api/v1/work-orders/{id}/procedures/items/{itemId}` | Update a procedure item | bearer | PatchProcedureItemDto | 200 | inline | 400,401,403,404,500 | — |
| POST | `/api/v1/work-orders/{id}/sign` | Sign a work order | bearer | SignWorkOrderDto | 201 | inline | 400,401,403,404,500 | — |

### Work Requests

| Method | Path | Summary | Auth | Request Body Schema | Success Status | Response Schema | Error Codes | X-Site-Id |
|---|---|---|---|---|---|---|---|---|
| POST | `/api/v1/work-requests` | Create a new work request | bearer | CreateWorkRequestDto | 201 | WorkRequestResponseDto | 400,401,403 | Yes |
| GET | `/api/v1/work-requests` | Retrieve all work requests for tenant/site | bearer | — | 200 | inline | 401,403 | Yes |
| GET | `/api/v1/work-requests/{id}` | Get details of a specific work request | bearer | — | 200 | WorkRequestResponseDto | 401,403,404 | — |
| PATCH | `/api/v1/work-requests/{id}` | Update a pending work request | bearer | UpdateWorkRequestDto | 200 | WorkRequestResponseDto | 400,401,403,404 | — |
| POST | `/api/v1/work-requests/{id}/comments` | Add a comment to a work request | bearer | CreateWorkRequestCommentDto | 201 | WorkRequestCommentResponseDto | 400,401,403,404 | — |
| POST | `/api/v1/work-requests/{id}/approve` | Approve a work request and convert it into a Work Order | bearer | ReviewWorkRequestDto | 201 | WorkRequestResponseDto | 400,401,403 | — |
| POST | `/api/v1/work-requests/{id}/decline` | Decline a work request | bearer | ReviewWorkRequestDto | 201 | WorkRequestResponseDto | 400,401,403 | — |

---

## Schema Table

| Schema Name | Property | Type | Required | Enum Values | Format |
|---|---|---|---|---|---|
| AcceptInviteDto | inviteToken | string | Yes | — | — |
| AcceptInviteDto | password | string | Yes | — | — |
| AddCollectionItemDto | assetId | string | Yes | — | uuid |
| AddCommentDto | body | string | Yes | — | — |
| AddCostDto | costType | CostType | Yes | — | — |
| AddCostDto | description | string | Yes | — | — |
| AddCostDto | quantity | number | Yes | — | — |
| AddCostDto | unitCost | number | Yes | — | — |
| AddCostDto | partId | string | — | — | — |
| AddCostDto | locationId | string | — | — | — |
| AddManualTimeLogDto | durationMinutes | number | Yes | — | — |
| AddManualTimeLogDto | notes | string | — | — | — |
| AddSkillDto | skillName | string | Yes | — | — |
| AddSkillDto | certifiedAt | string | Yes | — | date |
| AddSkillDto | expiresAt | string | — | — | date |
| AddSkillDto | documentUrl | string | — | — | — |
| AdjustInventoryDto | locationId | string | Yes | — | uuid |
| AdjustInventoryDto | quantity | number | Yes | — | — |
| AdjustInventoryDto | notes | string | — | — | — |
| AssetCostRollupItemDto | assetId | string | Yes | — | uuid |
| AssetCostRollupItemDto | assetName | string | Yes | — | — |
| AssetCostRollupItemDto | assetTag | string | — | — | — |
| AssetCostRollupItemDto | partsCost | number | Yes | — | — |
| AssetCostRollupItemDto | laborCost | number | Yes | — | — |
| AssetCostRollupItemDto | otherCost | number | Yes | — | — |
| AssetCostRollupItemDto | maintenanceCost | number | Yes | — | — |
| AssetCostRollupItemDto | downtimeCost | number | Yes | — | — |
| AssetCostRollupItemDto | totalCost | number | Yes | — | — |
| AssetCostRollupResponseDto | totalMaintenanceCost | number | Yes | — | — |
| AssetCostRollupResponseDto | totalDowntimeCost | number | Yes | — | — |
| AssetCostRollupResponseDto | grandTotalCost | number | Yes | — | — |
| AssetCostRollupResponseDto | assets | array\<AssetCostRollupItemDto\> | Yes | — | — |
| AssetCriticality | (enum) | string | — | low, medium, high | — |
| AssetMttrMtbfItemDto | assetId | string | Yes | — | uuid |
| AssetMttrMtbfItemDto | assetName | string | Yes | — | — |
| AssetMttrMtbfItemDto | assetTag | string | — | — | — |
| AssetMttrMtbfItemDto | failureCount | number | Yes | — | — |
| AssetMttrMtbfItemDto | totalDowntimeMinutes | number | Yes | — | — |
| AssetMttrMtbfItemDto | totalDowntimeHours | number | Yes | — | — |
| AssetMttrMtbfItemDto | mttrHours | number | Yes | — | — |
| AssetMttrMtbfItemDto | mttrMinutes | number | Yes | — | — |
| AssetMttrMtbfItemDto | mtbfHours | number | Yes | — | — |
| AssetMttrMtbfItemDto | totalDowntimeCost | number | Yes | — | — |
| AssetStatus | (enum) | string | — | online, offline_planned, offline_unplanned, decommissioned | — |
| AssignWorkOrderDto | userIds | array\<string\> | — | — | — |
| AssignWorkOrderDto | teamIds | array\<string\> | — | — | — |
| AttachmentResponseDto | id | string | Yes | — | uuid |
| AttachmentResponseDto | ownerType | string | Yes | — | — |
| AttachmentResponseDto | ownerId | string | Yes | — | uuid |
| AttachmentResponseDto | fileUrl | string | Yes | — | — |
| AttachmentResponseDto | fileName | string | Yes | — | — |
| AttachmentResponseDto | fileType | string | Yes | — | — |
| AttachmentResponseDto | fileSizeBytes | number | Yes | — | — |
| AttachmentResponseDto | uploadedBy | string | Yes | — | uuid |
| AttachmentResponseDto | createdAt | object | Yes | — | date-time |
| AttachmentResponseDto | tenantId | string | — | — | uuid |
| AttachmentResponseDto | downloadUrl | string | — | — | — |
| AttachmentResponseDto | uploader | AttachmentUploaderDto | — | — | — |
| AttachmentUploaderDto | id | string | Yes | — | uuid |
| AttachmentUploaderDto | firstName | string | Yes | — | — |
| AttachmentUploaderDto | lastName | string | Yes | — | — |
| BulkStatusDto | workOrderIds | array\<string\> | Yes | — | — |
| BulkStatusDto | toStatus | WorkOrderStatus | Yes | — | — |
| BulkStatusDto | reason | string | — | — | — |
| BulkStatusDto | notes | string | — | — | — |
| BulkStatusItemResultDto | id | string | Yes | — | uuid |
| BulkStatusItemResultDto | success | boolean | Yes | — | — |
| BulkStatusItemResultDto | status | string | — | — | — |
| BulkStatusItemResultDto | error | string | — | — | — |
| BulkStatusResponseDto | updatedCount | number | Yes | — | — |
| BulkStatusResponseDto | failedCount | number | Yes | — | — |
| BulkStatusResponseDto | results | array\<BulkStatusItemResultDto\> | Yes | — | — |
| CancelWorkOrderDto | reason | string | Yes | — | — |
| ChangePasswordDto | currentPassword | string | Yes | — | — |
| ChangePasswordDto | newPassword | string | Yes | — | — |
| CompanySummaryDto | id | string | Yes | — | uuid |
| CompanySummaryDto | name | string | Yes | — | — |
| CompanySummaryDto | slug | string | Yes | — | — |
| CompleteWorkOrderDto | notes | string | — | — | — |
| ConfirmAttachmentDto | key | string | Yes | — | — |
| ConfirmAttachmentDto | ownerType | string | Yes | asset, work_order, part | — |
| ConfirmAttachmentDto | ownerId | string | Yes | — | uuid |
| ConfirmAttachmentDto | fileName | string | Yes | — | — |
| ConfirmAttachmentDto | fileType | string | Yes | image/jpeg, image/png, image/webp, image/gif, video/mp4, video/quicktime, application/pdf, application/msword, application/vnd.openxmlformats-officedocument.wordprocessingml.document | — |
| ConfirmAttachmentDto | fileSizeBytes | number | Yes | — | — |
| ConsumePartDto | partId | string | Yes | — | — |
| ConsumePartDto | locationId | string | Yes | — | — |
| ConsumePartDto | quantity | number | Yes | — | — |
| ConsumePartDto | notes | string | — | — | — |
| CostSummaryItemDto | groupKey | string | Yes | — | — |
| CostSummaryItemDto | label | string | Yes | — | — |
| CostSummaryItemDto | laborCost | number | Yes | — | — |
| CostSummaryItemDto | partsCost | number | Yes | — | — |
| CostSummaryItemDto | otherCost | number | Yes | — | — |
| CostSummaryItemDto | downtimeCost | number | Yes | — | — |
| CostSummaryItemDto | totalCost | number | Yes | — | — |
| CostSummaryReportResponseDto | summary | CostSummarySummaryDto | Yes | — | — |
| CostSummaryReportResponseDto | items | array\<CostSummaryItemDto\> | Yes | — | — |
| CostSummarySummaryDto | totalLaborCost | number | Yes | — | — |
| CostSummarySummaryDto | totalPartsCost | number | Yes | — | — |
| CostSummarySummaryDto | totalOtherCost | number | Yes | — | — |
| CostSummarySummaryDto | totalDowntimeCost | number | Yes | — | — |
| CostSummarySummaryDto | grandTotalCost | number | Yes | — | — |
| CostType | (enum) | string | — | labor, parts, other | — |
| CreateAssetCollectionDto | name | string | Yes | — | — |
| CreateAssetDowntimeDto | startedAt | string | — | — | — |
| CreateAssetDowntimeDto | reason | string | — | — | — |
| CreateAssetDowntimeDto | notes | string | — | — | — |
| CreateAssetDowntimeDto | linkedWorkOrderId | string | — | — | uuid |
| CreateAssetDowntimeDto | statusTo | AssetStatus | — | — | — |
| CreateAssetDto | name | string | Yes | — | — |
| CreateAssetDto | assetTag | string | Yes | — | — |
| CreateAssetDto | category | string | — | — | — |
| CreateAssetDto | locationId | string | — | — | uuid |
| CreateAssetDto | model | string | — | — | — |
| CreateAssetDto | serialNumber | string | — | — | — |
| CreateAssetDto | manufacturer | string | — | — | — |
| CreateAssetDto | purchaseDate | string | — | — | date |
| CreateAssetDto | purchaseCost | number | — | — | — |
| CreateAssetDto | criticality | AssetCriticality | — | — | — |
| CreateAssetDto | parentAssetId | string | — | — | uuid |
| CreateCategoryDto | name | string | Yes | — | — |
| CreateCategoryDto | iconUrl | string | — | — | — |
| CreateCategoryDto | description | string | — | — | — |
| CreateCategoryDto | color | string | — | — | — |
| CreateEscalationRuleDto | appliesTo | EscalationTargetEnum | Yes | — | — |
| CreateEscalationRuleDto | condition | array\<EscalationConditionDto\> | Yes | — | — |
| CreateEscalationRuleDto | escalateToUserId | string | — | — | uuid |
| CreateEscalationRuleDto | escalateToRoleId | string | — | — | uuid |
| CreateEscalationRuleDto | isActive | boolean | — | — | — |
| CreateLocationDto | siteId | string | Yes | — | uuid |
| CreateLocationDto | name | string | Yes | — | — |
| CreateLocationDto | parentLocationId | string | — | — | uuid |
| CreateLocationDto | description | string | — | — | — |
| CreateLocationDto | address | string | — | — | — |
| CreateLocationDto | barcode | string | — | — | — |
| CreateLocationDto | qrCodeUrl | string | — | — | — |
| CreateLocationDto | imageUrl | string | — | — | — |
| CreateLocationDto | vendorIds | array\<string\> | — | — | — |
| CreateLocationDto | teamIds | array\<string\> | — | — | — |
| CreateMeterDto | name | string | Yes | — | — |
| CreateMeterDto | unitOfMeasure | string | Yes | — | — |
| CreateMeterDto | type | MeterType | Yes | — | — |
| CreateMeterDto | siteId | string | Yes | — | uuid |
| CreateMeterDto | assetId | string | — | — | uuid |
| CreateMeterDto | locationId | string | — | — | uuid |
| CreateMeterDto | frequency | string | — | — | — |
| CreateMeterDto | isCumulative | boolean | — | — | — |
| CreatePartDto | name | string | Yes | — | — |
| CreatePartDto | description | string | — | — | — |
| CreatePartDto | sku | string | — | — | — |
| CreatePartDto | barcode | string | — | — | — |
| CreatePartDto | categoryId | string | — | — | uuid |
| CreatePartDto | imageUrl | string | — | — | — |
| CreatePartDto | qrCodeUrl | string | — | — | — |
| CreatePartDto | unitOfMeasure | string | Yes | — | — |
| CreatePartDto | costPerUnit | number | Yes | — | — |
| CreatePartDto | quantityOnHand | number | Yes | — | — |
| CreatePartDto | minimumQuantity | number | Yes | — | — |
| CreatePartDto | maximumQuantity | number | — | — | — |
| CreatePartDto | locationIds | array\<string\> | — | — | — |
| CreatePartDto | assetIds | array\<string\> | — | — | — |
| CreatePartDto | teamIds | array\<string\> | — | — | — |
| CreatePartDto | vendorIds | array\<string\> | — | — | — |
| CreatePmDto | title | string | Yes | — | — |
| CreatePmDto | description | string | — | — | — |
| CreatePmDto | assetId | string | — | — | — |
| CreatePmDto | frequency | string | — | daily, weekly, monthly, custom | — |
| CreatePmDto | intervalDays | number | — | — | — |
| CreatePmDto | schedule | — | — | — | — |
| CreatePmDto | dueInHours | number | — | — | — |
| CreatePmDto | skipIfOpen | boolean | — | — | — |
| CreatePmDto | assignedToUserId | string | — | — | — |
| CreatePmDto | priority | string | — | none, low, medium, high | — |
| CreateProcedureDto | title | string | Yes | — | — |
| CreateProcedureDto | items | array\<CreateProcedureItemDto\> | — | — | — |
| CreateProcedureItemDto | name | string | Yes | — | — |
| CreateProcedureItemDto | isRequired | boolean | — | — | — |
| CreatePublicWorkRequestDto | publicKey | string | Yes | — | — |
| CreatePublicWorkRequestDto | title | string | Yes | — | — |
| CreatePublicWorkRequestDto | description | string | — | — | — |
| CreatePublicWorkRequestDto | assetId | string | — | — | uuid |
| CreatePublicWorkRequestDto | locationId | string | — | — | uuid |
| CreatePublicWorkRequestDto | priority | WorkOrderPriority | — | — | — |
| CreatePublicWorkRequestDto | requesterName | string | — | — | — |
| CreatePublicWorkRequestDto | requesterEmail | string | — | — | — |
| CreatePublicWorkRequestDto | requesterPhone | string | — | — | — |
| CreatePublicWorkRequestDto | captchaToken | string | — | — | — |
| CreatePurchaseOrderDto | vendorId | string | Yes | — | uuid |
| CreatePurchaseOrderDto | poNumber | string | — | — | — |
| CreatePurchaseOrderDto | notes | string | — | — | — |
| CreatePurchaseOrderDto | expectedDate | string | — | — | — |
| CreatePurchaseOrderDto | items | array\<CreatePurchaseOrderItemDto\> | Yes | — | — |
| CreatePurchaseOrderItemDto | partId | string | Yes | — | uuid |
| CreatePurchaseOrderItemDto | quantityOrdered | number | Yes | — | — |
| CreatePurchaseOrderItemDto | unitCost | number | Yes | — | — |
| CreatePurchaseOrderItemDto | notes | string | — | — | — |
| CreateRoleDto | name | string | Yes | — | — |
| CreateRoleDto | description | string | — | — | — |
| CreateRoleDto | permissionKeys | array\<string\> | — | — | — |
| CreateRoleDto | permissionIds | array\<string\> | — | — | — |
| CreateSiteDto | name | string | Yes | — | — |
| CreateSiteDto | address | string | — | — | — |
| CreateSiteDto | timezone | string | — | — | — |
| CreateTeamDto | name | string | Yes | — | — |
| CreateTeamDto | siteId | string | — | — | uuid |
| CreateTeamDto | memberUserIds | array\<string\> | — | — | — |
| CreateTemplateProcedureDto | name | string | Yes | — | — |
| CreateTemplateProcedureDto | items | array\<CreateTemplateProcedureItemDto\> | — | — | — |
| CreateTemplateProcedureItemDto | name | string | Yes | — | — |
| CreateTemplateProcedureItemDto | isRequired | boolean | — | — | — |
| CreateVendorContactDto | name | string | Yes | — | — |
| CreateVendorContactDto | email | string | — | — | — |
| CreateVendorContactDto | phone | string | — | — | — |
| CreateVendorContactDto | title | string | — | — | — |
| CreateVendorDto | name | string | Yes | — | — |
| CreateVendorDto | contact | string | — | — | — |
| CreateVendorDto | email | string | — | — | — |
| CreateVendorDto | phone | string | — | — | — |
| CreateWebhookDto | url | string | Yes | — | — |
| CreateWebhookDto | events | array\<array\> | Yes | — | — |
| CreateWebhookDto | description | string | — | — | — |
| CreateWorkOrderDto | title | string | Yes | — | — |
| CreateWorkOrderDto | description | string | — | — | — |
| CreateWorkOrderDto | categoryId | string | — | — | uuid |
| CreateWorkOrderDto | locationId | string | — | — | uuid |
| CreateWorkOrderDto | priority | WorkOrderPriority | — | — | — |
| CreateWorkOrderDto | workType | WorkOrderType | — | — | — |
| CreateWorkOrderDto | dueDate | string | — | — | date |
| CreateWorkOrderDto | startDate | string | — | — | date |
| CreateWorkOrderDto | estimatedHours | number | — | — | — |
| CreateWorkOrderDto | estimatedMinutes | number | — | — | — |
| CreateWorkOrderDto | recurrence | string | — | — | — |
| CreateWorkOrderDto | requiresApproval | boolean | — | — | — |
| CreateWorkOrderDto | assetIds | array\<string\> | — | — | — |
| CreateWorkOrderDto | assigneeUserIds | array\<string\> | — | — | — |
| CreateWorkOrderDto | assigneeTeamIds | array\<string\> | — | — | — |
| CreateWorkOrderDto | templateId | string | — | — | uuid |
| CreateWorkOrderDto | vendorIds | array\<string\> | — | — | — |
| CreateWorkOrderDto | partIds | array\<string\> | — | — | — |
| CreateWorkOrderDto | parentWoId | string | — | — | uuid |
| CreateWorkRequestCommentDto | body | string | Yes | — | — |
| CreateWorkRequestDto | title | string | Yes | — | — |
| CreateWorkRequestDto | description | string | — | — | — |
| CreateWorkRequestDto | locationId | string | — | — | uuid |
| CreateWorkRequestDto | assetId | string | — | — | uuid |
| CreateWorkRequestDto | priority | WorkOrderPriority | — | — | — |
| CreateWoTemplateDto | name | string | Yes | — | — |
| CreateWoTemplateDto | defaultTitle | string | — | — | — |
| CreateWoTemplateDto | defaultDescription | string | — | — | — |
| CreateWoTemplateDto | defaultCategoryId | string | — | — | uuid |
| CreateWoTemplateDto | defaultPriority | WorkOrderPriority | — | — | — |
| CreateWoTemplateDto | procedures | array\<CreateTemplateProcedureDto\> | — | — | — |
| CycleCountDto | locationId | string | Yes | — | uuid |
| CycleCountDto | items | array\<CycleCountItemDto\> | Yes | — | — |
| CycleCountDto | notes | string | — | — | — |
| CycleCountItemDto | partId | string | Yes | — | uuid |
| CycleCountItemDto | countedQuantity | number | Yes | — | — |
| CycleCountItemDto | notes | string | — | — | — |
| CycleCountItemResultDto | partId | string | Yes | — | uuid |
| CycleCountItemResultDto | partName | string | Yes | — | — |
| CycleCountItemResultDto | sku | string | — | — | — |
| CycleCountItemResultDto | systemQuantity | number | Yes | — | — |
| CycleCountItemResultDto | countedQuantity | number | Yes | — | — |
| CycleCountItemResultDto | variance | number | Yes | — | — |
| CycleCountItemResultDto | costPerUnit | number | Yes | — | — |
| CycleCountItemResultDto | varianceCost | number | Yes | — | — |
| CycleCountItemResultDto | adjustmentCreated | boolean | Yes | — | — |
| CycleCountResponseDto | locationId | string | Yes | — | uuid |
| CycleCountResponseDto | locationName | string | Yes | — | — |
| CycleCountResponseDto | cycleCountReference | string | Yes | — | — |
| CycleCountResponseDto | totalItemsCounted | number | Yes | — | — |
| CycleCountResponseDto | discrepancyCount | number | Yes | — | — |
| CycleCountResponseDto | netDiscrepancyValue | number | Yes | — | — |
| CycleCountResponseDto | adjustmentsApplied | boolean | Yes | — | — |
| CycleCountResponseDto | items | array\<CycleCountItemResultDto\> | Yes | — | — |
| DownloadUrlResponseDto | downloadUrl | string | Yes | — | — |
| DownloadUrlResponseDto | expiresInSeconds | number | Yes | — | — |
| DownloadUrlResponseDto | fileName | string | Yes | — | — |
| DownloadUrlResponseDto | fileType | string | Yes | — | — |
| DuplicateWorkOrderDto | title | string | — | — | — |
| DuplicateWorkOrderDto | includeAssignees | boolean | — | — | — |
| DuplicateWorkOrderDto | includeParts | boolean | — | — | — |
| EntityDeltaDto | created | array\<string\> | Yes | — | — |
| EntityDeltaDto | updated | array\<string\> | Yes | — | — |
| EntityDeltaDto | deleted | array\<string\> | Yes | — | — |
| ErrorBodyDto | code | ErrorCode | Yes | — | — |
| ErrorBodyDto | message | string | Yes | — | — |
| ErrorBodyDto | details | array\<string\> | — | — | — |
| ErrorCode | (enum) | string | — | INTERNAL_ERROR, VALIDATION_ERROR, BAD_REQUEST, UNAUTHORIZED, FORBIDDEN, NOT_FOUND, CONFLICT, UNPROCESSABLE, TOO_MANY_REQUESTS, SERVICE_UNAVAILABLE, TENANT_REQUIRED, INVITE_INVALID, INVALID_STATE_TRANSITION, PART_OUT_OF_STOCK, TIMER_ALREADY_RUNNING, PM_PLAN_PAUSED, PM_NO_NEXT_RUN, PM_RUN_NOW_OPEN_WORK_ORDER, PM_RUN_NOW_TOO_SOON, PROCEDURE_INCOMPLETE | — |
| ErrorDetailDto | field | string | Yes | — | — |
| ErrorDetailDto | message | string | Yes | — | — |
| ErrorEnvelopeDto | error | ErrorResponseBodyDto | Yes | — | — |
| ErrorEnvelopeDto | request_id | string | Yes | — | uuid |
| ErrorResponseBodyDto | code | string | Yes | — | — |
| ErrorResponseBodyDto | message | string | Yes | — | — |
| ErrorResponseBodyDto | details | array\<ErrorDetailDto\> | — | — | — |
| ErrorResponseDto | error | ErrorBodyDto | Yes | — | — |
| ErrorResponseDto | request_id | string | Yes | — | — |
| EscalationConditionDto | field | string | Yes | priority, status, age_hours, overdue, unassigned | — |
| EscalationConditionDto | op | string | Yes | eq, in, gte | — |
| EscalationConditionDto | value | object | Yes | — | — |
| EscalationTargetEnum | (enum) | string | — | work_order, purchase_order | — |
| ForgotPasswordDto | email | string | Yes | — | — |
| GetPresignedUrlDto | fileName | string | Yes | — | — |
| GetPresignedUrlDto | fileType | string | Yes | image/jpeg, image/png, image/webp, image/gif, video/mp4, video/quicktime, application/pdf, application/msword, application/vnd.openxmlformats-officedocument.wordprocessingml.document | — |
| GetPresignedUrlDto | size | number | Yes | — | — |
| GetPresignedUrlDto | ownerType | string | Yes | asset, work_order, part | — |
| GetPresignedUrlDto | ownerId | string | Yes | — | uuid |
| GrantSiteAccessDto | siteId | string | Yes | — | uuid |
| GrantSiteAccessDto | roleId | string | Yes | — | uuid |
| HoldWorkOrderDto | reason | string | Yes | — | — |
| ImportAssetRowDto | name | string | Yes | — | — |
| ImportAssetRowDto | assetTag | string | — | — | — |
| ImportAssetRowDto | siteId | string | Yes | — | uuid |
| ImportAssetRowDto | categoryId | string | — | — | uuid |
| ImportAssetRowDto | category | string | — | — | — |
| ImportAssetRowDto | locationId | string | — | — | uuid |
| ImportAssetRowDto | parentAssetId | string | — | — | uuid |
| ImportAssetRowDto | barcode | string | — | — | — |
| ImportAssetRowDto | model | string | — | — | — |
| ImportAssetRowDto | serialNumber | string | — | — | — |
| ImportAssetRowDto | manufacturer | string | — | — | — |
| ImportAssetRowDto | purchaseDate | string | — | — | — |
| ImportAssetRowDto | purchaseCost | number | — | — | — |
| ImportAssetRowDto | status | string | — | online, offline_planned, offline_unplanned, decommissioned | — |
| ImportAssetRowDto | criticality | string | — | low, medium, high | — |
| ImportAssetsDto | dryRun | boolean | — | — | — |
| ImportAssetsDto | csvData | string | — | — | — |
| ImportAssetsDto | rows | array\<ImportAssetRowDto\> | — | — | — |
| ImportAssetsDto | file | string | — | — | binary |
| ImportAssetsResponseDto | totalRows | number | Yes | — | — |
| ImportAssetsResponseDto | importedCount | number | Yes | — | — |
| ImportAssetsResponseDto | validCount | number | Yes | — | — |
| ImportAssetsResponseDto | errorCount | number | Yes | — | — |
| ImportAssetsResponseDto | dryRun | boolean | Yes | — | — |
| ImportAssetsResponseDto | errors | array\<ImportRowErrorDto\> | Yes | — | — |
| ImportRowErrorDto | row | number | Yes | — | — |
| ImportRowErrorDto | assetTag | string | — | — | — |
| ImportRowErrorDto | name | string | — | — | — |
| ImportRowErrorDto | message | string | Yes | — | — |
| InspectionResult | (enum) | string | — | pass, flag, fail | — |
| InventoryTransactionType | (enum) | string | — | receipt, consumption, adjustment, return, transfer, purchase | — |
| InviteUserDto | email | string | Yes | — | — |
| InviteUserDto | firstName | string | Yes | — | — |
| InviteUserDto | lastName | string | Yes | — | — |
| InviteUserDto | phone | string | — | — | — |
| InviteUserDto | siteId | string | Yes | — | uuid |
| InviteUserDto | roleId | string | Yes | — | — |
| InviteUserResponseDto | user | UserResponseDto | Yes | — | — |
| KpiReportIntervalDto | period | string | Yes | — | — |
| KpiReportIntervalDto | mttrHours | number | Yes | — | — |
| KpiReportIntervalDto | mtbfHours | number | Yes | — | — |
| KpiReportIntervalDto | pmCompliancePercent | number | Yes | — | — |
| KpiReportIntervalDto | downtimeHours | number | Yes | — | — |
| KpiReportIntervalDto | maintenanceCost | number | Yes | — | — |
| KpiReportIntervalDto | completedWorkOrders | number | Yes | — | — |
| KpiReportResponseDto | summary | KpiReportSummaryDto | Yes | — | — |
| KpiReportResponseDto | intervals | array\<KpiReportIntervalDto\> | Yes | — | — |
| KpiReportSummaryDto | mttrHours | number | Yes | — | — |
| KpiReportSummaryDto | mtbfHours | number | Yes | — | — |
| KpiReportSummaryDto | availabilityPercent | number | Yes | — | — |
| KpiReportSummaryDto | pmCompliancePercent | number | Yes | — | — |
| KpiReportSummaryDto | totalDowntimeHours | number | Yes | — | — |
| KpiReportSummaryDto | downtimeIncidentsCount | number | Yes | — | — |
| KpiReportSummaryDto | totalMaintenanceCost | number | Yes | — | — |
| KpiReportSummaryDto | totalWorkOrders | number | Yes | — | — |
| KpiReportSummaryDto | completedWorkOrders | number | Yes | — | — |
| KpiSummaryResponseDto | mttrHours | number | Yes | — | — |
| KpiSummaryResponseDto | mtbfHours | number | Yes | — | — |
| KpiSummaryResponseDto | pmComplianceRatePercentage | number | Yes | — | — |
| KpiSummaryResponseDto | totalDowntimeHours | number | Yes | — | — |
| KpiSummaryResponseDto | totalDowntimeEvents | number | Yes | — | — |
| KpiSummaryResponseDto | totalMaintenanceCost | number | Yes | — | — |
| KpiSummaryResponseDto | activeOpenWorkOrders | number | Yes | — | — |
| LegacyMeResponseDto | user | UserSummaryDto | Yes | — | — |
| LinkAssetDto | assetId | string | Yes | — | uuid |
| LinkPartDto | partId | string | Yes | — | uuid |
| LinkVendorDto | vendorId | string | Yes | — | uuid |
| LoginDto | email | string | Yes | — | — |
| LoginDto | password | string | Yes | — | — |
| LoginDto | companySlug | string | — | — | — |
| LoginResponseDto | user | UserSummaryDto | Yes | — | — |
| LoginResponseDto | company | — | Yes | — | — |
| LoginResponseDto | sites | array\<SiteSummaryDto\> | Yes | — | — |
| LoginResponseDto | accessToken | string | Yes | — | — |
| LoginResponseDto | refreshToken | string | Yes | — | — |
| MessageResponseDto | message | string | Yes | — | — |
| MeterReadingSource | (enum) | string | — | MANUAL, AUTOMATED, API | — |
| MeterType | (enum) | string | — | MANUAL, AUTOMATED | — |
| MttrMtbfResponseDto | fleetMttrHours | number | Yes | — | — |
| MttrMtbfResponseDto | fleetMttrMinutes | number | Yes | — | — |
| MttrMtbfResponseDto | fleetMtbfHours | number | Yes | — | — |
| MttrMtbfResponseDto | totalFailures | number | Yes | — | — |
| MttrMtbfResponseDto | totalDowntimeHours | number | Yes | — | — |
| MttrMtbfResponseDto | totalDowntimeCost | number | Yes | — | — |
| MttrMtbfResponseDto | assets | array\<AssetMttrMtbfItemDto\> | Yes | — | — |
| PaginatedPurchaseOrdersResponseDto | data | array\<PurchaseOrderResponseDto\> | Yes | — | — |
| PaginatedPurchaseOrdersResponseDto | meta | object | Yes | — | — |
| PaginatedUsersResponseDto | data | array\<UserListItemDto\> | Yes | — | — |
| PaginatedUsersResponseDto | meta | PaginationMetaDto | Yes | — | — |
| PaginationMetaDto | total | number | Yes | — | — |
| PaginationMetaDto | page | number | Yes | — | — |
| PaginationMetaDto | pageSize | number | Yes | — | — |
| PaginationMetaDto | totalPages | number | — | — | — |
| PatchProcedureItemDto | isChecked | boolean | — | — | — |
| PatchProcedureItemDto | result | InspectionResult | — | — | — |
| PatchProcedureItemDto | notes | string | — | — | — |
| PermissionDto | id | string | Yes | — | uuid |
| PermissionDto | key | string | Yes | — | — |
| PermissionDto | description | string | Yes | — | — |
| PmCompliancePeriodDto | period | string | Yes | — | — |
| PmCompliancePeriodDto | scheduledCount | number | Yes | — | — |
| PmCompliancePeriodDto | completedOnTimeCount | number | Yes | — | — |
| PmCompliancePeriodDto | complianceRate | number | Yes | — | — |
| PmComplianceReportResponseDto | summary | PmComplianceSummaryDto | Yes | — | — |
| PmComplianceReportResponseDto | byPeriod | array\<PmCompliancePeriodDto\> | Yes | — | — |
| PmComplianceReportResponseDto | bySchedule | array\<PmComplianceScheduleDto\> | Yes | — | — |
| PmComplianceResponseDto | totalScheduled | number | Yes | — | — |
| PmComplianceResponseDto | totalCompleted | number | Yes | — | — |
| PmComplianceResponseDto | completedOnTime | number | Yes | — | — |
| PmComplianceResponseDto | overdueCount | number | Yes | — | — |
| PmComplianceResponseDto | complianceRatePercentage | number | Yes | — | — |
| PmComplianceScheduleDto | pmId | string | Yes | — | — |
| PmComplianceScheduleDto | title | string | Yes | — | — |
| PmComplianceScheduleDto | scheduledCount | number | Yes | — | — |
| PmComplianceScheduleDto | completedOnTimeCount | number | Yes | — | — |
| PmComplianceScheduleDto | complianceRate | number | Yes | — | — |
| PmComplianceSummaryDto | scheduledCount | number | Yes | — | — |
| PmComplianceSummaryDto | completedCount | number | Yes | — | — |
| PmComplianceSummaryDto | completedOnTimeCount | number | Yes | — | — |
| PmComplianceSummaryDto | overdueCount | number | Yes | — | — |
| PmComplianceSummaryDto | complianceRate | number | Yes | — | — |
| PmScheduleDto | unit | string | Yes | hour, day, week, month, year | — |
| PmScheduleDto | interval | number | Yes | — | — |
| PmScheduleDto | byWeekday | array\<string\> | — | — | — |
| PmScheduleDto | monthlyMode | string | — | sameDay, lastDay | — |
| PmScheduleDto | startAt | string | Yes | — | — |
| PmScheduleDto | timezone | string | — | — | — |
| PmScheduleDto | endsAt | string | — | — | — |
| PmScheduleDto | maxRuns | number | — | — | — |
| PresignedUrlResponseDto | uploadUrl | string | Yes | — | — |
| PresignedUrlResponseDto | key | string | Yes | — | — |
| PresignedUrlResponseDto | expiresInSeconds | number | Yes | — | — |
| PresignedUrlResponseDto | method | string | Yes | — | — |
| PresignedUrlResponseDto | headers | object | Yes | — | — |
| PreviewScheduleDto | schedule | PmScheduleDto | Yes | — | — |
| PreviewScheduleDto | count | number | Yes | — | — |
| PreviewScheduleDto | from | string | — | — | — |
| PublicWorkRequestResponseDto | trackingCode | string | Yes | — | — |
| PurchaseOrderItemResponseDto | id | string | Yes | — | uuid |
| PurchaseOrderItemResponseDto | partId | string | Yes | — | uuid |
| PurchaseOrderItemResponseDto | partName | string | — | — | — |
| PurchaseOrderItemResponseDto | partSku | string | — | — | — |
| PurchaseOrderItemResponseDto | quantityOrdered | number | Yes | — | — |
| PurchaseOrderItemResponseDto | quantityReceived | number | Yes | — | — |
| PurchaseOrderItemResponseDto | unitCost | number | Yes | — | — |
| PurchaseOrderItemResponseDto | totalCost | number | Yes | — | — |
| PurchaseOrderItemResponseDto | notes | string | — | — | — |
| PurchaseOrderResponseDto | id | string | Yes | — | uuid |
| PurchaseOrderResponseDto | poNumber | string | Yes | — | — |
| PurchaseOrderResponseDto | vendorId | string | Yes | — | uuid |
| PurchaseOrderResponseDto | vendorName | string | — | — | — |
| PurchaseOrderResponseDto | status | string | Yes | draft, pending_approval, approved, partially_received, received, cancelled | — |
| PurchaseOrderResponseDto | notes | string | — | — | — |
| PurchaseOrderResponseDto | totalCost | number | Yes | — | — |
| PurchaseOrderResponseDto | expectedDate | string | — | — | — |
| PurchaseOrderResponseDto | approvedAt | string | — | — | — |
| PurchaseOrderResponseDto | approvedBy | string | — | — | uuid |
| PurchaseOrderResponseDto | createdBy | string | Yes | — | uuid |
| PurchaseOrderResponseDto | createdAt | string | Yes | — | — |
| PurchaseOrderResponseDto | updatedAt | string | Yes | — | — |
| PurchaseOrderResponseDto | items | array\<PurchaseOrderItemResponseDto\> | Yes | — | — |
| ReceivePurchaseOrderDto | locationId | string | Yes | — | uuid |
| ReceivePurchaseOrderDto | items | array\<ReceivePurchaseOrderItemDto\> | Yes | — | — |
| ReceivePurchaseOrderDto | notes | string | — | — | — |
| ReceivePurchaseOrderItemDto | itemId | string | Yes | — | uuid |
| ReceivePurchaseOrderItemDto | quantityReceived | number | Yes | — | — |
| ReceivePurchaseOrderItemDto | notes | string | — | — | — |
| RefreshTokenDto | refreshToken | string | Yes | — | — |
| RefreshTokenDto | userId | string | — | — | — |
| RefreshTokenResponseDto | accessToken | string | Yes | — | — |
| RefreshTokenResponseDto | refreshToken | string | Yes | — | — |
| RejectWorkOrderDto | reason | string | Yes | — | — |
| ReopenWorkOrderDto | reason | string | Yes | — | — |
| ResetPasswordDto | token | string | Yes | — | — |
| ResetPasswordDto | newPassword | string | Yes | — | — |
| ReverseCostDto | reason | string | Yes | — | — |
| ReverseCostDto | returnToStock | boolean | — | — | — |
| ReviewWorkRequestDto | reviewNotes | string | — | — | — |
| RolePermissionItemDto | permission | PermissionDto | Yes | — | — |
| RoleResponseDto | id | string | Yes | — | uuid |
| RoleResponseDto | name | string | Yes | — | — |
| RoleResponseDto | isSystemRole | boolean | Yes | — | — |
| RoleResponseDto | tenantId | string | — | — | uuid |
| RoleResponseDto | rolePermissions | array\<RolePermissionItemDto\> | Yes | — | — |
| RoleWithPermissionsResponseDto | id | string | Yes | — | uuid |
| RoleWithPermissionsResponseDto | name | string | Yes | — | — |
| RoleWithPermissionsResponseDto | description | string | — | — | — |
| RoleWithPermissionsResponseDto | isSystemRole | boolean | Yes | — | — |
| RoleWithPermissionsResponseDto | tenantId | string | — | — | uuid |
| RoleWithPermissionsResponseDto | rolePermissions | array\<RolePermissionItemDto\> | Yes | — | — |
| RunNowResponseDto | workOrderId | string | Yes | — | — |
| RunNowResponseDto | woNumber | string | Yes | — | — |
| SearchCountsByTypeDto | assets | number | Yes | — | — |
| SearchCountsByTypeDto | workOrders | number | Yes | — | — |
| SearchCountsByTypeDto | parts | number | Yes | — | — |
| SearchCountsByTypeDto | vendors | number | Yes | — | — |
| SearchHitDto | id | string | Yes | — | — |
| SearchHitDto | type | string | Yes | asset, work_order, part, vendor | — |
| SearchHitDto | title | string | Yes | — | — |
| SearchHitDto | subtitle | string | — | — | — |
| SearchHitDto | snippet | string | — | — | — |
| SearchHitDto | siteId | string | — | — | — |
| SearchHitDto | metadata | object | — | — | — |
| SearchHitDto | score | number | Yes | — | — |
| SearchResponseDto | query | string | Yes | — | — |
| SearchResponseDto | page | number | Yes | — | — |
| SearchResponseDto | limit | number | Yes | — | — |
| SearchResponseDto | totalHits | number | Yes | — | — |
| SearchResponseDto | totalPages | number | Yes | — | — |
| SearchResponseDto | countsByType | SearchCountsByTypeDto | Yes | — | — |
| SearchResponseDto | results | array\<SearchHitDto\> | Yes | — | — |
| SessionResponseDto | id | string | Yes | — | uuid |
| SessionResponseDto | userAgent | string | — | — | — |
| SessionResponseDto | ip | string | — | — | — |
| SessionResponseDto | createdAt | object | Yes | — | date-time |
| SessionResponseDto | expiresAt | object | Yes | — | date-time |
| SessionResponseDto | isCurrent | boolean | Yes | — | — |
| SignatureRole | (enum) | string | — | technician, supervisor, customer | — |
| SignupDto | email | string | Yes | — | — |
| SignupDto | password | string | Yes | — | — |
| SignupDto | firstName | string | Yes | — | — |
| SignupDto | lastName | string | Yes | — | — |
| SignupDto | companyName | string | Yes | — | — |
| SignupDto | siteName | string | — | — | — |
| SignupDto | timezone | string | — | — | — |
| SignupResponseDto | user | UserSummaryDto | Yes | — | — |
| SignupResponseDto | company | CompanySummaryDto | Yes | — | — |
| SignupResponseDto | defaultSite | SiteSummaryDto | Yes | — | — |
| SignupResponseDto | accessToken | string | Yes | — | — |
| SignupResponseDto | refreshToken | string | Yes | — | — |
| SignWorkOrderDto | signatureImageUrl | string | Yes | — | — |
| SignWorkOrderDto | signedByName | string | — | — | — |
| SignWorkOrderDto | role | SignatureRole | — | — | — |
| SiteCountDto | userSiteAccess | number | Yes | — | — |
| SiteCountDto | workOrders | number | Yes | — | — |
| SiteCountDto | assets | number | Yes | — | — |
| SiteDetailResponseDto | id | string | Yes | — | uuid |
| SiteDetailResponseDto | tenantId | string | Yes | — | uuid |
| SiteDetailResponseDto | name | string | Yes | — | — |
| SiteDetailResponseDto | address | string | — | — | — |
| SiteDetailResponseDto | timezone | string | Yes | — | — |
| SiteDetailResponseDto | publicKey | string | Yes | — | — |
| SiteDetailResponseDto | createdAt | object | Yes | — | date-time |
| SiteDetailResponseDto | updatedAt | object | Yes | — | date-time |
| SiteDetailResponseDto | _count | SiteCountDto | — | — | — |
| SiteDetailResponseDto | userSiteAccess | array\<SiteUserAccessDto\> | Yes | — | — |
| SiteResponseDto | id | string | Yes | — | uuid |
| SiteResponseDto | tenantId | string | Yes | — | uuid |
| SiteResponseDto | name | string | Yes | — | — |
| SiteResponseDto | address | string | — | — | — |
| SiteResponseDto | timezone | string | Yes | — | — |
| SiteResponseDto | publicKey | string | Yes | — | — |
| SiteResponseDto | createdAt | object | Yes | — | date-time |
| SiteResponseDto | updatedAt | object | Yes | — | date-time |
| SiteResponseDto | _count | SiteCountDto | — | — | — |
| SiteRoleSummaryDto | id | string | Yes | — | uuid |
| SiteRoleSummaryDto | name | string | Yes | — | — |
| SiteRoleSummaryDto | isSystemRole | boolean | — | — | — |
| SiteSummaryDto | id | string | Yes | — | uuid |
| SiteSummaryDto | name | string | Yes | — | — |
| SiteSummaryDto | timezone | string | — | — | — |
| SiteUserAccessDto | user | SiteUserSummaryDto | Yes | — | — |
| SiteUserAccessDto | role | SiteRoleSummaryDto | Yes | — | — |
| SiteUserSummaryDto | id | string | Yes | — | uuid |
| SiteUserSummaryDto | firstName | string | Yes | — | — |
| SiteUserSummaryDto | lastName | string | Yes | — | — |
| SiteUserSummaryDto | email | string | Yes | — | — |
| SiteUserSummaryDto | avatarUrl | string | — | — | — |
| StopTimerDto | notes | string | — | — | — |
| SubmitMeterReadingDto | value | number | Yes | — | — |
| SubmitMeterReadingDto | timestamp | string | — | — | — |
| SubmitMeterReadingDto | source | MeterReadingSource | — | — | — |
| SyncPullRequestDto | lastSyncTimestamp | string | — | — | — |
| SyncPullRequestDto | siteId | string | — | — | — |
| SyncPullRequestDto | entities | array\<string\> | — | assets, work_orders, parts | — |
| SyncPullRequestDto | limit | number | — | — | — |
| SyncPullResponseDto | serverTimestamp | string | Yes | — | — |
| SyncPullResponseDto | hasMore | boolean | Yes | — | — |
| SyncPullResponseDto | assets | — | Yes | — | — |
| SyncPullResponseDto | workOrders | — | Yes | — | — |
| SyncPullResponseDto | parts | — | Yes | — | — |
| TechnicianMetricDto | technicianId | string | Yes | — | — |
| TechnicianMetricDto | name | string | Yes | — | — |
| TechnicianMetricDto | email | string | Yes | — | — |
| TechnicianMetricDto | assignedWorkOrdersCount | number | Yes | — | — |
| TechnicianMetricDto | completedWorkOrdersCount | number | Yes | — | — |
| TechnicianMetricDto | totalHoursLogged | number | Yes | — | — |
| TechnicianMetricDto | avgHoursPerWorkOrder | number | Yes | — | — |
| TechnicianMetricDto | onTimeCompletionRate | number | Yes | — | — |
| TechnicianProductivityResponseDto | summary | TechnicianProductivitySummaryDto | Yes | — | — |
| TechnicianProductivityResponseDto | technicians | array\<TechnicianMetricDto\> | Yes | — | — |
| TechnicianProductivitySummaryDto | totalTechnicians | number | Yes | — | — |
| TechnicianProductivitySummaryDto | totalHoursLogged | number | Yes | — | — |
| TechnicianProductivitySummaryDto | totalWorkOrdersCompleted | number | Yes | — | — |
| TechnicianProductivitySummaryDto | fleetAvgCompletionHours | number | Yes | — | — |
| TechnicianProductivitySummaryDto | fleetOnTimeRate | number | Yes | — | — |
| TransferInventoryDto | partId | string | Yes | — | — |
| TransferInventoryDto | fromLocationId | string | Yes | — | — |
| TransferInventoryDto | toLocationId | string | Yes | — | — |
| TransferInventoryDto | quantity | number | Yes | — | — |
| TransferInventoryDto | notes | string | — | — | — |
| UpcomingAssigneeDto | id | string | Yes | — | — |
| UpcomingAssigneeDto | firstName | string | Yes | — | — |
| UpcomingAssigneeDto | lastName | string | Yes | — | — |
| UpcomingItemDto | planId | string | Yes | — | — |
| UpcomingItemDto | title | string | Yes | — | — |
| UpcomingItemDto | assetId | string | Yes | — | — |
| UpcomingItemDto | assetName | string | Yes | — | — |
| UpcomingItemDto | assignee | — | Yes | — | — |
| UpcomingItemDto | priority | string | Yes | — | — |
| UpcomingItemDto | at | string | Yes | — | — |
| UpcomingResponseDto | data | array\<UpcomingItemDto\> | Yes | — | — |
| UpdateAssetCollectionDto | name | string | — | — | — |
| UpdateAssetDowntimeDto | endedAt | string | — | — | — |
| UpdateAssetDowntimeDto | downtimeCost | number | — | — | — |
| UpdateAssetDowntimeDto | notes | string | — | — | — |
| UpdateAssetDto | name | string | — | — | — |
| UpdateAssetDto | assetTag | string | — | — | — |
| UpdateAssetDto | category | string | — | — | — |
| UpdateAssetDto | locationId | string | — | — | uuid |
| UpdateAssetDto | model | string | — | — | — |
| UpdateAssetDto | serialNumber | string | — | — | — |
| UpdateAssetDto | manufacturer | string | — | — | — |
| UpdateAssetDto | purchaseDate | string | — | — | date |
| UpdateAssetDto | purchaseCost | number | — | — | — |
| UpdateAssetDto | criticality | AssetCriticality | — | — | — |
| UpdateAssetDto | parentAssetId | string | — | — | uuid |
| UpdateAssetStatusDto | status | AssetStatus | Yes | — | — |
| UpdateAssetStatusDto | reason | string | Yes | — | — |
| UpdateAssetStatusDto | linkedWorkOrderId | string | — | — | uuid |
| UpdateCategoryDto | name | string | — | — | — |
| UpdateCategoryDto | iconUrl | string | — | — | — |
| UpdateCategoryDto | description | string | — | — | — |
| UpdateCategoryDto | color | string | — | — | — |
| UpdateCompanyDto | name | string | — | — | — |
| UpdateCompanyDto | logoUrl | string | — | — | — |
| UpdateCompanyDto | brandColor | string | — | — | — |
| UpdateCompanyDto | defaultTimezone | string | — | — | — |
| UpdateCompanyDto | defaultLocale | string | — | — | — |
| UpdateEscalationRuleDto | appliesTo | EscalationTargetEnum | — | — | — |
| UpdateEscalationRuleDto | condition | array\<EscalationConditionDto\> | — | — | — |
| UpdateEscalationRuleDto | escalateToUserId | string | — | — | uuid |
| UpdateEscalationRuleDto | escalateToRoleId | string | — | — | uuid |
| UpdateEscalationRuleDto | isActive | boolean | — | — | — |
| UpdateLocationDto | siteId | string | — | — | uuid |
| UpdateLocationDto | name | string | — | — | — |
| UpdateLocationDto | parentLocationId | string | — | — | uuid |
| UpdateLocationDto | description | string | — | — | — |
| UpdateLocationDto | address | string | — | — | — |
| UpdateLocationDto | barcode | string | — | — | — |
| UpdateLocationDto | qrCodeUrl | string | — | — | — |
| UpdateLocationDto | imageUrl | string | — | — | — |
| UpdateLocationDto | vendorIds | array\<string\> | — | — | — |
| UpdateLocationDto | teamIds | array\<string\> | — | — | — |
| UpdateMeDto | firstName | string | — | — | — |
| UpdateMeDto | lastName | string | — | — | — |
| UpdateMeDto | phone | string | — | — | — |
| UpdateMeDto | avatarUrl | string | — | — | — |
| UpdateMeResponseDto | id | string | Yes | — | uuid |
| UpdateMeResponseDto | tenantId | string | Yes | — | uuid |
| UpdateMeResponseDto | email | string | Yes | — | — |
| UpdateMeResponseDto | firstName | string | Yes | — | — |
| UpdateMeResponseDto | lastName | string | Yes | — | — |
| UpdateMeResponseDto | phone | string | — | — | — |
| UpdateMeResponseDto | avatarUrl | string | — | — | — |
| UpdateMeResponseDto | status | string | Yes | — | — |
| UpdateMeResponseDto | lastLoginAt | object | — | — | date-time |
| UpdateMeResponseDto | createdAt | object | Yes | — | date-time |
| UpdatePartDto | name | string | — | — | — |
| UpdatePartDto | description | string | — | — | — |
| UpdatePartDto | sku | string | — | — | — |
| UpdatePartDto | barcode | string | — | — | — |
| UpdatePartDto | categoryId | string | — | — | uuid |
| UpdatePartDto | imageUrl | string | — | — | — |
| UpdatePartDto | qrCodeUrl | string | — | — | — |
| UpdatePartDto | unitOfMeasure | string | — | — | — |
| UpdatePartDto | costPerUnit | number | — | — | — |
| UpdatePartDto | quantityOnHand | number | — | — | — |
| UpdatePartDto | minimumQuantity | number | — | — | — |
| UpdatePartDto | maximumQuantity | number | — | — | — |
| UpdatePartDto | locationIds | array\<string\> | — | — | — |
| UpdatePartDto | assetIds | array\<string\> | — | — | — |
| UpdatePartDto | teamIds | array\<string\> | — | — | — |
| UpdatePartDto | vendorIds | array\<string\> | — | — | — |
| UpdatePmDto | title | string | — | — | — |
| UpdatePmDto | description | string | — | — | — |
| UpdatePmDto | assetId | string | — | — | — |
| UpdatePmDto | frequency | string | — | daily, weekly, monthly, custom | — |
| UpdatePmDto | intervalDays | number | — | — | — |
| UpdatePmDto | schedule | — | — | — | — |
| UpdatePmDto | dueInHours | number | — | — | — |
| UpdatePmDto | skipIfOpen | boolean | — | — | — |
| UpdatePmDto | assignedToUserId | string | — | — | — |
| UpdatePmDto | priority | string | — | none, low, medium, high | — |
| UpdateRoleDto | name | string | — | — | — |
| UpdateRoleDto | description | string | — | — | — |
| UpdateRoleDto | permissionKeys | array\<string\> | — | — | — |
| UpdateRoleDto | permissionIds | array\<string\> | — | — | — |
| UpdateSiteDto | name | string | — | — | — |
| UpdateSiteDto | address | string | — | — | — |
| UpdateSiteDto | timezone | string | — | — | — |
| UpdateTeamDto | name | string | — | — | — |
| UpdateTeamDto | memberUserIds | array\<string\> | — | — | — |
| UpdateUserDto | firstName | string | — | — | — |
| UpdateUserDto | lastName | string | — | — | — |
| UpdateUserDto | phone | string | — | — | — |
| UpdateUserDto | avatarUrl | string | — | — | — |
| UpdateVendorDto | name | string | — | — | — |
| UpdateVendorDto | contact | string | — | — | — |
| UpdateVendorDto | email | string | — | — | — |
| UpdateVendorDto | phone | string | — | — | — |
| UpdateWorkOrderDto | title | string | — | — | — |
| UpdateWorkOrderDto | description | string | — | — | — |
| UpdateWorkOrderDto | categoryId | string | — | — | uuid |
| UpdateWorkOrderDto | locationId | string | — | — | uuid |
| UpdateWorkOrderDto | priority | WorkOrderPriority | — | — | — |
| UpdateWorkOrderDto | workType | WorkOrderType | — | — | — |
| UpdateWorkOrderDto | dueDate | string | — | — | date |
| UpdateWorkOrderDto | startDate | string | — | — | date |
| UpdateWorkOrderDto | estimatedHours | number | — | — | — |
| UpdateWorkOrderDto | estimatedMinutes | number | — | — | — |
| UpdateWorkOrderDto | recurrence | string | — | — | — |
| UpdateWorkOrderDto | requiresApproval | boolean | — | — | — |
| UpdateWorkOrderDto | assetIds | array\<string\> | — | — | — |
| UpdateWorkOrderDto | assigneeUserIds | array\<string\> | — | — | — |
| UpdateWorkOrderDto | assigneeTeamIds | array\<string\> | — | — | — |
| UpdateWorkOrderDto | templateId | string | — | — | uuid |
| UpdateWorkOrderDto | vendorIds | array\<string\> | — | — | — |
| UpdateWorkOrderDto | partIds | array\<string\> | — | — | — |
| UpdateWorkOrderDto | parentWoId | string | — | — | uuid |
| UpdateWorkRequestDto | title | string | — | — | — |
| UpdateWorkRequestDto | description | string | — | — | — |
| UpdateWoTemplateDto | name | string | — | — | — |
| UpdateWoTemplateDto | defaultTitle | string | — | — | — |
| UpdateWoTemplateDto | defaultDescription | string | — | — | — |
| UpdateWoTemplateDto | defaultCategoryId | string | — | — | uuid |
| UpdateWoTemplateDto | defaultPriority | WorkOrderPriority | — | — | — |
| UpdateWoTemplateDto | procedures | array\<CreateTemplateProcedureDto\> | — | — | — |
| UploadAttachmentDto | file | string | Yes | — | binary |
| UserActionMessageResponseDto | message | string | Yes | — | — |
| UserDetailResponseDto | id | string | Yes | — | uuid |
| UserDetailResponseDto | tenantId | string | Yes | — | uuid |
| UserDetailResponseDto | email | string | Yes | — | — |
| UserDetailResponseDto | firstName | string | Yes | — | — |
| UserDetailResponseDto | lastName | string | Yes | — | — |
| UserDetailResponseDto | phone | string | — | — | — |
| UserDetailResponseDto | avatarUrl | string | — | — | — |
| UserDetailResponseDto | status | string | Yes | — | — |
| UserDetailResponseDto | lastLoginAt | object | — | — | date-time |
| UserDetailResponseDto | createdAt | object | Yes | — | date-time |
| UserDetailResponseDto | updatedAt | object | Yes | — | date-time |
| UserDetailResponseDto | siteAccess | array\<UserSiteAccessItemDto\> | Yes | — | — |
| UserDetailResponseDto | skills | array\<UserSkillResponseDto\> | Yes | — | — |
| UserDetailResponseDto | teamMemberships | array\<UserTeamMembershipDto\> | Yes | — | — |
| UserListItemDto | id | string | Yes | — | uuid |
| UserListItemDto | email | string | Yes | — | — |
| UserListItemDto | firstName | string | Yes | — | — |
| UserListItemDto | lastName | string | Yes | — | — |
| UserListItemDto | phone | string | — | — | — |
| UserListItemDto | avatarUrl | string | — | — | — |
| UserListItemDto | status | string | Yes | — | — |
| UserListItemDto | lastLoginAt | object | — | — | date-time |
| UserListItemDto | siteAccess | array\<UserSiteAccessItemDto\> | Yes | — | — |
| UserMeResponseDto | id | string | Yes | — | uuid |
| UserMeResponseDto | tenantId | string | Yes | — | uuid |
| UserMeResponseDto | email | string | Yes | — | — |
| UserMeResponseDto | firstName | string | Yes | — | — |
| UserMeResponseDto | lastName | string | Yes | — | — |
| UserMeResponseDto | phone | string | — | — | — |
| UserMeResponseDto | avatarUrl | string | — | — | — |
| UserMeResponseDto | status | string | Yes | — | — |
| UserMeResponseDto | lastLoginAt | object | — | — | date-time |
| UserMeResponseDto | createdAt | object | Yes | — | date-time |
| UserMeResponseDto | siteAccess | array\<UserMeSiteAccessDto\> | Yes | — | — |
| UserMeSiteAccessDto | id | string | Yes | — | uuid |
| UserMeSiteAccessDto | siteId | string | Yes | — | uuid |
| UserMeSiteAccessDto | roleId | string | Yes | — | uuid |
| UserMeSiteAccessDto | site | SiteSummaryDto | Yes | — | — |
| UserMeSiteAccessDto | role | UserMeSiteRoleDto | Yes | — | — |
| UserMeSiteRoleDto | id | string | Yes | — | uuid |
| UserMeSiteRoleDto | name | string | Yes | — | — |
| UserResponseDto | id | string | Yes | — | uuid |
| UserResponseDto | tenantId | string | Yes | — | uuid |
| UserResponseDto | email | string | Yes | — | — |
| UserResponseDto | firstName | string | Yes | — | — |
| UserResponseDto | lastName | string | Yes | — | — |
| UserResponseDto | phone | string | — | — | — |
| UserResponseDto | avatarUrl | string | — | — | — |
| UserResponseDto | status | string | Yes | — | — |
| UserResponseDto | lastLoginAt | object | — | — | date-time |
| UserResponseDto | createdAt | object | Yes | — | date-time |
| UserResponseDto | updatedAt | object | Yes | — | date-time |
| UserRoleDto | id | string | Yes | — | uuid |
| UserRoleDto | name | string | Yes | — | — |
| UserRoleDto | description | string | — | — | — |
| UserRoleDto | rolePermissions | array\<RolePermissionItemDto\> | — | — | — |
| UserSiteAccessItemDto | userId | string | Yes | — | uuid |
| UserSiteAccessItemDto | siteId | string | Yes | — | uuid |
| UserSiteAccessItemDto | roleId | string | Yes | — | uuid |
| UserSiteAccessItemDto | site | UserSiteDto | Yes | — | — |
| UserSiteAccessItemDto | role | UserRoleDto | Yes | — | — |
| UserSiteDto | id | string | Yes | — | uuid |
| UserSiteDto | name | string | Yes | — | — |
| UserSkillResponseDto | id | string | Yes | — | uuid |
| UserSkillResponseDto | userId | string | Yes | — | uuid |
| UserSkillResponseDto | skillName | string | Yes | — | — |
| UserSkillResponseDto | certifiedAt | object | Yes | — | date-time |
| UserSkillResponseDto | expiresAt | object | — | — | date-time |
| UserSkillResponseDto | documentUrl | string | — | — | — |
| UserSummaryDto | id | string | Yes | — | uuid |
| UserSummaryDto | email | string | Yes | — | — |
| UserSummaryDto | firstName | string | Yes | — | — |
| UserSummaryDto | lastName | string | Yes | — | — |
| UserSummaryDto | status | string | Yes | — | — |
| UserSummaryDto | avatarUrl | string | — | — | — |
| UserSummaryDto | phone | string | — | — | — |
| UserTeamDto | id | string | Yes | — | uuid |
| UserTeamDto | name | string | Yes | — | — |
| UserTeamMembershipDto | teamId | string | Yes | — | uuid |
| UserTeamMembershipDto | userId | string | Yes | — | uuid |
| UserTeamMembershipDto | team | UserTeamDto | Yes | — | — |
| VendorContactResponseDto | id | string | Yes | — | uuid |
| VendorContactResponseDto | vendorId | string | Yes | — | uuid |
| VendorContactResponseDto | name | string | Yes | — | — |
| VendorContactResponseDto | email | string | — | — | — |
| VendorContactResponseDto | phone | string | — | — | — |
| VendorContactResponseDto | title | string | — | — | — |
| VendorContactResponseDto | createdAt | string | Yes | — | date-time |
| VendorContactResponseDto | updatedAt | string | Yes | — | date-time |
| WebhookDeliveryLogDto | id | string | Yes | — | — |
| WebhookDeliveryLogDto | webhookId | string | Yes | — | — |
| WebhookDeliveryLogDto | eventType | string | Yes | — | — |
| WebhookDeliveryLogDto | statusCode | number | — | — | — |
| WebhookDeliveryLogDto | responseBody | string | — | — | — |
| WebhookDeliveryLogDto | durationMs | number | — | — | — |
| WebhookDeliveryLogDto | error | string | — | — | — |
| WebhookDeliveryLogDto | createdAt | string | Yes | — | date-time |
| WebhookResponseDto | id | string | Yes | — | — |
| WebhookResponseDto | tenantId | string | Yes | — | — |
| WebhookResponseDto | url | string | Yes | — | — |
| WebhookResponseDto | secret | string | Yes | — | — |
| WebhookResponseDto | events | array\<string\> | Yes | — | — |
| WebhookResponseDto | isActive | boolean | Yes | — | — |
| WebhookResponseDto | description | string | — | — | — |
| WebhookResponseDto | createdAt | string | Yes | — | date-time |
| WebhookResponseDto | updatedAt | string | Yes | — | date-time |
| WorkOrderPriority | (enum) | string | — | none, low, medium, high | — |
| WorkOrderStatus | (enum) | string | — | open, in_progress, on_hold, complete, cancelled | — |
| WorkOrderType | (enum) | string | — | corrective, preventive, inspection, emergency, other | — |
| WorkRequestAssetSummaryDto | id | string | Yes | — | uuid |
| WorkRequestAssetSummaryDto | name | string | Yes | — | — |
| WorkRequestCommentResponseDto | id | string | Yes | — | uuid |
| WorkRequestCommentResponseDto | entityType | string | Yes | — | — |
| WorkRequestCommentResponseDto | entityId | string | Yes | — | uuid |
| WorkRequestCommentResponseDto | userId | string | Yes | — | uuid |
| WorkRequestCommentResponseDto | body | string | Yes | — | — |
| WorkRequestCommentResponseDto | createdAt | object | Yes | — | date-time |
| WorkRequestCommentResponseDto | user | WorkRequestCommentUserDto | — | — | — |
| WorkRequestCommentUserDto | id | string | Yes | — | uuid |
| WorkRequestCommentUserDto | firstName | string | Yes | — | — |
| WorkRequestCommentUserDto | lastName | string | Yes | — | — |
| WorkRequestLocationSummaryDto | id | string | Yes | — | uuid |
| WorkRequestLocationSummaryDto | name | string | Yes | — | — |
| WorkRequestResponseDto | id | string | Yes | — | uuid |
| WorkRequestResponseDto | tenantId | string | Yes | — | uuid |
| WorkRequestResponseDto | siteId | string | Yes | — | uuid |
| WorkRequestResponseDto | title | string | Yes | — | — |
| WorkRequestResponseDto | description | string | — | — | — |
| WorkRequestResponseDto | requestNumber | string | Yes | — | — |
| WorkRequestResponseDto | locationId | string | — | — | uuid |
| WorkRequestResponseDto | assetId | string | — | — | uuid |
| WorkRequestResponseDto | priority | WorkOrderPriority | Yes | — | — |
| WorkRequestResponseDto | status | WorkRequestStatus | Yes | — | — |
| WorkRequestResponseDto | source | string | Yes | — | — |
| WorkRequestResponseDto | requesterName | string | — | — | — |
| WorkRequestResponseDto | requesterEmail | string | — | — | — |
| WorkRequestResponseDto | requesterPhone | string | — | — | — |
| WorkRequestResponseDto | createdBy | string | — | — | uuid |
| WorkRequestResponseDto | reviewedBy | string | — | — | uuid |
| WorkRequestResponseDto | reviewedAt | object | — | — | date-time |
| WorkRequestResponseDto | reviewNotes | string | — | — | — |
| WorkRequestResponseDto | workOrderId | string | — | — | uuid |
| WorkRequestResponseDto | createdAt | object | Yes | — | date-time |
| WorkRequestResponseDto | updatedAt | object | Yes | — | date-time |
| WorkRequestResponseDto | creator | WorkRequestUserSummaryDto | — | — | — |
| WorkRequestResponseDto | reviewer | WorkRequestUserSummaryDto | — | — | — |
| WorkRequestResponseDto | asset | WorkRequestAssetSummaryDto | — | — | — |
| WorkRequestResponseDto | location | WorkRequestLocationSummaryDto | — | — | — |
| WorkRequestResponseDto | workOrder | WorkRequestWorkOrderSummaryDto | — | — | — |
| WorkRequestResponseDto | comments | array\<WorkRequestCommentResponseDto\> | — | — | — |
| WorkRequestStatus | (enum) | string | — | pending, approved, declined | — |
| WorkRequestUserSummaryDto | id | string | Yes | — | uuid |
| WorkRequestUserSummaryDto | firstName | string | Yes | — | — |
| WorkRequestUserSummaryDto | lastName | string | Yes | — | — |
| WorkRequestWorkOrderSummaryDto | id | string | Yes | — | uuid |
| WorkRequestWorkOrderSummaryDto | woNumber | string | Yes | — | — |
| WorkRequestWorkOrderSummaryDto | status | string | Yes | — | — |

---

## Global Conventions

### Authentication Scheme

All endpoints use Bearer token authentication via the `Authorization` header:

```
Authorization: Bearer <accessToken>
```

Tokens are obtained from `POST /api/v1/auth/login` or `POST /api/v1/auth/signup`. The security scheme is named `bearer` in the OpenAPI spec (`components/securitySchemes.bearer`).

**Public endpoints** (no auth required): signup, login, refresh, forgot-password, reset-password, accept-invite. These have `security: []` explicitly set.

**All other endpoints** require a valid bearer token (`security: [{ bearer: [] }]`).

### Pagination

Two pagination styles are in use:

**Offset pagination** (most list endpoints):
- Query params: `page` (default 1, min 1) and `pageSize` (default 25, max 100)
- Response envelope: `{ data: [...], meta: { total, page, pageSize, totalPages? } }`
- Used by: Users, Assets, Purchase Orders, Work Orders, etc.

**Cursor pagination** (Audit Logs only):
- Query params: `cursor` (last-seen ID) and `limit` (default 25, max 100)
- Response envelope: `{ data: [...], meta: { total, cursor: string | null } }`

**No-pagination** (some list endpoints): returns a plain array or array with `X-Total-Count` header (e.g., Sites list).

### Response Envelope

Typical paginated response:
```json
{
  "data": [ ... ],
  "meta": { "total": 100, "page": 1, "pageSize": 25, "totalPages": 4 }
}
```

### Error Body Shape

Two error schemas are used depending on the module:

**ErrorResponseDto** (Auth, Users, Sites, and most modules):
```json
{
  "error": {
    "code": "VALIDATION_ERROR",   // ErrorCode enum
    "message": "Human-readable description",
    "details": ["field-level detail strings"]
  },
  "request_id": "uuid"
}
```

**ErrorEnvelopeDto** (Assets, Inventory, Locations, and asset-adjacent modules):
```json
{
  "error": {
    "code": "string",
    "message": "string",
    "details": [{ "field": "fieldName", "message": "error" }]
  },
  "request_id": "uuid"
}
```

**ErrorCode enum values**: `INTERNAL_ERROR`, `VALIDATION_ERROR`, `BAD_REQUEST`, `UNAUTHORIZED`, `FORBIDDEN`, `NOT_FOUND`, `CONFLICT`, `UNPROCESSABLE`, `TOO_MANY_REQUESTS`, `SERVICE_UNAVAILABLE`, `TENANT_REQUIRED`, `INVITE_INVALID`, `INVALID_STATE_TRANSITION`, `PART_OUT_OF_STOCK`, `TIMER_ALREADY_RUNNING`, `PM_PLAN_PAUSED`, `PM_NO_NEXT_RUN`, `PM_RUN_NOW_OPEN_WORK_ORDER`, `PM_RUN_NOW_TOO_SOON`, `PROCEDURE_INCOMPLETE`.

### Common Headers

| Header | Direction | Description |
|---|---|---|
| `Authorization: Bearer <token>` | Request | Required for all protected endpoints |
| `X-Site-Id: <uuid>` | Request | Required/optional for site-scoped operations (Assets, Locations, Inventory, Work Orders, PM, Analytics, Reports, Search, Sync) |
| `X-Total-Count` | Response | Returned by the Sites list endpoint when pagination is active |

### Tenant Isolation

Every authenticated request is automatically scoped to the caller's tenant. Cross-tenant access is not possible. The tenant is determined from the bearer token.

### Rate Limiting

| Endpoint | Limit |
|---|---|
| `POST /auth/login` | 10 requests/minute/IP |
| `POST /auth/refresh` | 20 requests/minute/IP |
| `POST /auth/forgot-password` | 3 requests/minute/IP |
| `POST /auth/reset-password` | 3 requests/minute/IP |
| `POST /public/work-requests` | (rate limited — 429 documented) |

### Deprecated Operations

| Method | Path | Deprecation Note |
|---|---|---|
| POST | `/api/v1/auth/me` | Deprecated; migrate to `GET /api/v1/auth/me` |
| GET | `/api/v1/users/roles` | Deprecated; use `GET /api/v1/roles` instead |

### Soft Deletes

Several DELETE operations perform soft-deletes rather than hard-deletes:
- `DELETE /api/v1/users/{id}` — soft-deletes user, invalidates sessions
- `DELETE /api/v1/inventory/parts/{id}` — soft-delete
- `DELETE /api/v1/preventive-maintenance/{id}` — soft-delete
- `DELETE /api/v1/work-orders/{id}` — soft-delete

### Asset Import

`POST /api/v1/assets/import` supports a `dryRun` query parameter (also in the request body). When `dryRun: true`, no data is written and the response reports what would have been imported. Supports CSV data (`csvData`), structured row objects (`rows`), or multipart file upload (`file`).

### PM Scheduling

The `PmScheduleDto` object drives preventive maintenance recurrence using an RRule-like structure with `unit` (hour/day/week/month/year), `interval`, `byWeekday`, `monthlyMode` (sameDay/lastDay), `startAt`, `timezone`, `endsAt`, and `maxRuns`. PM plans can also use a simpler `frequency` + `intervalDays` shorthand.

### Work Order State Machine

Work order statuses: `open` → `in_progress` → `complete` / `cancelled` / `on_hold`. State transitions use dedicated action endpoints (start, complete, cancel, hold, reopen) rather than PATCH. Invalid transitions return `400` with error code `INVALID_STATE_TRANSITION`.

### Attachment Flow

Two-step S3 upload flow:
1. `POST /attachments/presigned-url` — obtain a presigned PUT URL and S3 key
2. Upload directly to S3 using the presigned URL
3. `POST /attachments/confirm` — confirm the upload and create the attachment record

A multipart fallback is also available at `POST /attachments/{ownerType}/{ownerId}`.

### Mobile Sync

`POST /api/v1/sync/pull` provides delta sync for mobile clients. Clients pass a `lastSyncTimestamp` and list of desired `entities` (assets, work_orders, parts). The response contains `EntityDeltaDto` objects with `created`, `updated`, and `deleted` ID arrays plus a `serverTimestamp` for the next sync and `hasMore` for continuation.

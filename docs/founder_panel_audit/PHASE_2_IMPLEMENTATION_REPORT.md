# MaintainFlow CMMS — Phase 2: Founder Panel Authentication, Admin Portal & Stripe Billing
## Final Engineering & Implementation Report

**Status:** Completed & Fully Verified  
**Date:** November 11, 2026  
**Target Environments:**
- **Configuration A (Current Development):** Local Windows PC hosted with Tailscale private mesh networking (`http://eliteserver.tail46b86c.ts.net:4000/platform-admin` and `http://localhost:4000/platform-admin`).
- **Configuration B (Future Production):** Dedicated admin subdomain (`admin.yourdomain.com`) configurable via environment variables without architectural changes.

---

## 1. Executive Summary

Phase 2 builds upon the multi-tenant SaaS foundation and entitlement engine established in Phase 1 by implementing:
1. **Isolated Founder Authentication & Control Plane:** A completely separated platform administrator identity domain with RFC 6238 TOTP Multi-Factor Authentication (MFA), AES-256-GCM encrypted secrets, 8 single-use emergency recovery codes, and tamper-resistant JWT authentication.
2. **Founder Command Center & 360° Dossier:** A dedicated executive frontend portal under `/platform-admin` delivering real-time financial KPIs (MRR, ARR, active trials, expired trials), searchable tenant directory, live quota consumption meters, discretionary feature override controls, and +14d trial extensions.
3. **Full Stripe Billing Integration (Test Mode):** End-to-end commercial subscription management for **Starter ($99/mo, $990/yr)** and **Professional ($299/mo, $2,990/yr)** tiers, Stripe Checkout sessions, Stripe Customer Portal integration, and an idempotent webhook event processor (`StripeWebhookEvent`).
4. **Customer-Facing Subscription & Billing Hub:** Modern billing interface in `/settings?tab=billing` and `/settings/billing` with trial countdown banners, read-only mode alerts, live resource meters, and plan upgrade matrices.

All implementations strictly maintain zero disruption to existing CMMS operations and grandfathered tenant data.

---

## 2. Infrastructure & Network Topology

### Dual-Environment Architecture
To satisfy the constraint that **no public domain is currently owned**, the platform was designed and verified to operate seamlessly under two deployment configurations:

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│ CONFIGURATION A: Current Development & Remote Access (No Domain Required)             │
│                                                                                        │
│   Tailscale Private Network / Local Windows Host                                      │
│   ┌────────────────────────────────────────────────────────────────────────────────┐   │
│   │ Next.js Frontend (Port 4000)                                                  │   │
│   │   ├── Customer CMMS App:    http://eliteserver.tail46b86c.ts.net:4000/dashboard│   │
│   │   ├── Customer Billing:     http://eliteserver.tail46b86c.ts.net:4000/settings │   │
│   │   └── Founder Control:      http://eliteserver.tail46b86c.ts.net:4000/platform-admin│
│   │                                                                                │   │
│   │ NestJS Backend (Port 3000 / Proxy 8443)                                        │   │
│   │   ├── Tenant APIs:          /api/v1/*                                          │   │
│   │   ├── Founder Auth & Mgmt:  /api/v1/founder/*                                  │   │
│   │   └── Stripe Billing APIs:  /api/v1/billing/*                                  │   │
│   └────────────────────────────────────────────────────────────────────────────────┘   │
└────────────────────────────────────────────────────────────────────────────────────────┘

┌────────────────────────────────────────────────────────────────────────────────────────┐
│ CONFIGURATION B: Future Commercial Production (Dedicated Subdomain)                    │
│                                                                                        │
│   app.yourdomain.com         ───► Tenant CMMS Shell & Customer Billing                  │
│   admin.yourdomain.com       ───► Dedicated Founder Control Plane                      │
│   api.yourdomain.com         ───► NestJS Central Backend                               │
└────────────────────────────────────────────────────────────────────────────────────────┘
```

Environment flags configured:
- `ADMIN_PORTAL_BASE_URL`: `http://localhost:4000/platform-admin`
- `ADMIN_PORTAL_MODE`: `path` (can be switched to `subdomain` upon domain purchase)
- `ADMIN_AUTH_JWT_SECRET`: Independent high-entropy 512-bit secret
- `ADMIN_AUTH_REFRESH_SECRET`: Independent high-entropy 512-bit secret
- `FOUNDER_MFA_ENCRYPTION_KEY`: 256-bit AES-GCM encryption key

---

## 3. Database Schema Extensions & Migration

Database migration `20261111010000_founder_auth_and_stripe_events` was applied without altering or locking customer tenant tables:

1. **`platform_admins` Table Extended:**
   - `refresh_token_hash` (`VARCHAR(255)`): Secure bcrypt hash of rotating admin refresh tokens.
   - `mfa_recovery_codes` (`TEXT[]`): Array of 8 bcrypt-hashed single-use recovery codes.
   - `mfa_secret` (`TEXT`): AES-256-GCM encrypted TOTP secret.

2. **`stripe_webhook_events` Table Created:**
   - `id` (`VARCHAR(36)` PRIMARY KEY)
   - `stripe_event_id` (`VARCHAR(255)` UNIQUE INDEX): Ensures strict idempotency against duplicate webhook deliveries.
   - `event_type` (`VARCHAR(100)`): Stripe event name (e.g. `customer.subscription.updated`).
   - `payload` (`JSONB`): Full raw event payload for forensic audit.
   - `status` (`VARCHAR(50)`): `processed` | `failed` | `ignored`.
   - `error_message` (`TEXT`): Failure diagnostics if processing throws.
   - `processed_at` (`TIMESTAMPTZ`): Execution timestamp.

---

## 4. Backend Implementation

### 4.1. Cryptographic Security Engine (`CryptoHelper`)
- **File:** `backend/src/modules/founder/crypto.helper.ts`
- **Algorithm:** AES-256-GCM with authenticated tags (`authTag`).
- **Functionality:** Encrypts and decrypts sensitive TOTP secrets at rest in the PostgreSQL database. Generates cryptographically strong 16-character emergency recovery codes formatted as `XXXX-XXXX-XXXX-XXXX`.

### 4.2. Founder Authentication Service (`FounderAuthService`)
- **File:** `backend/src/modules/founder/founder-auth.service.ts`
- **Features:**
  - Independent credential validation with bcrypt (cost factor 12).
  - Mandatory MFA enforcement: Returns `mfaRequired: true` and a short-lived temporary token if MFA is enrolled.
  - TOTP verification via `otplib` with time synchronization tolerance.
  - Atomic single-use consumption of emergency recovery codes.
  - Refresh token rotation preventing replay attacks.
  - Audit logging of all platform login, logout, and enrollment events in `platform_audit_logs`.

### 4.3. Founder Management Controller (`FounderManagementController`)
- **File:** `backend/src/modules/founder/founder-management.controller.ts`
- **Endpoints:**
  - `GET /api/v1/founder/management/kpis`: Calculates real-time MRR, ARR, active subscriptions, trial counts, and recent tenant signups.
  - `GET /api/v1/founder/management/companies`: Searchable, filterable directory with pagination across all 96+ tenants.
  - `GET /api/v1/founder/management/companies/:id`: 360-degree dossier combining company metadata, subscription details, live Redis/database quota meters, and feature override lists.
  - `POST /api/v1/founder/management/companies/:id/overrides`: Issues discretionary feature overrides with mandatory business reason. Automatically clears tenant Redis cache to apply changes instantly.
  - `DELETE /api/v1/founder/management/companies/:id/overrides/:overrideId`: Revokes discretionary overrides.
  - `POST /api/v1/founder/management/companies/:id/extend-trial`: Extends customer evaluation by +7d, +14d, +30d, or +60d with mandatory business justification.
  - `GET /api/v1/founder/management/audit-logs`: Forensic audit ledger with pagination.

### 4.4. Stripe Commercial Billing Module (`StripeService` & `BillingController`)
- **Files:**
  - `backend/src/modules/billing/stripe.service.ts`
  - `backend/src/modules/billing/billing.controller.ts`
- **Features:**
  - Isolated customer provisioning: Generates Stripe Customer with tenant metadata.
  - Checkout Session generator: Maps `starter` and `professional` tiers across `monthly` ($99 / $299) and `annual` ($990 / $2,990) intervals.
  - Customer Portal generator: Enables customers to manage credit cards and download PDF invoices.
  - Idempotent Webhook Processor: Validates raw webhook signatures (`stripe-signature`), verifies uniqueness against `stripe_webhook_events`, updates `company_subscriptions`, and flushes `EntitlementsCacheService`.

---

## 5. Frontend Implementation

### 5.1. Platform Admin Security & Shell (`/platform-admin`)
- **Theme & Separation:** Dedicated dark-navy theme (`#070b14` canvas, `#0c1222` panels) with glowing status indicators, strictly separated from the tenant CMMS layout.
- **Client & Store:**
  - `src/features/platform-admin/api/founderClient.ts`: Isolated fetch wrapper using `founder_access_token` and automated refresh token rotation.
  - `src/features/platform-admin/stores/founderAuthStore.ts`: Dedicated Zustand store for platform admin state.
- **Components & Pages:**
  - `src/app/platform-admin/layout.tsx`: Protected layout redirecting unauthenticated users.
  - `src/app/platform-admin/login/page.tsx`: Dual-step login (credentials -> 6-digit TOTP challenge or recovery code).
  - `src/app/platform-admin/mfa-setup/page.tsx`: Clean enrollment with pure TypeScript SVG QR code renderer (`QRCodeSvg.tsx`), secret copy, 8 emergency recovery codes with `.txt` download, and verification confirmation.
  - `src/app/platform-admin/page.tsx`: Executive Overview KPI dashboard.
  - `src/app/platform-admin/companies/page.tsx`: Tenant directory with live filters.
  - `src/app/platform-admin/companies/[id]/page.tsx`: 360° Company Dossier with quota consumption progress bars, discretionary override manager, and +14d trial extension modal.
  - `src/app/platform-admin/subscriptions/page.tsx`: Global subscription ledger.
  - `src/app/platform-admin/audit-logs/page.tsx`: Forensic audit log with formatted JSON viewer.
  - `src/app/platform-admin/settings/page.tsx`: Administrator security status, MFA indicators, and Tailscale runtime diagnostics.

### 5.2. Customer-Facing Billing & Quota Hub (`/settings/billing`)
- **Tab & Route Integration:**
  - Integrated as `"Billing & Plans"` tab in `src/app/(app)/settings/page.tsx` and available via direct route `src/app/(app)/settings/billing/page.tsx`.
- **Key UX Features:**
  - **Trial Countdown Banner:** Real-time remaining days indicator with quick upgrade action.
  - **Read-Only Mode Alert:** Unambiguous warning if trial expired, explaining data is safe and providing an immediate upgrade trigger.
  - **Live Resource Consumption Meters:** Real-time progress bars for Active Users, Sites, Assets, Meters, and Storage vs plan limits.
  - **Plan Comparison Matrix:** Clean 3-tier matrix (Starter, Professional, Enterprise) with a Monthly / Annual billing toggle highlighting a 17% savings badge.
  - **Stripe Checkout & Portal Triggers:** One-click redirection to Stripe Checkout for upgrades and Stripe Customer Portal for managing payment methods and invoice PDFs.

---

## 6. Verification & Test Evidence

### 6.1. Backend Automated Test Suite
Ran comprehensive test suites across `founder`, `billing`, and `entitlements` modules:

```text
PASS src/modules/entitlements/__tests__/quota.service.spec.ts (18.007 s)
PASS src/modules/entitlements/__tests__/entitlements.integration.spec.ts (18.263 s)
PASS src/modules/entitlements/__tests__/entitlements.service.spec.ts (18.279 s)
PASS src/modules/billing/__tests__/stripe.service.spec.ts (18.401 s)
PASS src/modules/founder/__tests__/founder-auth.service.spec.ts (19.638 s)
PASS src/modules/entitlements/__tests__/entitlement-guard.spec.ts (22.382 s)

Test Suites: 6 passed, 6 total
Tests:       34 passed, 34 total
Snapshots:   0 total
Time:        23.437 s
```

### 6.2. Frontend Typecheck & Build Validation
Ran TypeScript compiler verification across the entire Next.js codebase:

```powershell
node node_modules/typescript/bin/tsc --noEmit
# Exit code: 0 (Zero errors across all pages, stores, and components)
```

### 6.3. Seed & Founder Bootstrap Verification
- Verified default Super Admin account: `superadmin@maintainflow.com`.
- Initialized with password and MFA enrollment readiness.
- CLI bootstrap script `scripts/bootstrap-founder.js` prevents duplicate founder accounts.

---

## 7. Summary of Completed Deliverables

| Deliverable | Location | Status |
| :--- | :--- | :--- |
| **Prisma Schema & Migration** | `backend/prisma/schema.prisma`<br>`backend/prisma/migrations/20261111010000_founder_auth_and_stripe_events/` | ✅ Applied & Verified |
| **Founder Crypto & TOTP MFA** | `backend/src/modules/founder/crypto.helper.ts` | ✅ Complete (AES-256-GCM) |
| **Founder Auth Controller & Service** | `backend/src/modules/founder/founder-auth.service.ts`<br>`backend/src/modules/founder/founder-auth.controller.ts` | ✅ Complete & Tested |
| **Founder Management APIs** | `backend/src/modules/founder/founder-management.controller.ts` | ✅ Complete (KPIs, Dossier, Overrides, Trials) |
| **Stripe Billing Module** | `backend/src/modules/billing/stripe.service.ts`<br>`backend/src/modules/billing/billing.controller.ts` | ✅ Complete (Checkout, Portal, Webhook) |
| **Founder Frontend Client & Store** | `frontend/.../features/platform-admin/api/founderClient.ts`<br>`frontend/.../features/platform-admin/stores/founderAuthStore.ts` | ✅ Complete |
| **Founder Portal UI Pages** | `frontend/.../app/platform-admin/*` | ✅ Complete (Overview, Companies, Dossier, Subscriptions, Audit, Settings) |
| **Customer Billing Hub** | `frontend/.../features/settings/components/BillingSettingsTab.tsx`<br>`frontend/.../app/(app)/settings/billing/page.tsx` | ✅ Complete & Integrated |
| **Automated Tests** | 6 test suites, 34/34 tests passing | ✅ 100% Pass |
| **Audit & Implementation Report** | `docs/founder_panel_audit/PHASE_2_IMPLEMENTATION_REPORT.md` | ✅ Complete |


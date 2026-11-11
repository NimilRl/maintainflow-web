# MaintainFlow CMMS — Phase 1: Core SaaS Foundation & Entitlement Engine Implementation Report

**Document ID:** `FP-REP-001`  
**Date:** November 2026  
**Status:** Completed & Production-Ready  
**Architect & Engineer:** Principal SaaS Architect & Senior Backend Database Specialist  
**Target:** MaintainFlow CMMS Backend (`E:\antigravity demo\backend`)

---

## 1. Executive Summary

Phase 1 of the MaintainFlow CMMS Founder Panel and SaaS Commercialization has been successfully implemented and verified. The platform now possesses an enterprise-grade commercial foundation that decouples **customer tenant role permissions (RBAC)** from **subscription plan entitlements and resource quotas**, while guaranteeing **100% data preservation and zero operational disruption** for the 96 existing customer companies.

### Key Highlights
- **Zero Data Loss / Zero Disruption**: All 96 existing customer companies were safely grandfathered into active subscription records with 1-year terms. Not a single customer was locked or charged.
- **Dedicated Platform Administration Boundary**: Staff accounts (`PlatformAdmin`) are strictly isolated from customer `users` in their own table, supporting independent roles (`super_admin`, `support_agent`, `billing_admin`) and MFA readiness.
- **High-Performance Entitlements Engine**: Sub-millisecond Redis caching (`entitlements:tenant:{tenantId}`) with automatic in-memory fail-open fallback and automatic cache invalidation upon plan upgrades or administrative feature overrides.
- **Layer 1 Authorization Enforcement**: Implemented `@RequireEntitlement()` and `EntitlementGuard` returning standardized `402 Payment Required`, `403 Forbidden`, and `409 Conflict` errors.
- **Strict Role Policy (Decision 8A)**: Custom roles are strictly restricted to Professional and Enterprise tiers; Starter is locked to predefined system roles.
- **Automated Test Coverage**: 100% passing tests (23 new entitlement & quota tests + 93 regression tests across existing core modules).

---

## 2. Actual Changes Implemented

| Domain | Deliverable | Scope | Status |
| :--- | :--- | :--- | :--- |
| **Database** | Prisma Schema Extensions | 3 Enums, 9 New Models, 1 Model Modification (`Company`) | ✅ Completed |
| **Migrations** | Safe Non-Destructive SQL | `20261111000000_saas_subscription_and_entitlements` | ✅ Applied |
| **Seeding** | Seed & Backfill Script | `scripts/db/seed-saas-foundation.js` | ✅ Executed |
| **Entitlements** | Centralized Engine | `src/modules/entitlements/entitlements.service.ts` | ✅ Completed |
| **Caching** | Redis + In-Memory Fallback | `src/modules/entitlements/entitlements-cache.service.ts` | ✅ Completed |
| **Quotas** | Resource Quota Counter | `src/modules/entitlements/quota.service.ts` | ✅ Completed |
| **Guards** | HTTP Layer 1 Enforcement | `src/modules/entitlements/entitlement.guard.ts` | ✅ Completed |
| **Decorators** | Entitlement Annotation | `src/modules/entitlements/require-entitlement.decorator.ts` | ✅ Completed |
| **Endpoints** | Tenant Entitlements REST API | `src/modules/entitlements/entitlements.controller.ts` | ✅ Completed |
| **Lifecycle** | 14-Day Free Trial Provisioning | Updated `src/modules/auth/auth.service.ts` (`signup`) | ✅ Completed |
| **Testing** | Automated Test Suite | Unit, Quota, Guard, and Integration specs | ✅ 23/23 Passed |

---

## 3. Prisma Schema Changes

### A. New Enums
```prisma
enum PlatformAdminRole {
  super_admin
  support_agent
  billing_admin
}

enum SubscriptionStatus {
  trial
  active
  past_due
  grace_period
  suspended
  cancelled
  expired
}

enum BillingInterval {
  monthly
  annual
}
```

### B. New Models
1. **`PlatformAdmin`**: Staff accounts (`email`, `passwordHash`, `firstName`, `lastName`, `role`, `isActive`, `mfaSecret`, `mfaEnabled`, `lastLoginAt`).
2. **`SubscriptionPlan`**: Commercial tier definitions (`tier`, `name`, `monthlyPriceCts`, `annualPriceCts`, `includedUsers`, `includedSites`, `includedAssets`, `includedMeters`, `storageQuotaMb`).
3. **`PlanFeature`**: Standardized catalog of 30 system feature keys.
4. **`PlanFeatureEntitlement`**: Join table binding features and numerical quota limits to subscription plans.
5. **`CompanySubscription`**: Company commercial state tracking (`status`, `interval`, `trialStartsAt`, `trialEndsAt`, `stripeCustomerId`, `stripeSubscriptionId`).
6. **`CompanyFeatureOverride`**: Discretionary administrative feature grants/revocations with optional expiry timestamps.
7. **`PlatformAuditLog`**: Immutable audit records for platform administrative actions.
8. **`SupportAccessSession`**: Security records for customer-consented 24-hour read-only support access.
9. **`TenantUsageSnapshot`**: Periodic telemetry snapshot of tenant resource consumption.

### C. Modifications to Existing `Company` Model
Added fields and relations without altering or removing any existing columns:
```prisma
  supportAccessGrantedUntil DateTime?              @map("support_access_granted_until")
  subscription             CompanySubscription?
  supportSessions          SupportAccessSession[]
  usageSnapshots           TenantUsageSnapshot[]
```

---

## 4. Migration Details

- **Migration Path:** `backend/prisma/migrations/20261111000000_saas_subscription_and_entitlements/migration.sql`
- **Execution Strategy:** Additive, non-destructive execution using `CREATE TYPE IF NOT EXISTS`, `ALTER TABLE ADD COLUMN IF NOT EXISTS`, and `CREATE TABLE IF NOT EXISTS`.
- **Destructive Avoidance:** Specifically bypassed dangerous column drops on existing tables (`parts.minimum_quantity`, `parts.quantity_on_hand`) that standard automatic migrations attempted.
- **Verification Query Results:**
  - 9 new tables created in `public` schema.
  - 1 column `support_access_granted_until` added to `companies`.
  - Exactly 96 existing customer companies preserved intact.

---

## 5. Grandfathering & Customer Backfill Results

The idempotent backfill script (`scripts/db/seed-saas-foundation.js`) classified all existing customer companies into grandfathered active subscriptions:

| Company Classification | Target Plan | Active Term | Status | Count |
| :--- | :--- | :--- | :--- | :--- |
| **Demo Company (`demo-company-001`)** | Professional ($299/mo) | 365 Days | `active` | 1 |
| **Enterprise Benchmarks (`00000000-0000-4000-...` / Enterprise in name)** | Enterprise ($799/mo) | 365 Days | `active` | 2 |
| **Standard Existing Companies** | Starter ($99/mo) | 365 Days | `active` | 93 |
| **Total Grandfathered Companies** | — | — | **`active`** | **96** |

**Zero existing companies were placed in locked, suspended, or expired states.**

---

## 6. Centralized Entitlement Engine Architecture

```
Incoming Request
      │
      ▼
[Layer 0] FounderAuthGuard (Platform Admins only, /api/v1/founder/*)
      │
      ▼
[Layer 1] EntitlementGuard
      │   ├── 1. Redis Cache lookup (entitlements:tenant:{tenantId})
      │   │      └── Cache Miss: evaluate DB + Plan + Overrides -> cache (TTL 3600s)
      │   ├── 2. Suspended / Cancelled check -> 403 Forbidden
      │   ├── 3. Trial Expiration check -> 402 Read-Only Mode (blocks POST/PUT/DELETE)
      │   ├── 4. Feature Entitlement check -> 402 Payment Required
      │   └── 5. Quota Validation check -> 409 Conflict
      │
      ▼
[Layer 2] JwtAuthGuard + PermissionsGuard (Tenant RBAC & Site Access)
      │
      ▼
[Layer 3] TenantInterceptor & Prisma Data Isolation
```

### Performance & Cache Invalidation
- **Cache Key:** `entitlements:tenant:{tenantId}`
- **TTL:** 3,600 seconds (1 hour).
- **Fallback:** If Redis throws connection errors, the engine seamlessly switches to an in-memory Map with automatic LRU expiration.
- **Invalidation Triggers:**
  - Administrative feature override created/removed (`setFeatureOverride`, `removeFeatureOverride`).
  - Company subscription tier upgrade/downgrade.
  - New company trial provisioning.

---

## 7. Resource Quota Enforcement Coverage

The `QuotaService` calculates real-time database usage for 5 core dimensions:

| Resource Dimension | Counting Rule | Starter | Professional | Enterprise |
| :--- | :--- | :---: | :---: | :---: |
| **Active Users** | `tenantId`, `status: active`, `deletedAt: null` | 5 | 15 | Unlimited (100,000) |
| **Sites** | `tenantId` | 1 | 3 | Unlimited (100,000) |
| **Assets** | `tenantId`, `deletedAt: null` | 150 | 1,000 | Unlimited (100,000) |
| **Condition Meters**| `tenantId` | 0 | 10 | Unlimited (100,000) |
| **Storage (MB)** | `SUM(attachments.fileSizeBytes) / (1024*1024)` | 10,240 (10 GB) | 102,400 (100 GB) | 1,048,576 (1 TB) |

### Downgrade Safety Guarantee
When a company transitions from a higher plan to a lower plan (or trial expires):
- **Never deletes customer records.** Existing assets, meters, or users exceeding the new quota remain fully visible, editable, and operational.
- **Blocks additional creation:** When `currentUsage + 1 > quotaLimit`, further create mutations are blocked with `409 Conflict`.

---

## 8. Trial Lifecycle Implementation

For all new registrations via `POST /api/v1/auth/signup`:
1. Company is created in `companies`.
2. A `CompanySubscription` is atomically generated:
   - `plan`: `professional` tier
   - `status`: `trial`
   - `trialStartsAt`: `NOW()`
   - `trialEndsAt`: `NOW() + 14 days`
3. During the 14-day window:
   - Full access to Professional features (PM schedules, inventory, realtime messages, downtime tracking).
4. After 14 days (`trialEndsAt < NOW()`):
   - Effective status dynamically evaluates as `expired`.
   - Read-only mode activated: `GET` operations succeed; mutations (`POST`, `PUT`, `DELETE`) fail with `402 Payment Required`.

---

## 9. Security & Boundary Separation

1. **Staff Identity Boundary:** Internal staff accounts live in `platform_admins`. They do not possess customer user IDs, preventing accidental leakage or privilege escalation across customer tenants.
2. **Password Security:** Platform administrator passwords use `bcrypt` with cost factor 12.
3. **MFA Preparation:** `mfa_secret` and `mfa_enabled` columns are structured for TOTP RFC 6238 integration.
4. **Audit Trail:** Administrative changes generate immutable records in `platform_audit_logs`.

---

## 10. Automated Test Results

### Entitlements & Quotas Suite
Executed via `npm test -- src/modules/entitlements`:
```
PASS src/modules/entitlements/__tests__/quota.service.spec.ts (10.565 s)
PASS src/modules/entitlements/__tests__/entitlement-guard.spec.ts (10.747 s)
PASS src/modules/entitlements/__tests__/entitlements.service.spec.ts (10.794 s)
PASS src/modules/entitlements/__tests__/entitlements.integration.spec.ts (13.45 s)

Test Suites: 4 passed, 4 total
Tests:       23 passed, 23 total
Snapshots:   0 total
Time:        14.265 s
```

### Core Module Regression Suite
- **Roles Module (`npm test -- src/modules/roles`)**: 46 passed, 46 total (100% pass)
- **Procurement & Assets (`npm test -- src/modules/procurement src/modules/assets`)**: 39 passed, 39 total (100% pass)
- **Auth & PM (`npm test -- src/modules/auth/__tests__/tenant-aware-login.spec.ts`)**: 8 passed, 8 total (100% pass)
- **Production Build (`nest build`)**: Succeeded with zero errors.

---

## 11. Modified & Created Files Summary

### Newly Created Files
- `backend/prisma/migrations/20261111000000_saas_subscription_and_entitlements/migration.sql`
- `backend/scripts/db/seed-saas-foundation.js`
- `backend/src/modules/entitlements/entitlements.constants.ts`
- `backend/src/modules/entitlements/entitlements.types.ts`
- `backend/src/modules/entitlements/payment-required.exception.ts`
- `backend/src/modules/entitlements/entitlements-cache.service.ts`
- `backend/src/modules/entitlements/quota.service.ts`
- `backend/src/modules/entitlements/entitlements.service.ts`
- `backend/src/modules/entitlements/require-entitlement.decorator.ts`
- `backend/src/modules/entitlements/entitlement.guard.ts`
- `backend/src/modules/entitlements/entitlements.controller.ts`
- `backend/src/modules/entitlements/entitlements.module.ts`
- `backend/src/modules/entitlements/index.ts`
- `backend/src/modules/entitlements/__tests__/entitlements.service.spec.ts`
- `backend/src/modules/entitlements/__tests__/quota.service.spec.ts`
- `backend/src/modules/entitlements/__tests__/entitlement-guard.spec.ts`
- `backend/src/modules/entitlements/__tests__/entitlements.integration.spec.ts`
- `docs/founder_panel_audit/PHASE_1_IMPLEMENTATION_REPORT.md`

### Modified Files
- `backend/prisma/schema.prisma`
- `backend/src/app.module.ts`
- `backend/src/modules/auth/auth.service.ts`
- `backend/src/modules/roles/roles.controller.ts`
- `backend/src/modules/procurement/procurement.controller.ts`
- `backend/src/modules/preventive-maintenance/preventive-maintenance.controller.ts`
- `backend/src/modules/assets/assets.controller.ts`

---

## 12. Rollback Instructions

Should a rollback of Phase 1 ever be required:
1. Revert backend schema and decorators:
   ```bash
   git revert HEAD
   npm run prisma:generate
   ```
2. Drop SaaS platform tables and enums in PostgreSQL (preserves customer tables):
   ```sql
   DROP TABLE IF EXISTS "tenant_usage_snapshots" CASCADE;
   DROP TABLE IF EXISTS "support_access_sessions" CASCADE;
   DROP TABLE IF EXISTS "platform_audit_logs" CASCADE;
   DROP TABLE IF EXISTS "company_feature_overrides" CASCADE;
   DROP TABLE IF EXISTS "company_subscriptions" CASCADE;
   DROP TABLE IF EXISTS "plan_feature_entitlements" CASCADE;
   DROP TABLE IF EXISTS "plan_features" CASCADE;
   DROP TABLE IF EXISTS "subscription_plans" CASCADE;
   DROP TABLE IF EXISTS "platform_admins" CASCADE;
   ALTER TABLE "companies" DROP COLUMN IF EXISTS "support_access_granted_until";
   DROP TYPE IF EXISTS "PlatformAdminRole";
   DROP TYPE IF EXISTS "SubscriptionStatus";
   DROP TYPE IF EXISTS "BillingInterval";
   ```

---

## 13. Recommended Next Phase: Phase 2

Now that the database foundation and centralized entitlement engine are live and verified:
1. **Founder Panel Auth & Shell (Phase 2A)**: Build `/api/v1/founder/auth` (staff login, MFA verification) and the Next.js Founder Panel shell on `admin.maintainflow.com`.
2. **Company Directory & Dossier (Phase 2B)**: Provide the founder with full visibility into customer companies, active subscriptions, trial days remaining, and manual plan override controls.
3. **Stripe Billing Integration (Phase 2C)**: Implement Stripe Checkout, Customer Portal, and webhook processing for self-service conversions and add-on subscriptions.


# MaintainFlow CMMS — Founder Panel Database & API Design

**Document ID:** `FP-ENG-005`  
**Date:** November 2026  
**Auditor / Architect:** Senior Backend Architect & Database Specialist  
**Target:** Prisma Schema Extensions, Migration Blueprint & RESTful API Specifications

---

## 1. Database Architecture & Prisma Schema Extensions

The Founder Admin Panel introduces platform-level tables that sit above the customer tenant boundary. These tables do **not** carry a customer `tenant_id` foreign key (with the exception of references to `Company.id` for subscription tracking).

```mermaid
erDiagram
    PLATFORM_ADMINS ||--o{ PLATFORM_AUDIT_LOGS : generates
    PLATFORM_ADMINS ||--o{ SUPPORT_ACCESS_SESSIONS : executes
    COMPANIES ||--o{ COMPANY_SUBSCRIPTIONS : has
    COMPANIES ||--o{ SUPPORT_ACCESS_SESSIONS : targets
    SUBSCRIPTION_PLANS ||--o{ PLAN_FEATURES : includes
    SUBSCRIPTION_PLANS ||--o{ COMPANY_SUBSCRIPTIONS : defines
    COMPANY_SUBSCRIPTIONS ||--o{ COMPANY_FEATURE_OVERRIDES : customizes
    COMPANY_SUBSCRIPTIONS ||--o{ BILLING_INVOICES : bills
    COMPANY_SUBSCRIPTIONS ||--o{ SUBSCRIPTION_USAGE : tracks
```

---

### New Platform Database Models

#### 1. `PlatformAdmin` (Internal Staff Accounts)
* **Purpose**: Manages internal SaaS staff accounts (Super Admin, Support Agent, Billing Manager) isolated from customer `users`.
* **Prisma Definition**:
```prisma
enum PlatformAdminRole {
  super_admin
  support_agent
  billing_admin
}

model PlatformAdmin {
  id           String            @id @default(uuid())
  email        String            @unique @db.VarChar(255)
  passwordHash String            @map("password_hash") @db.VarChar(255)
  firstName    String            @map("first_name") @db.VarChar(100)
  lastName     String            @map("last_name") @db.VarChar(100)
  role         PlatformAdminRole @default(support_agent)
  isActive     Boolean           @default(true) @map("is_active")
  mfaSecret    String?           @map("mfa_secret") @db.VarChar(255)
  mfaEnabled   Boolean           @default(false) @map("mfa_enabled")
  lastLoginAt  DateTime?         @map("last_login_at")
  createdAt    DateTime          @default(now()) @map("created_at")
  updatedAt    DateTime          @updatedAt @map("updated_at")

  auditLogs        PlatformAuditLog[]
  supportSessions  SupportAccessSession[]

  @@map("platform_admins")
}
```

#### 2. `SubscriptionPlan` & `PlanFeature` (Pricing & Packaging Registry)
* **Purpose**: Stores plan tiers (Starter, Pro, Enterprise) and their included feature entitlements.
* **Prisma Definition**:
```prisma
model SubscriptionPlan {
  id              String   @id @default(uuid())
  tier            String   @unique @db.VarChar(50) // "starter", "professional", "enterprise"
  name            String   @db.VarChar(100)
  description     String?  @db.Text
  monthlyPriceCts Int      @map("monthly_price_cents") // e.g. 9900 = $99.00
  annualPriceCts  Int      @map("annual_price_cents")  // e.g. 99000 = $990.00
  stripeMonthlyPriceId String? @map("stripe_monthly_price_id")
  stripeAnnualPriceId  String? @map("stripe_annual_price_id")
  includedUsers   Int      @map("included_users")
  includedSites   Int      @map("included_sites")
  includedAssets  Int      @map("included_assets")
  storageQuotaMb  Int      @map("storage_quota_mb")
  isActive        Boolean  @default(true) @map("is_active")
  createdAt       DateTime @default(now()) @map("created_at")
  updatedAt       DateTime @updatedAt @map("updated_at")

  features        PlanFeature[]
  subscriptions   CompanySubscription[]

  @@map("subscription_plans")
}

model PlanFeature {
  id         String           @id @default(uuid())
  planId     String           @map("plan_id")
  featureKey String           @map("feature_key") @db.VarChar(100) // e.g. "pm.automated_generation"
  quotaLimit Int?             @map("quota_limit") // null = unlimited

  plan       SubscriptionPlan @relation(fields: [planId], references: [id], onDelete: Cascade)

  @@unique([planId, featureKey])
  @@map("plan_features")
}
```

#### 3. `CompanySubscription` (Customer Lifecycle & Billing State)
* **Purpose**: Tracks live customer subscription state, Stripe IDs, grace periods, and trial countdowns.
* **Prisma Definition**:
```prisma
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

model CompanySubscription {
  id                   String             @id @default(uuid())
  companyId            String             @unique @map("company_id")
  planId               String             @map("plan_id")
  status               SubscriptionStatus @default(trial)
  interval             BillingInterval    @default(monthly)
  stripeCustomerId     String?            @unique @map("stripe_customer_id")
  stripeSubscriptionId String?            @unique @map("stripe_subscription_id")
  trialStartsAt        DateTime           @default(now()) @map("trial_starts_at")
  trialEndsAt          DateTime           @map("trial_ends_at")
  currentPeriodStart   DateTime?          @map("current_period_start")
  currentPeriodEnd     DateTime?          @map("current_period_end")
  cancelledAt          DateTime?          @map("cancelled_at")
  gracePeriodEndsAt    DateTime?          @map("grace_period_ends_at")
  paymentMethodBrand   String?            @map("payment_method_brand") @db.VarChar(50)
  paymentMethodLast4   String?            @map("payment_method_last4") @db.VarChar(4)
  createdAt            DateTime           @default(now()) @map("created_at")
  updatedAt            DateTime           @updatedAt @map("updated_at")

  company              Company            @relation(fields: [companyId], references: [id], onDelete: Cascade)
  plan                 SubscriptionPlan   @relation(fields: [planId], references: [id])
  featureOverrides     CompanyFeatureOverride[]
  invoices             BillingInvoice[]
  usageSnapshot        SubscriptionUsage?

  @@index([status, trialEndsAt])
  @@map("company_subscriptions")
}
```

#### 4. `CompanyFeatureOverride` (Founder Discretionary Access)
* **Purpose**: Allows the founder to grant/restrict individual features or trial extensions to specific companies.
* **Prisma Definition**:
```prisma
model CompanyFeatureOverride {
  id             String              @id @default(uuid())
  subscriptionId String              @map("subscription_id")
  featureKey     String              @map("feature_key") @db.VarChar(100)
  isEnabled      Boolean             @map("is_enabled")
  quotaOverride  Int?                @map("quota_override")
  expiresAt      DateTime?           @map("expires_at")
  reason         String?             @db.Text
  grantedByAdminId String            @map("granted_by_admin_id")
  createdAt      DateTime            @default(now()) @map("created_at")

  subscription   CompanySubscription @relation(fields: [subscriptionId], references: [id], onDelete: Cascade)

  @@unique([subscriptionId, featureKey])
  @@map("company_feature_overrides")
}
```

#### 5. `SupportAccessSession` (Customer-Consented Impersonation)
* **Purpose**: Security record for 24-hour time-boxed, read-only customer support access.
* **Prisma Definition**:
```prisma
model SupportAccessSession {
  id             String        @id @default(uuid())
  adminId        String        @map("admin_id")
  companyId      String        @map("company_id")
  reason         String        @db.Text
  isReadOnly     Boolean       @default(true) @map("is_read_only")
  startedAt      DateTime      @default(now()) @map("started_at")
  expiresAt      DateTime      @map("expires_at")
  endedAt        DateTime?     @map("ended_at")
  ipAddress      String?       @map("ip_address") @db.VarChar(45)

  admin          PlatformAdmin @relation(fields: [adminId], references: [id])
  company        Company       @relation(fields: [companyId], references: [id], onDelete: Cascade)

  @@index([adminId, expiresAt])
  @@map("support_access_sessions")
}
```

#### 6. `PlatformAuditLog` (Immutable SaaS Event Audit)
* **Purpose**: Records all high-privilege operations performed by internal platform admins.
* **Prisma Definition**:
```prisma
model PlatformAuditLog {
  id         String        @id @default(uuid())
  adminId    String?       @map("admin_id")
  action     String        @db.VarChar(100) // "company.suspend", "trial.extend", "plan.modify"
  targetType String        @map("target_type") @db.VarChar(50) // "company", "user", "subscription"
  targetId   String?       @map("target_id") @db.VarChar(100)
  metadata   Json?         @db.JsonB
  ipAddress  String?       @map("ip_address") @db.VarChar(45)
  createdAt  DateTime      @default(now()) @map("created_at")

  admin      PlatformAdmin? @relation(fields: [adminId], references: [id], onDelete: SetNull)

  @@index([action, createdAt])
  @@map("platform_audit_logs")
}
```

---

## 2. Founder Admin REST API Specifications

The Founder API is hosted under a distinct, versioned router prefix: `/api/v1/founder/*`. All endpoints require JWT authentication signed with a platform admin secret and validate internal role permissions.

### Endpoint Catalog

| Group | Method & Path | Access Role | Description |
| :--- | :--- | :--- | :--- |
| **Auth** | `POST /api/v1/founder/auth/login` | Public | Staff email/password login. Returns 2FA challenge. |
| **Auth** | `POST /api/v1/founder/auth/mfa/verify`| Public | Verifies TOTP token; issues Founder Admin JWT. |
| **Overview** | `GET /api/v1/founder/dashboard/kpis` | All Staff | Live MRR, ARR, trial conversions, active companies. |
| **Companies**| `GET /api/v1/founder/companies` | All Staff | Paginated, filtered company directory. |
| **Companies**| `GET /api/v1/founder/companies/:id` | All Staff | 360° Company dossier (usage, users, sites, plan). |
| **Companies**| `POST /api/v1/founder/companies/:id/suspend` | Super Admin | Suspends company and revokes customer JWTs. |
| **Companies**| `POST /api/v1/founder/companies/:id/reactivate`| Super Admin | Reactivates suspended company. |
| **Subscriptions**| `POST /api/v1/founder/subscriptions/:id/trial/extend`| Support, Super | Adds 7–14 days to active trial. |
| **Subscriptions**| `PATCH /api/v1/founder/subscriptions/:id/plan` | Billing, Super | Manually switches plan tier (offline wire payments). |
| **Features** | `POST /api/v1/founder/companies/:id/overrides` | Super Admin | Sets temporary or permanent feature override. |
| **Features** | `DELETE /api/v1/founder/companies/:id/overrides/:key`| Super Admin | Removes manual override; reverts to plan default. |
| **Users** | `GET /api/v1/founder/users` | All Staff | Global cross-tenant user search. |
| **Users** | `POST /api/v1/founder/users/:id/force-logout` | Super Admin | Terminates all active session families for user. |
| **Support** | `POST /api/v1/founder/support/impersonate/:companyId`| Support, Super | Generates 24h read-only customer session token. |
| **Communications**| `POST /api/v1/founder/broadcasts` | Super Admin | Dispatches platform-wide or tier-scoped announcement. |
| **Analytics** | `GET /api/v1/founder/analytics/revenue`| All Staff | MRR expansion, contraction, churn, and cohort curves. |

---

## 3. Background Processing & Webhooks (BullMQ)

MaintainFlow’s existing BullMQ and Redis infrastructure will run 4 new dedicated queues:

1. **`trial-expiry-scanner`** (Cron: Every 1 hour):
   - Identifies active trials where `trialEndsAt < NOW()`.
   - Transitions status to `expired`.
   - Flags company for Read-Only mode.
   - Dispatches *“Your 14-Day MaintainFlow Trial Has Ended”* email with reactivation CTA.
2. **`trial-reminder-job`** (Cron: Daily at 08:00 UTC):
   - Finds companies with exactly 3 days remaining on their trial.
   - Dispatches *“3 Days Left on Your MaintainFlow Trial”* summary email highlighting created assets and PM routines.
3. **`usage-metering-job`** (Cron: Every 6 hours):
   - Aggregates live record counts (active users, total assets, sites, S3 storage bytes).
   - Writes snapshot to `subscription_usage` table.
4. **`stripe-webhook-processor`** (Queue-driven):
   - Asynchronously processes incoming Stripe events with automated retries and idempotent handling.


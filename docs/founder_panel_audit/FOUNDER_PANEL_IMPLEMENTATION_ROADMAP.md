# MaintainFlow CMMS — Founder Admin Panel Implementation Roadmap

**Document ID:** `FP-ROADMAP-006`  
**Date:** November 2026  
**Auditor / Architect:** Senior SaaS Architect & Technical Project Director  
**Target:** 10-Sprint Phased Delivery Schedule, Risk Assessment & QA Framework

---

## 1. Master Delivery Roadmap Overview

To maintain product velocity and protect existing customer operations, implementation is divided into **5 sequential phases**. Each phase delivers standalone, verifiable value with zero breaking changes to existing tenant workflows.

```mermaid
gantt
    title MaintainFlow Founder Panel & Billing Delivery
    dateFormat  YYYY-MM-DD
    section Phase 1: Core Foundation
    Prisma Schema & Entitlements Engine       :p1, 2026-11-15, 14d
    section Phase 2: Commercial Billing
    Stripe Billing & Subscription Webhooks    :p2, after p1, 14d
    section Phase 3: Founder APIs
    Platform Admin Auth & Management APIs     :p3, after p2, 14d
    section Phase 4: Founder Web UI
    Next.js Founder Dashboard (admin domain)  :p4, after p3, 14d
    section Phase 5: Operations & Launch
    Support Impersonation, Broadcasts & GA   :p5, after p4, 14d
```

---

## 2. Phase-by-Phase Execution Plan

### Phase 1: Platform Database & Entitlements Foundation (Sprints 1–2)
* **Goal**: Establish the commercial entitlement layer without modifying existing customer data.
* **Key Tasks**:
  1. Add new platform tables (`platform_admins`, `subscription_plans`, `plan_features`, `company_subscriptions`, `company_feature_overrides`) via non-destructive Prisma migration.
  2. Implement `EntitlementsService` with Redis caching (`entitlements:tenant:{id}`).
  3. Create `@RequireEntitlement(key)` decorator and `EntitlementGuard`.
  4. Write migration seed to backfill existing companies into `CompanySubscription` records (defaults to 14-day trial or active Starter/Pro).
* **Deliverable Verification**: Unit tests verify that calling an enterprise endpoint (e.g. `POST /api/v1/procurement/purchase-orders`) fails with `402 Payment Required` when a company is on Starter, and succeeds when on Enterprise.

---

### Phase 2: Stripe Billing Integration & Subscription Lifecycle (Sprints 3–4)
* **Goal**: Connect real commercial payment processing and automate trial expirations.
* **Key Tasks**:
  1. Install `@stripe/stripe-node` SDK in backend and configure webhook signature verification.
  2. Create Stripe products and pricing plans in Stripe Dashboard matching `$99/mo`, `$990/yr`, `$299/mo`, `$2,990/yr`, plus add-on items.
  3. Implement `StripeWebhookController` handling:
     - `checkout.session.completed`
     - `customer.subscription.updated`
     - `customer.subscription.deleted`
     - `invoice.payment_succeeded`
     - `invoice.payment_failed`
  4. Build BullMQ background jobs: `trial-expiry-scanner` (hourly) and `trial-reminder-job` (daily).
  5. Build customer-facing billing settings page in `maintainflow-web` (`/settings/billing`) with Stripe Customer Portal redirect.
* **Deliverable Verification**: Complete test checkout with Stripe test card (`4242...`), verify webhook updates `company_subscriptions` in PostgreSQL in $< 500\text{ms}$, and confirms Pro features unlock immediately.

---

### Phase 3: Founder Platform Backend APIs (Sprints 5–6)
* **Goal**: Provide the REST API layer for SaaS platform operations.
* **Key Tasks**:
  1. Create `/api/v1/founder` module with dedicated JWT strategy and `PlatformAdminGuard`.
  2. Implement TOTP Multi-Factor Authentication (MFA) with QR code setup.
  3. Build Founder KPI aggregation service (MRR, ARR, trial conversions, active companies).
  4. Build Company Management APIs (paginated search, company dossier, suspension, reactivation, trial extension).
  5. Build Feature Override APIs (`POST /companies/:id/overrides`).
  6. Implement immutable `platform_audit_logs` interceptor.
* **Deliverable Verification**: Automated Jest integration tests for all 18 founder endpoints with role permission matrix verification (`SuperAdmin` vs `SupportAgent` vs `BillingAdmin`).

---

### Phase 4: Founder Admin Frontend Dashboard (Sprints 7–8)
* **Goal**: Build the dedicated web interface on `admin.maintainflow.com`.
* **Key Tasks**:
  1. Initialize dedicated App Router layout shell (`admin.maintainflow.com` or isolated `/founder` route).
  2. Build Founder Dashboard overview (MRR card, trial radar, revenue charts via Recharts).
  3. Build Company Management interface:
     - Searchable directory with status badges.
     - Company 360° Dossier with live resource usage gauges.
     - Action dialogs (`[Suspend Company]`, `[Extend Trial]`, `[Change Plan]`, `[Override Feature]`).
  4. Build Global User Directory with force-logout action.
  5. Build Subscription Management & Plan Configuration views.
* **Deliverable Verification**: End-to-end Playwright tests verifying login $\rightarrow$ company search $\rightarrow$ trial extension $\rightarrow$ instant tenant cache invalidation.

---

### Phase 5: Support Impersonation, Communications & GA (Sprints 9–10)
* **Goal**: Operational tooling, secure customer diagnostics, and production launch.
* **Key Tasks**:
  1. Implement customer consent toggle in tenant settings: *"Allow Support Access (24h)"*.
  2. Build support impersonation token generator:
     - Restricts session to **Strict Read-Only Mode**.
     - Renders persistent amber warning banner in customer UI.
     - Records entry/exit in `support_access_sessions` and `platform_audit_logs`.
  3. Implement broadcast announcement messaging engine.
  4. Final security hardening: Rate limiting on founder routes, IP allowlisting configuration, penetration testing.
* **Deliverable Verification**: Live simulated support troubleshooting session; verify mutations (e.g. deleting an asset) are rejected with `403 Read-Only Support Session`.

---

## 3. Technical Risk Matrix & Mitigation Strategies

| Risk Description | Severity | Probability | Impact | Mitigation Strategy |
| :--- | :---: | :---: | :--- | :--- |
| **Accidental Customer Data Deletion during Downgrade** | **Critical** | Low | Irreversible loss of maintenance records | **Strict Architectural Rule**: Never run `DELETE` on tenant entities during downgrade. Entities remain intact in DB; the feature is simply marked read-only in UI and rejected on write endpoints. |
| **Tenant Isolation Leak via Support Impersonation** | **Critical** | Low | Cross-tenant data exposure | Support sessions use a scoped ephemeral JWT that inherits tenant ID and sets an immutable `isImpersonated: true` claim. Global interceptor blocks all mutation verbs (`POST`, `PUT`, `PATCH`, `DELETE`). |
| **Entitlement Service Latency Degradation** | **High** | Med | Slows down every API call by 50–100ms | Cache tenant entitlement sets in Redis with 1-hour TTL. Memory footprint is $< 2\text{KB}$ per tenant. Cache lookup takes $< 0.8\text{ms}$. |
| **Stripe Webhook Delivery Outage or Dropped Events** | **High** | Med | Customer pays but plan doesn't unlock | Store incoming webhooks in `webhook_outbox` immediately (HTTP 200 response), process asynchronously via BullMQ with exponential backoff retries. Provide manual *“Sync with Stripe”* button in Founder Panel. |
| **Founder Admin Account Takeover** | **Critical** | Low | Catastrophic platform compromise | Mandatory TOTP MFA on all platform admin accounts, short-lived 8-hour sessions, IP allowlist support, and zero hardcoded founder credentials. |


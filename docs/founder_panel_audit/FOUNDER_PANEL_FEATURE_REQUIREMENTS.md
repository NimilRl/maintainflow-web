# MaintainFlow CMMS — Founder Admin Panel Feature Requirements

**Document ID:** `FP-REQ-002`  
**Date:** November 2026  
**Auditor / Architect:** Senior SaaS Architect, CTO & Product Manager  
**Application Target:** SaaS Super Admin Control Center (`admin.maintainflow.com`)

---

## 1. Vision & Architecture Boundary

The **Founder Admin Panel** is an isolated, internal management platform built exclusively for the SaaS owner and internal staff (Super Admins, Support Engineers, and Billing Managers). 

### Strict Boundary Principles
1. **Isolated Subdomain & Auth**: Hosted on a dedicated domain (`admin.maintainflow.com`), entirely separate from customer tenants.
2. **Dedicated Table**: Managed by `platform_admins`, preventing any mixing of internal SaaS operators with customer tenant users (`users`).
3. **Multi-Role Internal Access**: Role-Based access control across Super Admin (full control), Support Agent (read-only diagnostics), and Billing Admin (financial operations).
4. **Mandatory MFA & Audit**: Mandatory multi-factor authentication (TOTP) and immutable audit logging for all founder operations.

---

## 2. Core Functional Modules

```mermaid
graph TD
    FA[Founder Control Center] --> DASH[1. Founder Dashboard & Business Overview]
    FA --> COMP[2. Customer & Company Management]
    FA --> SUB[3. Subscription & Trial Lifecycle Engine]
    FA --> FEAT[4. Feature Entitlements & Overrides Engine]
    FA --> USER[5. Cross-Tenant Global User Directory]
    FA --> SUPP[6. Support Center & Time-Boxed Impersonation]
    FA --> COMM[7. Platform Email & Broadcast System]
    FA --> CONF[8. Platform-Wide Configuration & Feature Flags]
    FA --> BI[9. SaaS Analytics & Unit Economics]
    FA --> AUDIT[10. Global Platform Audit Trail]
```

---

### Module 1: Founder Dashboard & Business Overview

The executive control center giving the founder instant visibility into financial health, platform growth, and operational alerts.

#### Key Performance Indicators (KPI Ribbon)
* **Monthly Recurring Revenue (MRR)**: Real-time net MRR, new MRR, expansion MRR, and churn MRR.
* **Annual Recurring Revenue (ARR)**: Run-rate projection based on current active paid subscriptions.
* **Active Customer Base**: Total registered companies, active companies, and total paid accounts.
* **14-Day Free Trials In Flight**: Active trial accounts, trials expiring within 48 hours, and 30-day trial-to-paid conversion rate.
* **Payment Health**: Real-time count and monetary sum of failed invoices, overdue accounts, and accounts in grace periods.
* **Active Global Users**: Total licensed users active across all tenants within the last 24 hours.

#### Operational Widgets
1. **Trial Conversion Pipeline**: Funnel visual tracking: Sign-up $\rightarrow$ Asset Created $\rightarrow$ First WO Completed $\rightarrow$ Paid Conversion.
2. **Expiring Trials Radar**: Table displaying companies with $\le 3$ days remaining on their 14-day trial, with direct action buttons (`[Extend Trial]`, `[Send Reminder]`, `[View Activity]`).
3. **Revenue by Tier Chart**: Donut chart visualizing MRR split across Starter, Professional, and Enterprise plans.
4. **Recent Critical Platform Events**: Live feed of new company registrations, plan upgrades, cancellations, and payment failures.

---

### Module 2: Company / Customer Management

Centralized directory and administrative control for every registered company.

#### Company Directory Table
* **Columns**: Company Name, Slug, Unique ID, Registration Date, Owner Name & Email, Subscription Plan, Subscription Status Badge (`Trial`, `Active`, `Past Due`, `Suspended`, `Cancelled`), Site Count / Limit, User Count / Limit, Last Activity Timestamp.
* **Filters & Search**: Multi-condition filtering by Plan, Status, Creation Date Range, Trial Expiration Range, and text search across company name, ID, and owner email.

#### Company Detail Dossier (360° View)
* **Profile & Identity**: Company legal name, slug, brand color, logo, creation date, primary contact, time zone, locale.
* **Usage vs. Entitlements**: Live meters showing:
  - Users: `Current / Max Allowed`
  - Sites: `Current / Max Allowed`
  - Assets: `Current / Max Allowed`
  - S3 Storage: `Current MB / Max Allowance`
* **Subscription Snapshot**: Current Stripe Customer ID, Stripe Subscription ID, Plan tier, Renewal/Expiration date, Payment method on file (brand, last 4).
* **Company Feature Overrides**: Active manual feature grants or temporary trial extensions.
* **Tenant Activity Feed**: Chronological log of recent logins, work orders generated, and admin changes within that tenant.

#### Administrative Actions & Safety Controls
| Action | Permission Required | Safety & Business Behavior |
| :--- | :--- | :--- |
| **View Company Dossier** | Support, Billing, Super Admin | Read-only inspection of tenant configuration and limits. |
| **Edit Company Metadata** | Super Admin | Update legal name, owner email, or localized defaults. |
| **Extend Trial** | Support, Super Admin | Add 7 or 14 days to active trial. Logs founder ID and reason. |
| **Suspend Company** | Super Admin | Immediately revokes active customer sessions. Users entering app see *“Account Suspended: Contact Support”*. Existing data is **100% preserved**. |
| **Reactivate Company** | Super Admin | Clears suspension flag. Users regain access immediately. |
| **Change Subscription Plan**| Billing, Super Admin | Manual tier upgrade/downgrade without going through Stripe checkout (for manual invoicing/wire transfer clients). |
| **Apply Plan Override** | Super Admin | Grant specific feature (e.g. `meters.pm_trigger`) without changing base tier. Supports expiration date. |
| **Initiate Support Impersonation** | Support, Super Admin | Initiates time-boxed session only if customer has granted active consent. |

---

### Module 3: Subscription & Trial Lifecycle Engine

Automated and manual control over customer subscription states, billing synchronization, and trial expirations.

#### Lifecycle State Machine
```
[Company Registered] ──> [14-Day Pro Trial Active] ──> (Trial Expired) ──> [Account Locked: Read-Only]
                                   │                                                │
                                   └──> [Converted to Paid (Stripe)]                └──> [Converted to Paid]
                                                  │
               ┌──────────────────────────────────┴──────────────────────────────────┐
               ▼                                                                     ▼
      [Active (Paid)] ──> (Payment Failed) ──> [Past Due (7d Grace)] ──> [Suspended (Locked)]
               │                                                                     │
               └──> (Customer Cancels) ──> [Pending Cancel (End of Period)] ──> [Cancelled]
```

#### Key Capabilities
* **14-Day Free Trial Engine**:
  - Automatically provisions all Professional-tier entitlements upon registration.
  - Zero credit card required upfront.
  - Background BullMQ job (`trial-expiry-scanner`) runs hourly:
    - At Day 11 (3 days left): Fires transactional reminder email.
    - At Day 14: Sets status to `expired`, restricts company access to **Read-Only Mode** (users can view existing data, but cannot create WOs, assets, or update records until a payment method is added).
* **Stripe Billing Synchronization**:
  - Webhook listeners for real-time state synchronization:
    - `checkout.session.completed` $\rightarrow$ Activates subscription.
    - `invoice.payment_succeeded` $\rightarrow$ Extends `current_period_end`.
    - `invoice.payment_failed` $\rightarrow$ Transitions status to `past_due`, starts 7-day grace period, sends automated payment failure notification.
    - `customer.subscription.deleted` $\rightarrow$ Transitions company to `cancelled`.
* **Manual Billing Overrides**:
  - Ability for founder to mark enterprise customers as `Paid via Invoice / Bank Transfer` without requiring Stripe card entry.

---

### Module 4: Pricing Plans & Feature Entitlement Engine

Centralized architectural control over what each subscription tier includes, with real-time enforcement and founder override capability.

#### Entitlement Architecture Principles
1. **Centralized Service**: A unified backend `EntitlementsService` evaluates access:
   $$\text{HasAccess} = (\text{PlanFeatures}(\text{Tier}) \cup \text{TenantOverrides}) \cap \neg \text{TenantRestrictions}$$
2. **High-Performance Caching**: Cached in Redis per tenant with a 1-hour TTL, invalidated immediately on plan change or manual override.
3. **Data Preservation on Downgrade**: If a customer downgrades from Pro to Starter, their existing inventory parts and PM plans remain safely in PostgreSQL; the UI simply marks them read-only and prevents new record creation.

#### Feature Matrix Configuration UI
A visual matrix in the Founder Panel allowing the founder to:
* View and toggle which features belong to Starter, Professional, and Enterprise.
* Adjust default resource allowances (Max Users, Max Sites, Max Assets, Max Storage).
* Apply temporary feature grants with automatic expiration dates (e.g. *"Give Acme Corp 30 days of Outbound Webhooks for evaluation"*).

---

### Module 5: Cross-Tenant Global User Management

Search, inspect, and manage users across all customer companies without exposing customer credentials.

#### Global User Directory
* **Columns**: User Full Name, Email Address, Company Name, Role Badge, Registration Date, Last Login Timestamp, Session Count, User Status (`active`, `invited`, `suspended`).
* **Filters**: By Company, Role, Account Status, and keyword search across email and name.

#### Administrative Capabilities
* **Emergency Session Revocation**: Terminate all active JWT session families for a specific user instantly (e.g., if a customer employee's laptop is compromised).
* **MFA Reset**: Invalidate stored TOTP secrets for a tenant admin locked out of their account upon identity verification.
* **Audit Login History**: View recent authentication attempts, IP addresses, user-agents, and failure reasons.
* **Credential Protection**: Founder panel **never** exposes password hashes or raw secrets.

---

### Module 6: Customer Support Center & Impersonation

Troubleshooting and diagnostic tools designed for high security and enterprise audit readiness.

#### Secure Support Impersonation Workflow (Decision 6B)
1. **Customer-Side Consent**: In customer company settings, tenant Admin must toggle:  
   `[x] Grant MaintainFlow Support Access (Valid for 24 hours)`.
2. **Access Verification**: Founder panel verifies that `support_access_granted_until > NOW()`. If expired or untoggled, impersonation button is disabled.
3. **Read-Only Safeguard**: Impersonated sessions default to **Strict Read-Only Mode** (mutations blocked at the API gateway).
4. **Visual Indicator**: When active, a prominent sticky top bar appears:  
   `⚠️ Support Impersonation Mode: Viewing Acme Corp (Read-Only) — Authorized by John Doe [Exit Session]`.
5. **Full Audit Logging**: Records operator ID, tenant ID, start time, end time, and every inspected page.

#### Diagnostic Hub
* **Recent API Errors**: Real-time stream of 4xx and 5xx errors filtered by tenant.
* **Background Job Failures**: Failed BullMQ jobs (e.g. failed PM auto-generation or export job failures) with error stack traces.
* **Webhook Delivery Logs**: Status of outbound webhooks, payloads, HTTP response codes, and retry counts.

---

### Module 7: Platform Email & Broadcast System

Direct customer communication for transactional updates, system announcements, and lifecycle notices.

#### Email Capabilities
* **System Broadcasts**: Compose and send announcements to:
  - All registered companies.
  - Selected tier (e.g. *"Notice to all Enterprise customers"*).
  - Specific company or user.
* **Template Editor & Preview**: Visual preview of transactional templates (Welcome, Trial Expiring, Invoice Failed, Scheduled Maintenance).
* **Delivery & Failure Logs**: Log of every dispatched email, provider message ID, delivery status, and bounce/failure reason.
* **Marketing Compliance**: Broadcasts include 1-click unsubscribe links; critical transactional notifications (security, billing failures) are distinguished and bypass marketing unsubscribes.

---

### Module 8: Platform-Wide Configuration

Centralized switches and platform parameters managed by the founder.

* **Maintenance Mode**: Global toggle to put public frontend into planned maintenance mode with custom banner message (bypassed for founder admin).
* **Registration Toggle**: Enable / disable new self-serve tenant registrations (useful during private beta or load mitigation).
* **Default Trial Settings**: Global trial duration configuration (default: 14 days).
* **Storage & Upload Thresholds**: Platform-wide maximum single file upload limit and S3 bucket quota warnings.
* **Platform Health & Metrics**: Live status of PostgreSQL pool, Redis cache, BullMQ workers, and Tailscale / domain routing.

---

### Module 9: SaaS Business Intelligence & Unit Economics

Strategic metrics to monitor business viability and customer retention.

* **Cohort Retention Curves**: Monthly cohort analysis tracking user retention over 3, 6, and 12 months.
* **Churn Analysis**: Gross revenue churn, logo churn, and primary reasons cited during cancellation.
* **Customer Acquisition Cost (CAC) & Payback Ratio**: Tracking marketing spend vs. converted trial accounts.
* **Feature Adoption Heatmap**: Identification of highest-utility modules (Work Orders vs. Meters vs. Inventory) across paying tiers.


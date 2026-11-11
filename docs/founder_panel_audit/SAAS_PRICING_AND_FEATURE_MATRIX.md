# MaintainFlow CMMS — Commercial SaaS Pricing & Feature Entitlement Matrix

**Document ID:** `FP-PRICE-003`  
**Date:** November 2026  
**Auditor / Architect:** Senior SaaS Architect & Product Manager  
**Currency:** USD ($)

---

## 1. Commercial Pricing Strategy & Philosophy

MaintainFlow's commercial packaging follows a **Tiered Base + Add-On Model** (Decision 7C). This provides small maintenance shops with an accessible, predictable entry point, while giving mid-market industrial operations a clear expansion path through modular add-ons and enterprise governance.

### Billing Cadence (Decision 3A)
* **Monthly Billing**: Standard list price billed every 30 days.
* **Annual Billing**: Paid upfront with ~17% discount (equivalent to **2 months free**).

---

## 2. Recommended Subscription Plans

```mermaid
graph LR
    TRIAL["14-Day Free Trial (Pro Features)"] --> EXP{"Trial Ends"}
    EXP -->|Converts| PRO["Professional ($299/mo)"]
    EXP -->|Converts| STARTER["Starter ($99/mo)"]
    EXP -->|Enterprise Deal| ENT["Enterprise ($799+/mo)"]
    EXP -->|No Card| LOCK["Locked: Read-Only Mode"]
```

### Plan Comparison Overview

| Metric / Dimension | **Starter** | **Professional** *(Most Popular)* | **Enterprise** |
| :--- | :--- | :--- | :--- |
| **Positioning** | Small facilities, single-building operations, lean repair teams | Growing industrial plants, manufacturing facilities, fleets | Multi-facility organizations, regulated enterprises, corporate CMMS |
| **Monthly Price (USD)** | **$99 / month** | **$299 / month** | **Custom** *(Starting at $799 / mo)* |
| **Annual Price (USD)** | **$990 / year** *($82.50/mo)* | **$2,990 / year** *($249.16/mo)* | **Custom** *(Annual contract only)* |
| **Trial Eligibility** | Can downgrade from trial | **14-Day Full Free Trial** *(No CC required)* | Proof of Concept (POC) available |
| **Included User Seats** | **5 Active Users** | **15 Active Users** | **Unlimited / Custom Allocation** |
| **Included Sites** | **1 Site** | **3 Sites** | **Unlimited Sites** |
| **Included Equipment Assets**| **150 Assets** | **1,000 Assets** | **Unlimited Assets** |
| **Active Meters** | **None** *(Manual logs only)* | **10 Condition Meters** | **Unlimited Condition Meters** |
| **File Storage Allowance** | **10 GB** S3 Storage | **100 GB** S3 Storage | **1 TB+** Dedicated S3 Storage |
| **Support Level** | Standard Email (24–48h SLA) | Priority Email & Chat (12h SLA) | Dedicated CSM, 99.9% SLA, Phone Support |
| **API & Integrations** | No API access | Read-Only API, Data Exports | Full REST API, Webhooks, SSO (SAML) |

---

## 3. Expansion Add-Ons Catalog (Decision 7C)

Rather than forcing a customer into an enterprise upgrade prematurely, companies can purchase incremental capacity mapped to Stripe Subscription Items:

| Add-On Item | Monthly Price | Annual Price | Description & Technical Guardrail |
| :--- | :--- | :--- | :--- |
| **Extra User Seat** | **$25 / user / mo** | **$250 / user / yr** | Grants +1 licensed user slot across any role. |
| **Extra Facility Site** | **$49 / site / mo** | **$490 / site / yr** | Grants +1 operational site with independent timezone & address. |
| **Meter Expansion Pack (10)** | **$39 / pack / mo** | **$390 / pack / yr** | Adds +10 condition-based meters with threshold PM triggers. |
| **Storage Expansion Pack (100 GB)** | **$20 / mo** | **$200 / yr** | Adds +100 GB S3 storage quota for manuals, photos, and drawings. |

---

## 4. Comprehensive Feature Entitlement Matrix

The following matrix represents the actual functionality verified in the MaintainFlow codebase and how each feature is entitled across commercial tiers:

| CMMS Feature Domain | Specific Feature Key | Starter | Professional | Enterprise | Entitlement Rationale |
| :--- | :--- | :---: | :---: | :---: | :--- |
| **Assets** | `assets.basic` | **Yes** | **Yes** | **Yes** | Core CMMS foundation for all users. |
| **Assets** | `assets.categories_hierarchy` | **Yes** | **Yes** | **Yes** | Grouping and categorization. |
| **Assets** | `assets.downtime_tracking` | **No** | **Yes** | **Yes** | Advanced reliability metric; upgrade driver. |
| **Assets** | `assets.collections` | **No** | **Yes** | **Yes** | Bulk equipment routines for plants. |
| **Work Orders** | `work_orders.reactive` | **Yes** | **Yes** | **Yes** | Core reactive ticketing. |
| **Work Orders** | `work_orders.checklists` | **Basic (1 checklist)** | **Unlimited** | **Unlimited** | Complex multi-stage procedures. |
| **Work Orders** | `work_orders.time_tracking` | **No** | **Yes** | **Yes** | Labor hour accounting and payroll verification. |
| **Work Orders** | `work_orders.digital_signatures`| **No** | **Yes** | **Yes** | Compliance sign-off requirement for Pro/Ent. |
| **Work Orders** | `work_orders.cost_ledger` | **No** | **Yes** | **Yes** | Financial cost rollup (parts + labor). |
| **Work Orders** | `work_orders.templates` | **No** | **Yes** | **Yes** | Standard operating procedure templates. |
| **Work Requests** | `requests.internal` | **Yes** | **Yes** | **Yes** | Internal employee submission portal. |
| **Work Requests** | `requests.public_portal` | **No** | **Yes** | **Yes** | Tokenized QR code scanning for public tickets. |
| **Preventive Maint.** | `pm.calendar_schedules` | **No** | **Yes** | **Yes** | Recurring calendar cron routines (Pro trigger). |
| **Preventive Maint.** | `pm.automated_generation` | **No** | **Yes** | **Yes** | BullMQ background worker engine. |
| **Condition Maint.** | `meters.readings` | **No** | **Yes** | **Yes** | Manual odometer / runtime hour logging. |
| **Condition Maint.** | `meters.pm_triggers` | **No** | **No** | **Yes** | Automatic PM generation on sensor threshold. |
| **Inventory & Parts** | `parts.catalog` | **No** | **Yes** | **Yes** | Spare parts inventory and BOM mapping. |
| **Inventory & Parts** | `parts.multi_location_stock` | **No** | **Yes** | **Yes** | Multi-aisle, bin, and warehouse stock tracking. |
| **Inventory & Parts** | `parts.automatic_deduction` | **No** | **Yes** | **Yes** | Automatic deduction upon WO completion. |
| **Procurement** | `procurement.purchase_orders` | **No** | **No** | **Yes** | Formal purchasing workflow with receiving. |
| **Vendors** | `vendors.directory` | **No** | **Yes** | **Yes** | Third-party contractor & supplier registry. |
| **Communications** | `messages.realtime_chat` | **No** | **Yes** | **Yes** | Socket.IO internal chat and team channels. |
| **Automations** | `automations.escalation_rules`| **No** | **No** | **Yes** | SLA breach escalation engine. |
| **Integrations** | `integrations.webhooks` | **No** | **No** | **Yes** | Outbound event publishing to external systems. |
| **Integrations** | `integrations.api_access` | **No** | **Read-Only** | **Full CRUD** | Enterprise ERP/MES synchronization. |
| **Security & Auth** | `security.custom_roles` (Dec 8A)| **No** | **Yes** | **Yes** | Custom permission tailoring (Starter locked). |
| **Security & Auth** | `security.sso_saml` | **No** | **No** | **Yes** | Okta, Azure AD, Google Workspace SSO. |
| **Compliance** | `audit.history_retention` | **7 Days** | **90 Days** | **Unlimited** | Compliance audit trail storage window. |
| **Reporting** | `reports.mttr_mtbf` | **No** | **Yes** | **Yes** | Mean Time To Repair / Between Failures. |
| **Exports** | `exports.csv_json` | **No** | **Yes** | **Yes** | Asynchronous batch data exports. |

---

## 5. Trial & Downgrade Safety Policy

### 14-Day Free Trial Policy (Decision 4A)
1. **Full Pro Access**: The customer experiences the full capability of the system (PM scheduling, inventory, meters, and chat).
2. **Day 11 Notice**: Automated banner and email alert stating 3 days remain.
3. **Day 14 Expiration**:
   - If payment method added $\rightarrow$ Subscribed to Professional.
   - If no payment method $\rightarrow$ Transition to **Account Locked (Read-Only Mode)**.
   - **Crucial Rule**: The account is **never deleted**. All assets, work orders, and historical logs remain intact. The user is presented with a subscription checkout screen.

### Plan Downgrade & Data Preservation Policy
When a customer downgrades (e.g. from Professional to Starter):
* **No Data Deletion**: Parts inventory records, PM plans, and condition meters are **never erased**.
* **Feature Freeze**: In Starter, existing PM schedules stop auto-generating new work orders, but the plans remain visible in read-only mode.
* **Over-Quota Policy**: If a company on Starter has 250 assets (exceeding the 150 limit from their previous Pro plan), existing assets remain active and editable, but new asset creation is blocked until the count drops below 150 or an add-on is purchased.

---

## 6. Distinguishing Product Recommendations vs. Market Context

> [!NOTE]
> The tier packaging and feature allocations above are derived directly from the audited technical capabilities of your codebase. The pricing figures ($99 / $299 / $799) reflect standard B2B SaaS benchmarks for asset-intensive maintenance tools (similar to MaintainX, Limble, and UpKeep), but have not yet undergone empirical customer willingness-to-pay validation.


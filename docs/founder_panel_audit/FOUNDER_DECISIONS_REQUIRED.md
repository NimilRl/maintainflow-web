# MaintainFlow CMMS — Founder Decisions & Governance Record

**Document ID:** `FP-DECISION-007`  
**Date:** November 2026  
**Auditor / Architect:** Senior SaaS Architect & Technical Advisor  
**Status:** Baseline Approved — Downstream Tactical Decisions Documented

---

## 1. Confirmed Baseline Architectural Decisions

The following architectural and commercial decisions were formally confirmed by the SaaS Founder and serve as the binding baseline for all Phase 1–5 designs:

| # | Architecture / Business Domain | Founder Decision & Choice | Architectural Implication |
| :---: | :--- | :--- | :--- |
| **1** | **Database Multi-Tenancy** | **(B) Shared DB with RLS + Isolated-Ready** | Run Starter & Pro on shared PostgreSQL with row-level `tenant_id` isolation and Postgres RLS. Abstract data-access layer to allow pointing enterprise tenants to dedicated schemas/DBs in the future. |
| **2** | **Billing & Payments** | **(A) Stripe Billing** | Standardize on Stripe Billing (Checkout, Customer Portal, Webhooks, Invoicing, and Stripe Tax for automated tax compliance). |
| **3** | **Billing Intervals & Currency** | **(A) Monthly + Annual (USD Only)** | Launch with Monthly and Annual plans (~17% discount / ~2 months free on annual). USD is the sole launch currency; international currencies deferred until requested. |
| **4** | **Acquisition Model** | **(A) 14-Day Free Trial (Pro Features)** | 14-day trial with full Professional features, no credit card required upfront. Upon expiration without payment, account locks into **Read-Only Mode** (data preserved, mutations blocked). |
| **5** | **Founder Panel Architecture** | **(B) Multi-Admin Team on Dedicated Domain** | Host on `admin.maintainflow.com` backed by an isolated `platform_admins` table, separate JWT auth, mandatory TOTP MFA, and 3 internal staff roles (`SuperAdmin`, `SupportAgent`, `BillingAdmin`). |
| **6** | **Support Impersonation** | **(B) Customer-Consent Time-Boxed Access** | Require customer admin to toggle *"Grant Support Access (24h)"* in settings. Impersonated sessions default to **Strict Read-Only Mode** and write every session to `platform_audit_logs`. |
| **7** | **Pricing Model** | **(C) Tiered Base + Modular Add-Ons** | Base plans include allocations for users, sites, assets, and storage. Customers purchase modular add-ons (extra seats, sites, meter packs, storage) mapped to Stripe subscription items. |
| **8** | **Custom Role Entitlement** | **(A) Pro & Enterprise Only** | Lock Starter plan to the 5 predefined system roles. Custom role creation and permission tailoring are restricted to Pro/Enterprise and enforced server-side. |

---

## 2. Downstream Tactical Decisions for Founder Review

With the master architecture established, the following tactical decisions should be reviewed prior to commencing Phase 1 engineering:

### Tactical Decision A: Payment Failure Grace Period Duration
* **Context**: When a customer's recurring Stripe invoice fails (e.g. expired credit card), how long should their account remain active before restricting access?
* **Recommendation**: **7-day Grace Period**. During these 7 days, the system displays an alert banner in the app: *"Payment failed: Update billing method within X days to prevent interruption"*, while allowing normal maintenance operations to avoid halting factory work orders. On Day 8, the account transitions to **Locked (Read-Only Mode)**.
* **Founder Choice Required**: Confirm 7 days, or adjust to 3 or 14 days.

### Tactical Decision B: Initial Super Admin Provisioning & Seed
* **Context**: The founder panel uses a dedicated `platform_admins` table. We need to bootstrap the initial Founder account securely.
* **Recommendation**: Provision via a CLI seed command (`npm run seed:founder`) that accepts:
  - Founder Email (e.g. `founder@maintainflow.com`).
  - Temporary Password (enforces change upon first login).
  - Generates TOTP QR code directly in the terminal for Google Authenticator / 1Password.
* **Founder Choice Required**: Approve CLI-based secure bootstrap script.

### Tactical Decision C: Support Impersonation Escalation Policy (Write Access)
* **Context**: The confirmed baseline is **Read-Only by default**. However, what happens when a customer says: *"We are stuck in an equipment emergency, please fix our PM schedule right now"*?
* **Recommendation**:
  - Maintain Read-Only as the default for all Support Agents.
  - Only a **`SUPER_ADMIN`** may request an *“Emergency Mutation Token”*, which requires typing the specific ticket ID and reason, and alerts the customer admin via email immediately upon mutation.
* **Founder Choice Required**: Confirm whether write access should be strictly prohibited for all support sessions, or permitted under the two-party Super Admin emergency escalation path.

### Tactical Decision D: Default Communication Provider
* **Context**: The platform will send transactional lifecycle emails (trial reminders, payment failure alerts, broadcast maintenance notices).
* **Recommendation**: Standardize on **Resend** or **SendGrid** with custom DKIM/SPF domain verification (`notifications@maintainflow.com`).
* **Founder Choice Required**: Confirm preferred transactional email provider (Resend, SendGrid, Postmark, or AWS SES).


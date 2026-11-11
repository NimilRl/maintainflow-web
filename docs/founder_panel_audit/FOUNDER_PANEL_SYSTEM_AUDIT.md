# MaintainFlow CMMS — Founder Panel System Audit & Feature Inventory

**Document ID:** `FP-AUDIT-001`  
**Date:** November 2026  
**Auditor:** Senior SaaS Architect, CTO & Technical Auditor  
**Scope:** Complete Codebase Reconnaissance (`maintainflow-web` Frontend & `backend` NestJS API)

---

## 1. Executive Summary

MaintainFlow is a multi-tenant, cloud-based Computerized Maintenance Management System (CMMS) designed to rival enterprise solutions like MaintainX and Limble. The core CMMS features are mature, highly functional, and well-architected around industrial maintenance workflows.

### Architectural State Overview

| Architectural Domain | Current Status | Key Technologies | Evaluation & Readiness |
| :--- | :--- | :--- | :--- |
| **Frontend Architecture** | **Production Grade** | Next.js 16 (App Router), React 19, Tailwind CSS v4, Base UI, TanStack Query v5, Zustand, Recharts | Modern clean-code component hierarchy. Strict separation of layout shell, feature modules, and UI states. |
| **Backend Architecture** | **Production Grade** | NestJS 10, TypeScript Strict, Prisma ORM 5.9, BullMQ 10, Redis 8, Socket.IO, S3/MinIO | Modular domain structure (`src/modules/*`), asynchronous task processing, distributed WebSockets, robust logging. |
| **Database & Schema** | **Production Grade** | PostgreSQL 16, 66 Prisma Models, Row-Level Tenancy (`tenant_id`) | Robust relational integrity, foreign key cascades, concurrent indexing, historical audit trail. |
| **Multi-Tenancy** | **Shared Pool Mode** | `tenant_id` discriminator column on 100% of tenant data tables | Clean application-level isolation enforced via `TenantInterceptor`, `PermissionsGuard`, and `site-access.helper.ts`. |
| **Role-Based Access (RBAC)**| **Operational** | 5 System Roles (`Admin`, `Manager`, `Technician`, `Requester`, `Viewer`), 43 Permission Keys | Supports tenant-scoped custom roles (`roles.tenant_id`) with granular permission assignment. |
| **Commercial SaaS Layer** | **Missing (0%)** | `enum CompanyPlan { starter, pro, enterprise }` on `Company` | **Zero billing infrastructure.** No Stripe integration, no subscription lifecycle, no entitlement engine, no trial timer. |
| **Platform Founder Admin** | **Missing (0%)** | None | No administrative control center for the SaaS owner. Currently impossible to manage customers without raw DB access. |

---

## 2. Complete CMMS Feature Inventory & Verification Matrix

Every module in the codebase was audited across the Frontend (`maintainflow-web/src/features/*`), Backend Controller/Service (`backend/src/modules/*`), Database Schema (`backend/prisma/schema.prisma`), and Permission enforcement (`backend/src/shared/rbac/permissions.constants.ts`).

### Legend
* **Complete**: Fully wired end-to-end (UI, API, Database, Tests verified).
* **Partial**: Functional, but missing advanced automation, metrics, or billing controls.
* **Planned / Hook**: Stubbed in API contract or UI but lacking full backend implementation.

| # | Module | Feature / Capability | Frontend (`/features`) | Backend (`/modules`) | Database Models | Permission Keys | Implementation Status | Commercial SaaS Tier Recommendation |
| :- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **1** | **Authentication** | Email & Password Login / Registration | `src/features/auth` | `auth.controller.ts` | `User`, `Company` | Public | **Complete** | All Tiers |
| **2** | **Authentication** | JWT Rotation & Refresh Token Families | `authStore.ts` | `auth.service.ts` | `Session` | Public | **Complete** | All Tiers |
| **3** | **Authentication** | Active Sessions & Revocation | `src/app/(app)/security` | `auth/sessions` | `Session` | Public (User Self) | **Complete** | All Tiers |
| **4** | **Authentication** | Single Sign-On (SSO / SAML / OIDC) | `SecurityPolicyCard.tsx` | `ssoSubjectId` on `User` | `users.sso_subject_id` | `org.manage` | **Partial** (Stubbed) | **Enterprise Only** |
| **5** | **Company & Sites** | Company Profile & Localization | `src/features/company` | `company.controller.ts`| `Company` | `org.manage`, `settings.manage` | **Complete** | All Tiers |
| **6** | **Company & Sites** | Multi-Site Management & Scoping | `src/features/sites` | `sites.controller.ts` | `Site`, `UserSiteAccess` | `sites.read`, `sites.create`, `sites.update` | **Complete** | Starter (1 Site), Pro (3 Sites), Ent (Unlimited) |
| **7** | **RBAC & Security** | Default System Roles (5 Roles) | `src/features/roles` | `roles.controller.ts` | `Role`, `Permission`, `RolePermission` | `users.read` | **Complete** | All Tiers |
| **8** | **RBAC & Security** | Tenant Custom Role Builder | `src/features/roles` | `roles.controller.ts` | `Role.tenant_id`, `RolePermission` | `roles.manage` | **Complete** | **Pro & Enterprise Only** |
| **9** | **User Management** | User Invitations & Role Assignments | `src/features/users` | `users.controller.ts` | `User`, `UserSiteAccess` | `users.invite`, `users.update`, `users.suspend` | **Complete** | Tiered Seat Allocations |
| **10** | **User Management** | User Skills & Certifications | `UserForm.tsx` | `users.service.ts` | `UserSkill` | `users.update` | **Complete** | Pro & Enterprise |
| **11** | **Asset Management** | Equipment & Machine Registry | `src/features/assets` | `assets.controller.ts` | `Asset` | `assets.read`, `assets.create`, `assets.update` | **Complete** | Starter (100), Pro (500), Ent (Unlimited) |
| **12** | **Asset Management** | Asset Categorization & Hierarchy | `src/features/categories` | `categories.controller.ts`| `Category`, `Asset` | `categories.manage` | **Complete** | All Tiers |
| **13** | **Asset Management** | Asset Downtime & Uptime Tracking | `AssetDowntimeCard.tsx`| `assets.service.ts` | `AssetDowntimeLog` | `assets.update`, `assets.change_status` | **Complete** | Pro & Enterprise |
| **14** | **Asset Management** | Asset Collections & Groups | `src/features/asset-collections` | `asset-collections` | `AssetCollection`, `AssetCollectionItem` | `asset_collections.manage` | **Complete** | Pro & Enterprise |
| **15** | **Work Orders** | Reactive Work Order Creation & Dispatch | `src/features/work-orders` | `work-orders.controller.ts`| `WorkOrder`, `WorkOrderAssignee` | `work_orders.create`, `work_orders.read` | **Complete** | All Tiers |
| **16** | **Work Orders** | Work Order Checklists & Form Steps | `WorkOrderProcedure.tsx`| `work-orders.service.ts` | `WorkOrderProcedure`, `WorkOrderProcedureItem` | `work_orders.update` | **Complete** | All Tiers (Basic), Pro (Multi-step) |
| **17** | **Work Orders** | Time Tracking & Labor Hours | `WorkOrderTimeLogs.tsx` | `work-orders.service.ts` | `WorkOrderTimeLog` | `work_orders.update`, `costs.view` | **Complete** | Pro & Enterprise |
| **18** | **Work Orders** | Digital Signatures & Sign-Off | `WorkOrderSignature.tsx`| `work-orders.service.ts` | `WorkOrderSignature` | `work_orders.update` | **Complete** | Pro & Enterprise |
| **19** | **Work Orders** | Work Order Templates Library | `work-order-templates` | `work-orders/templates` | `WoTemplate`, `WoTemplateProcedure` | `work_orders.create` | **Complete** | Pro & Enterprise |
| **20** | **Work Orders** | Cost Ledger (Parts, Labor, Third-Party)| `WorkOrderCosts.tsx` | `work-orders.service.ts` | `WorkOrderCost` | `costs.view`, `costs.reverse` | **Complete** | Pro & Enterprise |
| **21** | **Work Requests** | Internal Employee Work Requests | `src/features/requests` | `work-requests.controller.ts`| `WorkRequest` | `work_requests.create`, `work_requests.read` | **Complete** | All Tiers |
| **22** | **Work Requests** | Public Portal Work Requests (QR / No Auth)| `src/features/public-portal` | `work-requests/public` | `WorkRequest`, `Site.public_key` | Public Token | **Complete** | **Pro & Enterprise Only** |
| **23** | **Preventive Maint.**| Time-Based PM Routines (Calendar Cron) | `src/features/maintenance-plans` | `preventive-maintenance` | `PreventiveMaintenance` | `preventive_maintenance.read`, `create` | **Complete** | **Pro & Enterprise Only** |
| **24** | **Preventive Maint.**| BullMQ Background PM Auto-Generator | BullMQ Workers | `pm-generation.processor.ts` | `PreventiveMaintenance`, `WorkOrder` | System / Queue | **Complete** | **Pro & Enterprise Only** |
| **25** | **Condition Maint.** | Meter Registry & Manual Logging | `src/features/meters` | `meters.controller.ts` | `Meter`, `MeterReading` | `meters.read`, `meters.manage` | **Complete** | Pro (5 Meters), Ent (Unlimited) |
| **26** | **Condition Maint.** | Meter-Triggered Auto PM Generation | `MeterForm.tsx` | `meters.service.ts` | `Meter.pm_trigger_interval` | `meters.manage` | **Complete** | **Enterprise Only (or Add-On)** |
| **27** | **Inventory & Parts** | Spare Parts Catalog & BOM Association | `src/features/parts` | `inventory.controller.ts`| `Part`, `PartAsset` | `inventory.read`, `inventory.create` | **Complete** | Pro & Enterprise |
| **28** | **Inventory & Parts** | Multi-Location Stock Levels & Min Quantities| `src/features/inventory` | `inventory.controller.ts`| `PartInventory` | `inventory.read`, `inventory.update` | **Complete** | Pro & Enterprise |
| **29** | **Inventory & Parts** | Automatic WO Deduction & Stock Ledger | `RestockDialog.tsx` | `inventory.service.ts` | `InventoryTransaction` | `inventory.consume`, `inventory.update` | **Complete** | Pro & Enterprise |
| **30** | **Procurement** | Purchase Orders & Approvals | `src/features/procurement`| `procurement.controller.ts`| `PurchaseOrder`, `PurchaseOrderItem` | `procurement.read`, `procurement.create` | **Complete** | **Enterprise Only** |
| **31** | **Procurement** | PO Receiving into Inventory Stock | `PurchaseOrderDetail.tsx`| `procurement.service.ts` | `PurchaseOrder`, `InventoryTransaction` | `procurement.receive` | **Complete** | **Enterprise Only** |
| **32** | **Vendors** | Third-Party Contractors & Suppliers | `src/features/vendors` | `vendors.controller.ts` | `Vendor`, `VendorContact` | `vendors.manage` | **Complete** | Pro & Enterprise |
| **33** | **Communications** | Real-Time Direct & Group Messaging | `src/features/messages`| `messages.controller.ts`| `Conversation`, `Message`, `MessageAttachment`| `messages.read`, `messages.send` | **Complete** | Pro & Enterprise |
| **34** | **Communications** | Socket.IO Distributed Real-Time Mesh | `useMessagesRealtime.ts`| `messages.gateway.ts` | Redis Adapter, Socket.IO | `messages.read` | **Complete** | Pro & Enterprise |
| **35** | **Automations** | Escalation & SLA Breach Rules Engine | `src/features/escalation-rules` | `escalation-rules` | `EscalationRule` | `escalation.manage` | **Complete** | **Enterprise Only** |
| **36** | **Integrations** | Outbound Webhook Worker & Delivery Logs| `src/features/webhooks` | `webhooks.controller.ts`| `WebhookSubscription`, `WebhookDeliveryLog` | `webhooks.manage` | **Complete** | **Enterprise Only** |
| **37** | **Analytics & BI** | Role-Based Operational Dashboards | `src/features/dashboard`| `dashboard.controller.ts`| In-Memory Cache, Aggregations | `reports.read`, `work_orders.read` | **Complete** | Starter (Basic), Pro/Ent (Full) |
| **38** | **Analytics & BI** | MTTR / MTBF & Equipment Reliability | `src/features/analytics`| `analytics.controller.ts`| `DailyKpiSnapshot`, `Asset` | `reports.read` | **Complete** | **Pro & Enterprise Only** |
| **39** | **Compliance** | Full Audit Trail Log | `src/app/(app)/audit-log`| `audit-log.service.ts` | `AuditLog` | `audit.read` | **Complete** | Starter (7 days), Pro (90d), Ent (Unlimited) |
| **40** | **Data Management** | CSV / JSON Asynchronous Data Exports | `src/features/settings` | `exports.controller.ts` | `ExportJob` | `org.manage` | **Complete** | Pro & Enterprise |
| **41** | **Mobile Offline** | Offline Sync Pull Engine | Mobile Track | `sync.controller.ts` | Delta Sync Queries | `sync.pull` | **Complete** | Pro & Enterprise |

---

## 3. Architecture Assessment: Reusability vs. Missing Modules

### What Already Exists and Can Be Reused
1. **Design System & Component Library**: Full Tailwind CSS v4, Base UI, and shadcn tokens are established. The Founder Admin Panel can reuse standard primitives (`Table`, `Badge`, `Button`, `Dialog`, `PageShell`, `PageHeader`, `MetricCard`, `EmptyState`, `ErrorState`).
2. **Prisma ORM & PostgreSQL Infrastructure**: The database is running with connection pooling, migrations, and concurrency indexes. New SaaS management tables can be added seamlessly via standard Prisma migrations.
3. **BullMQ Background Task Infrastructure**: Existing Redis and BullMQ connection pools can execute recurring billing jobs (trial expiration sweeps, subscription renewal verification, and usage aggregations).
4. **Audit Trail Infrastructure**: The structured logging system in `backend/src/shared/audit-log` provides the exact pattern required for `platform_audit_logs`.

### What Is Currently Missing in the Architecture
1. **Platform Admin Authentication Boundary**: There is currently no concept of an internal system administrator. All accounts in `User` belong to a customer `tenantId`.
2. **Entitlement Layer**: Feature checks are currently hardcoded to permissions (e.g. `preventive_maintenance.read`). There is no intermediary layer verifying: `Company.subscription.includes(FEATURE_PREVENTIVE_MAINTENANCE)`.
3. **Subscription Lifecycle & Webhook Receiver**: No tables or endpoints exist to track subscription state (`trial`, `active`, `past_due`, `cancelled`), card expiration, or payment failures.
4. **Usage Limiter Engine**: The system does not enforce plan caps (e.g. maximum number of users, assets, or sites per plan) before allowing creation.
5. **Support Impersonation Gateway**: No mechanism exists for support staff to troubleshoot tenant issues securely without obtaining customer credentials.

---

## 4. Auditor Conclusion & Next Steps

MaintainFlow's operational engine is exceptionally robust. The missing component is the **commercial wrapper** (the SaaS business engine and platform control plane). 

Building a clean, separate Founder Admin Panel on `admin.maintainflow.com` will unlock full commercial control without risking or destabilizing the customer-facing CMMS codebase.


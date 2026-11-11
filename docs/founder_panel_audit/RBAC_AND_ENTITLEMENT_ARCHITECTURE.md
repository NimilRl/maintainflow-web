# MaintainFlow CMMS — RBAC & Entitlement Architecture

**Document ID:** `FP-ARCH-004`  
**Date:** November 2026  
**Auditor / Architect:** Senior SaaS Architect & Security Engineer  
**Scope:** Multi-Layer Authorization, Entitlement Caching & Enforcement Engine

---

## 1. Multi-Layer Authorization Architecture

A common vulnerability in SaaS platforms is conflating **User Permissions** (what a specific person is allowed to do) with **Subscription Entitlements** (what features the company has paid for). MaintainFlow solves this with a strict **3-Layer Authorization Pipeline**:

```mermaid
flowchart TD
    REQ([Incoming API Request]) --> L0{Layer 0: Platform Admin?}
    L0 -->|Yes| FA[Execute Founder Admin API]
    L0 -->|No: Tenant Route| L1{Layer 1: Entitlement Check}
    
    subgraph "Commercial SaaS Boundary"
        L1 -->|Feature Not in Plan & No Override| 402[402 Payment Required / 403 Feature Disabled]
        L1 -->|Entitled| L2{Layer 2: Tenant RBAC Check}
    end
    
    subgraph "Customer Tenant Boundary"
        L2 -->|User Lacks Permission Key| 403RBAC[403 Forbidden]
        L2 -->|Permitted| DB[(Database Access / Execution)]
    end
```

### Authorization Layers Explained

| Layer | Responsibility | Enforced At | Source of Truth |
| :--- | :--- | :--- | :--- |
| **Layer 0: Platform Administration** | Controls platform operations, tenant lifecycles, and SaaS telemetry. Completely separated from tenant data. | `FounderAuthGuard` | `platform_admins` table |
| **Layer 1: Subscription Entitlements** | Determines whether the *Company* has purchased access to the feature (e.g., Inventory, Webhooks, PM Scheduling). | `EntitlementGuard` & Redis Cache | `company_subscriptions` + `plan_features` + `company_feature_overrides` |
| **Layer 2: Tenant RBAC & Site Access** | Determines whether the *User* within that entitled company has the specific role/permission to perform the action. | `JwtAuthGuard` + `PermissionsGuard` + `site-access.helper` | `roles`, `permissions`, `role_permissions`, `user_site_access` |

---

## 2. Layer 1: Centralized Entitlements Service

Rather than cluttering business logic with scattered plan checks (`if (company.plan === 'pro')`), access is evaluated through a centralized, high-performance **`EntitlementsService`**.

### Architectural Contract

```typescript
export interface EntitlementCheckResult {
  hasAccess: boolean;
  source: 'plan_default' | 'trial' | 'override' | 'none';
  expiresAt?: Date | null;
  quotaLimit?: number | null;
  currentUsage?: number | null;
}

@Injectable()
export class EntitlementsService {
  /**
   * Evaluates feature access with sub-millisecond Redis caching.
   */
  async checkFeatureAccess(tenantId: string, featureKey: string): Promise<boolean>;

  /**
   * Validates resource quota before record creation (Users, Sites, Assets, Storage).
   */
  async checkQuota(tenantId: string, resourceKey: 'users' | 'sites' | 'assets' | 'storage'): Promise<boolean>;

  /**
   * Invalidates Redis entitlement cache when a plan changes or override is applied.
   */
  async invalidateTenantCache(tenantId: string): Promise<void>;
}
```

### High-Performance Redis Caching Pattern
* **Cache Key**: `entitlements:tenant:{tenantId}` (Redis Hash or compressed JSON).
* **TTL**: 3600 seconds (1 hour).
* **Cache Invalidation Triggers**:
  1. Stripe webhook receives `customer.subscription.updated` or `deleted`.
  2. Founder applies a manual feature override or extends a trial in the Founder Panel.
  3. Company upgrades or downgrades via self-serve checkout.

---

## 3. Server-Side Enforcement (Decorators & Guards)

To protect backend APIs from tampering or direct cURL calls, endpoints declare their required entitlement alongside their required permission key:

```typescript
// Example: Purchasing a Part via Purchase Order (Enterprise Feature)
@Post()
@RequireEntitlement('procurement.purchase_orders')  // Layer 1: Company Plan Check
@RequirePermissions(PERMISSIONS.PROCUREMENT_CREATE)   // Layer 2: User Permission Check
async createPurchaseOrder(@Req() req: AuthenticatedRequest, @Body() dto: CreatePoDto) {
  return this.procurementService.create(req.user.tenantId, req.user.id, dto);
}
```

If the customer is on **Starter** or **Professional**, the request is halted at Layer 1 with `402 Payment Required` before any database queries execute.

---

## 4. Layer 2: Default System Roles vs. Custom Roles (Decision 8A)

MaintainFlow maintains 5 built-in system roles that exist across all tenants:

| Default Role | Description | Target User |
| :--- | :--- | :--- |
| **Owner** | Primary legal and billing administrator. Full platform access. | Founder, Plant General Manager |
| **Admin** | Full operational access across all sites, assets, and settings. | Maintenance Director, Operations VP |
| **Manager** | Manages PM routines, schedules work, dispatches work orders, reviews requests. | Maintenance Supervisor, Shop Lead |
| **Technician** | Mobile-first execution: receives assigned tasks, logs labor, consumes parts, submits meter readings. | Maintenance Technician, Mechanic, Electrician |
| **Requester** | Light user: submits work requests, views own submitted ticket status. | Machine Operator, Line Worker, Facility Tenant |
| **Viewer** | Read-only reporting access across work orders, assets, and dashboards. | Executive, Auditor, Safety Officer |

### Custom Role Restriction Policy (Decision 8A)
* **Starter Tier**: Locked exclusively to the 5 predefined system roles. The UI hides the *"Create Custom Role"* button, and backend calls to `POST /api/v1/roles` are blocked with `402 Payment Required: Custom roles require a Professional or Enterprise plan`.
* **Professional & Enterprise Tiers**: Fully entitled to create unlimited custom roles (e.g. *“Inventory Clerk”*, *“HVAC Specialist”*, *“Safety Inspector”*) with custom combinations of the 43 permission keys.

---

## 5. Layer 0: Platform Administration Boundary

To prevent privilege escalation and ensure tenant data isolation:
1. **Independent Database Model**: Internal operators authenticate against `platform_admins`, NOT the customer `users` table.
2. **Role Granularity**:
   - **`SUPER_ADMIN`**: Full platform control (billing, plan modification, tenant suspension, feature flags).
   - **`SUPPORT_AGENT`**: Read-only diagnostics, error logs, and time-boxed customer impersonation.
   - **`BILLING_ADMIN`**: Subscription state management, invoice review, and manual override grants.
3. **MFA by Default**: Founder panel accounts must use TOTP multi-factor authentication; sessions expire after 8 hours of inactivity.


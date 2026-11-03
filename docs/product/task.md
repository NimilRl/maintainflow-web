# task.md — Build plan (one task at a time; check off as done)

Rules: Plan mode first for any new phase → get approval → build ONE task → self-verify →
human confirms in browser → check it off here + log in memory.md → next.
Legend: [ ] todo · [~] in progress · [x] done · (▶) current.

ORDER IS A GUIDE, NOT A LAW. Phases capture DEPENDENCIES (e.g. Locations before Assets), but within
that, sequence for value + momentum and build it BETTER than MaintainX (see differentiation.md).
The owner's ranked priorities break any tie: free tier → speed → offline/consistency → simpler → reporting.

## Phase 0 — Setup
- [ ] 0.1 Scaffold Next.js + stack + orval codegen from real API (`src/lib/api/generated/`)
- [ ] 0.2 Auth: login page + token store + Bearer/refresh interceptor + protected shell
- [ ] 0.3 App Shell: Sidebar (grouped nav: WORK/OPTIMIZE/MANAGE) + Topbar + collapse + active state
- [ ] 0.4 Permission layer: role × accountType checks + conditional empty states
- [ ] 0.5 Shared components pass 1: MasterDetailLayout, DataTable(+ColumnSettings), FilterBar,
        ViewSwitcher, EntitySearchSelect, states (Loading/Empty/Error)

## Phase 1 — Reference data (dependencies first)
- [x] 1.1 Locations (hierarchical, list + create + edit, real API, needs human confirmation)
- [x] 1.2 Assets (hierarchical, depends on Locations; list + create + edit, real API, needs human confirmation)
- [x] 1.3 Categories (list + create + edit, real API, needs human confirmation)
- [x] 1.4 Vendors (list + create + edit, real API, needs human confirmation)
- [x] 1.5 Teams / Users (list + invite modal, real API, needs human confirmation)

## Phase 2 — Parts / Inventory
- [~] 2.1 Parts list (list + create + edit, real API, low stock badge + filter, needs human confirmation)
- [ ] 2.2 Stock engine (Available = InStock − Assigned − Committed; restock < min) + Restock modal
- [ ] 2.3 Stock transactions (audit trail → History tab)

## Phase 3 — Work Orders ⭐ (the core)
- [ ] 3.1 WO list — Table view (DataTable + ColumnSettings + inline status edit) + search + FilterBar
- [x] 3.2 WO views — Calendar & Workload (done, verified with live API & Playwright, needs human confirmation)
- [~] 3.3 New Work Order modal (create; assets/parts/vendors/assignees/recurrence/approval; needs human confirmation)
- [x] 3.4 WO Detail page — fields + status ACTIONS (start/complete/hold/cancel/approve/reject)
- [~] 3.6 WO Detail — Comments/activity feed (done, needs human confirmation) · sub-work-orders · attachments · `⋮` menu

## Phase 4 — Library & Plans
- [ ] 4.1 Procedures (+ AI builder) — Library
- [ ] 4.2 WO Templates (Library, tabbed create) + Template engine (field visible/required/readOnly)
- [ ] 4.3 Maintenance Plans + PM generation engine (schedule → spawn WO)

## Phase 5 — Intake & automation
- [ ] 5.1 Requests (→ convert to WO)
- [ ] 5.2 Automations + rule engine (if backend supports; else coordinate)
- [ ] 5.3 Meters

## Phase 6 — Insight & the rest
- [x] 6.1 Reporting / Dashboards (Recharts + 4 real analytics endpoints, needs human confirmation)
- [x] 6.2 Messages — Milestones F-A (Cleanup & hardening) and F-B (Mark-read & unread, monotonic, BroadcastChannel cross-tab sync) (done, verified with real NestJS backend, Playwright & Vitest, needs human confirmation) · F-C (Sync catch-up) next
- [ ] 6.3 Setup Center

## Phase 7 — Settings & org config (see MAINTAINX_SETTINGS.md)
- [~] ▶ 7.4b Permissions CONTRACT v1 (owner-authorized): default-off per-person full-replace overrides through shared mutator, review/guard/error mapping, and paginated role/override History; en/es/fr + rules/DOM tests + four gates. Visual confirmation pending.
- [x] 7.1 Settings shell (Org Settings tabs + My Account) (done, verified with 0 TS errors, needs human confirmation)
- [x] 7.2 General (org profile, prefs: language/currency/date/tz, import/export data) (done, needs human confirmation)
- [x] 7.3 Features: FeatureFlags (toggle modules → gate nav/routes) + FeatureLabels (rename entities org-wide) (done, needs human confirmation)
- [x] 7.4 Manage Teammates: Users (rates/visibility/scheduling) · Teams · Roles & Permissions (done, needs human confirmation)
- [x] 7.5 Customizations (email branding, session timeout, SSO) · Integrations (done, needs human confirmation)
- [x] 7.6 My Account: Profile Preferences · Notification Settings (event×channel matrix) · Sessions/Password (done, needs human confirmation)

## New entities to fold into the data model (from MAINTAINX_SETTINGS.md §5)
OrganizationSettings (featureFlags, featureLabels, workOrderPrefs, scheduling, rates, emailBranding) ·
Role (permissions) · PurchaseOrder · RequestPortal · Meter + MeterReading · CustomCostType/CustomTimeType ·
WorkOrderTimeEntry/CostEntry · CustomField · UserSession. Confirm each against the LIVE API before building
(API may not implement all yet — coordinate with backend owner; don't fake).

## Architectural notes (apply going forward)
- Time & Cost tracking on WOs is CORE (feeds WO detail + costs) — relevant to the WO detail work.
- Roles CONFIRMED: Administrator · Full User · Requester Only (+ custom). Use for RBAC gating.
- Feature flags/labels are architectural: eventually nav items + entity names should read from
  OrganizationSettings config, not hardcoded. Note where you hardcode so it's easy to switch later.

> Build shared components (Phase 0.5) alongside Phase 0 so every later page reuses them.
> Backend gaps (automations/meters/templates) → confirm with the API owner before those tasks.

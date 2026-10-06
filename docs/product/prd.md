# prd.md — MaintainFlow Web (product requirements)

## What it is
A multi-tenant **CMMS** (Computerized Maintenance Management System) web app — a MaintainX clone.
It helps maintenance teams move from **reactive → preventive** maintenance. Full page-by-page flow
lives in `aidocs/MAINTAINX_FLOW.md`; this file is the summary + MVP scope.

## Core loop
Work Orders are the center. Almost every entity has a "Use in New Work Order" action.
- 📋 Work Orders — the central unit of work (fix / inspect / maintain)
- 🔗 Assets — equipment (hierarchical parent→child)
- 🔩 Parts — inventory consumed by work orders (stock per location)
- 🔧 Maintenance Plans (PM) — schedules that auto-generate recurring work orders
- 📍 Locations — physical places (hierarchical)
- 👥 Teams / Users — who does the work, gated by role + accountType
- 🏢 Vendors · 📚 Library (templates) · ⚡ Automations · 📊 Reporting / Meters

## Users & permissions (two axes — MAINTAINX_FLOW §7)
- role: owner | admin | manager | technician | requester | operator
- accountType: Full User | Requester | Viewer (license/seat tier)
Non-permitted users see informational empty states, no create CTA. Server enforces; UI gating cosmetic.

## Entitlements
Plan codes FREE | CORE | PREMIUM (commercial labels map to these). Server enforces limits.

## MVP scope (build first, in this order — see task.md for the task list)
1. Foundation: auth + app shell (sidebar/topbar/nav) + permission layer + shared components
2. Locations (hierarchy) → 3. Assets (hierarchy) → 4. Categories · Vendors
5. Parts + stock engine + restock
6. ⭐ Work Orders — list (To Do/Table/Calendar/Workload) + detail + create modal + inline edits + status actions + time/cost + comments
7. Procedures + WO Templates (Library)
8. Maintenance Plans + PM generation
9. Requests (→ convert to WO)
Later / post-MVP: Automations, Meters, Reporting/Dashboards/Export, Messages, Setup Center, Settings.

## Business engines (logic to implement — MAINTAINX_FLOW §10)
Stock (Available = InStock − Assigned − Committed; restock when < min) · PM generation (schedule tick →
spawn WO from template) · Automation rule engine · Template engine (field visible/required/readOnly) ·
Permission engine (role × accountType) · Hierarchy engine (self-ref parentId trees) · QR/Barcode.

## Backend reality (see API_CONTRACT.md)
The real NestJS backend already provides: auth, users, sites(=facilities), assets, work-orders
(+lifecycle actions, timer, costs, comments, sub-WOs, links), preventive-maintenance, inventory,
analytics, attachments, categories, locations, vendors. Build the UI against these — no mocks.
Gaps in the backend vs this PRD (e.g. automations, meters, library templates) are post-MVP or
coordinate with the backend owner.

## Definition of done (every feature)
Real API wired · 4 states · role/accountType gating · responsive · dark mode · a11y AA · i18n keys ·
matches the MAINTAINX_FLOW page spec · human-confirmed in the browser.

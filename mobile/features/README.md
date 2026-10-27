# MaintainFlow Mobile — Feature Specifications Index

Companion mobile application specifications for MaintainFlow CMMS built with React Native, Expo, and NativeWind.

---

## Mobile Stack & Architecture Conventions

- **Framework**: Expo (SDK 52 / latest stable) with Expo Router v4 (file-based routing, native tab bar, stack navigation).
- **Styling**: NativeWind v4 (`nativewind@^4.0.1` / `^4.1.x`) paired with Tailwind CSS v3.4.x (using `nativewind/preset` in `tailwind.config.js`).
- **Language**: TypeScript (strict mode enabled).
- **High-Performance Lists**: `@shopify/flash-list` (with fallback to React Native `FlatList` for simple lists).
- **Bottom Sheets & Modals**: `@gorhom/bottom-sheet` (v4/v5) with backdrop components and gestures via `react-native-gesture-handler` and `react-native-reanimated` v3.
- **Forms & Validation**: `react-hook-form` with `@hookform/resolvers/zod` reusing shared Zod schemas from web `src/lib/api/generated/zod/`.
- **Server State & Caching**: `@tanstack/react-query` v5 with offline mutation queues and query persistence via `@tanstack/query-async-storage-persister`.
- **Secure Token Storage**: `expo-secure-store` for JWT access and refresh tokens.
- **Icons**: `lucide-react-native` matching web Lucide icons.
- **Theme Tokens**: Semantic CSS-like design tokens (`bg-background`, `bg-card`, `text-foreground`, `text-muted-foreground`, `border-border`, `bg-primary`, `text-success`, `text-warning`, `text-danger`, `text-info`, and `--section-*` variables). Controlled via a top-level Theme Provider supporting all 7 system themes (Warm Paper, Ocean, Graphite, Forest, Indigo, Slate, Burgundy) across light and dark color schemes without hardcoded hex values.

---

## Feature Specifications Index

| Feature | Purpose | Section & Color Token | Design Spec | API Spec | Status |
|---|---|---|---|---|---|
| `analytics` | Equipment reliability and maintenance performance reporting charts | Insights (`--section-insights-*`) | [feature_design_element.md](./analytics/feature_design_element.md) | [list_api.md](./analytics/list_api.md) | Drafted |
| `asset-collections` | Logical groupings and operational units for organizing assets | Equipment (`--section-equipment-*`) | [feature_design_element.md](./asset-collections/feature_design_element.md) | [list_api.md](./asset-collections/list_api.md) | Drafted |
| `assets` | Equipment hierarchy, status tracking, maintenance history, and barcode lookup | Equipment (`--section-equipment-*`) | [feature_design_element.md](./assets/feature_design_element.md) | [list_api.md](./assets/list_api.md) | Drafted |
| `attachments` | Shared file, document, photo, and inspection image upload and viewer | Shared Utility (`--section-*`) | [feature_design_element.md](./attachments/feature_design_element.md) | [list_api.md](./attachments/list_api.md) | Drafted |
| `audit` | Tamper-evident administrative activity and compliance audit trail | Admin (`--section-admin-*`) | [feature_design_element.md](./audit/feature_design_element.md) | [list_api.md](./audit/list_api.md) | Drafted |
| `auth` | User authentication, session management, password resets, and invite acceptance | Admin / Auth (`--section-admin-*`) | [feature_design_element.md](./auth/feature_design_element.md) | [list_api.md](./auth/list_api.md) | Drafted |
| `categories` | Classification tags for work orders, assets, and maintenance procedures | Admin (`--section-admin-*`) | [feature_design_element.md](./categories/feature_design_element.md) | [list_api.md](./categories/list_api.md) | Drafted |
| `company` | Multi-tenant organization profile, regional settings, and global defaults | Admin (`--section-admin-*`) | [feature_design_element.md](./company/feature_design_element.md) | [list_api.md](./company/list_api.md) | Drafted |
| `escalation-rules` | Automated SLA monitoring and notification escalation chains | Admin (`--section-admin-*`) | [feature_design_element.md](./escalation-rules/feature_design_element.md) | [list_api.md](./escalation-rules/list_api.md) | Drafted |
| `inventory` | Stock adjustments, low-stock warnings, and warehouse bin tracking | Supply (`--section-supply-*`) | [feature_design_element.md](./inventory/feature_design_element.md) | [list_api.md](./inventory/list_api.md) | Drafted |
| `locations` | Physical multi-tier facilities, buildings, rooms, and GPS geo-tagging | Equipment (`--section-equipment-*`) | [feature_design_element.md](./locations/feature_design_element.md) | [list_api.md](./locations/list_api.md) | Drafted |
| `maintenance-plans` | Preventive maintenance schedules, recurring routines, and trigger rules | Work (`--section-work-*`) | [feature_design_element.md](./maintenance-plans/feature_design_element.md) | [list_api.md](./maintenance-plans/list_api.md) | Drafted |
| `meters` | Cumulative operating metrics, odometer/runtime logs, and meter triggers | Equipment (`--section-equipment-*`) | [feature_design_element.md](./meters/feature_design_element.md) | [list_api.md](./meters/list_api.md) | Drafted |
| `notifications` | Real-time push, in-app alerts, assignment mentions, and status change notices | Shared Utility (`--section-*`) | [feature_design_element.md](./notifications/feature_design_element.md) | [list_api.md](./notifications/list_api.md) | Drafted |
| `parts` | Spare parts catalog, manufacturer part numbers, unit costs, and stock levels | Supply (`--section-supply-*`) | [feature_design_element.md](./parts/feature_design_element.md) | [list_api.md](./parts/list_api.md) | Drafted |
| `procurement` | Purchase orders, requisition workflows, vendor line items, and parts receiving | Supply (`--section-supply-*`) | [feature_design_element.md](./procurement/feature_design_element.md) | [list_api.md](./procurement/list_api.md) | Drafted |
| `public-portal` | External unauthenticated work request submission portal with QR landing | Work (`--section-work-*`) | [feature_design_element.md](./public-portal/feature_design_element.md) | [list_api.md](./public-portal/list_api.md) | Drafted |
| `reports` | Pre-built maintenance KPIs, cost breakdowns, and exportable summary tables | Insights (`--section-insights-*`) | [feature_design_element.md](./reports/feature_design_element.md) | [list_api.md](./reports/list_api.md) | Drafted |
| `requests` | Work requests intake, triage review, approvals, and conversion to work orders | Work (`--section-work-*`) | [feature_design_element.md](./requests/feature_design_element.md) | [list_api.md](./requests/list_api.md) | Drafted |
| `roles` | Role-based access control (RBAC), custom roles, and permission matrix | Admin (`--section-admin-*`) | [feature_design_element.md](./roles/feature_design_element.md) | [list_api.md](./roles/list_api.md) | Drafted |
| `search` | Global quick-switcher, barcode lookup, and unified entity search | Shared Utility (`--section-*`) | [feature_design_element.md](./search/feature_design_element.md) | [list_api.md](./search/list_api.md) | Drafted |
| `sites` | Multi-facility tenant site selection, site-level scoping, and user assignment | Admin (`--section-admin-*`) | [feature_design_element.md](./sites/feature_design_element.md) | [list_api.md](./sites/list_api.md) | Drafted |
| `teams` | Maintenance crews, shift teams, and multi-user assignment groupings | Admin (`--section-admin-*`) | [feature_design_element.md](./teams/feature_design_element.md) | [list_api.md](./teams/list_api.md) | Drafted |
| `users` | User accounts, profiles, workforce management, and site invites | Admin (`--section-admin-*`) | [feature_design_element.md](./users/feature_design_element.md) | [list_api.md](./users/list_api.md) | Drafted |
| `vendors` | Third-party suppliers, service contractors, contacts, and order histories | Supply (`--section-supply-*`) | [feature_design_element.md](./vendors/feature_design_element.md) | [list_api.md](./vendors/list_api.md) | Drafted |
| `webhooks` | Outbound event triggers, webhook subscription endpoints, and delivery logs | Admin (`--section-admin-*`) | [feature_design_element.md](./webhooks/feature_design_element.md) | [list_api.md](./webhooks/list_api.md) | Drafted |
| `work-order-templates` | Standardized procedure checklists, recurring task presets, and safety steps | Work (`--section-work-*`) | [feature_design_element.md](./work-order-templates/feature_design_element.md) | [list_api.md](./work-order-templates/list_api.md) | Drafted |
| `work-orders` | Core work order lifecycle, work checklists, time tracking, parts, and signatures | Work (`--section-work-*`) | [feature_design_element.md](./work-orders/feature_design_element.md) | [list_api.md](./work-orders/list_api.md) | Drafted |

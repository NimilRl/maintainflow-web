# architecture.md — MaintainFlow Web

## Stack
Next.js (App Router) · TypeScript strict · Tailwind + shadcn/ui · TanStack Query · Zustand ·
React Hook Form + Zod · orval (API codegen) · Recharts · lucide-react · next-intl · date-fns · pnpm.

## Folder structure (clean-code — see rules.md §1)
```
src/
  app/                      # routes (App Router). Pages COMPOSE features; little logic here.
    (auth)/login/
    (app)/                  # authenticated shell group
      work-orders/  assets/  parts/  locations/  ...
  features/<feature>/
    components/             # one component per file
    hooks/                  # one hook per file (wrap generated API hooks)
    types.ts               # feature types + zod
    index.ts               # public exports
  components/
    ui/                     # shadcn components (one per file)
    layout/                 # Sidebar, Topbar, AppShell, NavSection (reused every page)
    states/                 # Loading, Empty, Error
    shared/                 # DataTable, FilterBar, ViewSwitcher, MasterDetailLayout,
                            #   PictureUploader, EntitySearchSelect, PrioritySegmented, etc.
  lib/
    api/
      client.ts             # base config + auth interceptor (Bearer + refresh)
      generated/            # orval output — DO NOT hand-edit
    utils/                  # formatters (currency, date), helpers
    permissions.ts          # role × accountType checks
  stores/                   # authStore, siteStore (active site), uiStore
  i18n/                     # en/fr/es
```

## Data flow (real API)
`backend OpenAPI (/api/docs-json)` → **orval** → `src/lib/api/generated/` (typed hooks + zod) →
optional thin feature hook → screen. Components NEVER call fetch directly.
- Regenerate anytime the backend changes: `pnpm gen:api`.
- Auth interceptor in `client.ts`: attach Bearer; on 401 → refresh once → retry → else logout.

## Shared components (build once in Foundation — ../product/MAINTAINX_FLOW.md §6)
MasterDetailLayout · DataTable (+ ColumnSettingsPanel) · FilterBar · ViewSwitcher ·
EntitySearchSelect · ParentEntityPicker · PrioritySegmented · PictureUploader · FileAttach ·
QRCodeField · ColorPicker · UseInNewWorkOrderButton. These repeat across 5+ pages — reuse, don't duplicate.

## Recurring layouts (../product/MAINTAINX_FLOW.md §5)
Master-detail 2-pane (Assets, Parts, Categories, Locations, Vendors, Procedures, Automations) ·
Table view (Work Orders, Teams/Users) · Full-page create flows (Maintenance Plan, WO Template,
Procedure) · Slide-over/centered modals (New WO/Asset/Part/Location/Vendor/Category, Restock).

## State
- Server state: TanStack Query (cache, loading/error/empty come from here).
- Client state: Zustand — authStore (tokens/user), siteStore (active_site_id), uiStore (filters, view mode, sidebar).
- active_site_id lives in Zustand/session, NEVER in the JWT.

## Hierarchies
Assets, Locations, Sub-Work-Orders use self-referencing parentId → render as drill-in trees.

## Env
`.env.local` (gitignored): `NEXT_PUBLIC_API_BASE_URL=https://eliteserver.tail46b86c.ts.net:8443`.
Demo login for manual testing only, never in source.

## Caveats
Tailscale reachability (dev machine must reach `.ts.net`) · CORS must allow the web origin ·
API is source of truth over docs/ for data shapes (Sites=Facilities; status via action endpoints;
some enums typed as object — confirm values in `/api/docs`).

# 🛠️ MaintainX Clone — Master Build Spec

> **Purpose:** A complete, AI-coding-ready blueprint to rebuild the MaintainX CMMS web app.
> **How to use:** Feed this whole file to your AI coding tool as context, then build section by section (see the Build Order at the bottom). Each page section is self-contained enough to paste on its own.
> **What this is:** A CMMS (Computerized Maintenance Management System) — it tracks work orders, assets, parts, and preventive maintenance for facilities/equipment teams.

---

## 📚 Table of Contents

1. [Product Summary](#1-product-summary)
2. [Suggested Tech Stack](#2-suggested-tech-stack)
3. [Global App Shell](#3-global-app-shell)
4. [Full Navigation Map / Sitemap](#4-full-navigation-map--sitemap)
5. [Design System Notes](#5-design-system-notes)
6. [Shared / Reusable Components](#6-shared--reusable-components)
7. [Permissions & Roles](#7-permissions--roles)
8. [Page-by-Page Spec](#8-page-by-page-spec)
9. [Complete Data Model](#9-complete-data-model)
10. [Core Business Logic / Engines](#10-core-business-logic--engines)
11. [Build Order](#11-build-order)
12. [Open Questions / Not-Yet-Captured](#12-open-questions--not-yet-captured)

---

## 1. Product Summary

**MaintainX** helps maintenance teams move from *reactive* → *preventive* maintenance.

Core loop:
- 📋 **Work Orders** — the central unit of work (fix / inspect / maintain something)
- 🔗 **Assets** — the equipment work is done on (hierarchical: parent → child)
- 🔩 **Parts** — inventory consumed by work orders (stock tracked per location)
- 🔧 **Maintenance Plans** — schedules that auto-generate recurring work orders
- 📍 **Locations** — physical places (hierarchical) where assets/work live
- 👥 **Teams / Users** — who does the work, gated by roles
- 🏢 **Vendors** — external suppliers/service providers
- 📚 **Library** — reusable Work Order + Procedure templates
- ⚡ **Automations** — condition-triggered actions
- 📊 **Reporting / Meters** — analytics + usage tracking

**Everything connects to Work Orders.** Almost every entity has a `Use in New Work Order` action.

---

## 2. Suggested Tech Stack

Vibe-coding friendly, matches the app's shape:

| Layer | Recommendation | Why |
|---|---|---|
| Frontend | React + TypeScript | Component-heavy, lots of shared UI |
| Styling | Tailwind CSS | Fast, matches clean utility-based look |
| UI kit | shadcn/ui or Radix | Modals, dropdowns, tabs, toggles out of the box |
| State/Data | TanStack Query + Zustand | Server cache + light client state (filters, views) |
| Backend | Node/Express **or** Next.js API routes | Simple REST |
| DB | PostgreSQL + Prisma | Relational — this app is *heavily* relational + hierarchical |
| Auth | Clerk / Auth.js | Roles + invites + magic links |
| File storage | S3-compatible | Pictures/files on almost every entity |
| Realtime (optional) | WebSockets | Inline status edits, messages |

**Note:** hierarchies (assets, locations, sub-work-orders) → use a `parentId` self-reference on those tables.

---

## 3. Global App Shell

Persistent frame wrapping every page (except full-screen create flows).

### Top Bar
- 🔔 **Trial/billing banner** (dismissible) → message + `Add Billing Info` button + `✕`. Hidden once billing added.

### Left Sidebar (collapsible)
- 🔷 Logo `X` + workspace name + collapse toggle
- 🟢 **Setup Center** (onboarding, green active dot)

**Grouped, collapsible nav sections:**

| Group | Items |
|---|---|
| **WORK** | Work Orders · Requests · Messages |
| **OPTIMIZE** | Reporting `›` (submenu) · Automations · Meters |
| **MANAGE** | Assets · Parts Inventory · Maintenance Plans · Library `›` (submenu) · Categories · Locations · Teams / Users · Vendors |

- Footer: `Support ?` · user avatar block → ⚙️ Settings `›`

**Nested submenus:**
- **Reporting** → Work Orders · Asset Health · Reporting Details · Recent Activity · Export Data · Dashboards
- **Library** → Work Orders (templates) · Procedures

**Behavior:**
- Section headers collapse/expand (`⌄`)
- Active item highlighted (light blue bg)
- Sidebar collapses to icon-rail

---

## 4. Full Navigation Map / Sitemap

```
/setup-center                     Setup Center (onboarding)
│
├─ WORK
│  ├─ /work-orders                Work Orders  (views: To Do | Table | Calendar | Workload)
│  ├─ /requests                   Requests
│  └─ /messages                   Messages
│
├─ OPTIMIZE
│  ├─ /reporting
│  │  ├─ /reporting/work-orders
│  │  ├─ /reporting/asset-health
│  │  ├─ /reporting/details
│  │  ├─ /reporting/recent-activity
│  │  ├─ /reporting/export
│  │  └─ /reporting/dashboards
│  ├─ /automations                Automations  (Panel View, master-detail)
│  └─ /meters                     Meters
│
└─ MANAGE
   ├─ /assets                     Assets  (Panel View, master-detail, hierarchical)
   ├─ /parts                      Parts Inventory  (master-detail, tabs: Details/Insights/History)
   ├─ /maintenance-plans          Maintenance Plans
   │  └─ /maintenance-plans/new   (full-page create flow)
   ├─ /library
   │  ├─ /library/work-orders     Work Order Templates
   │  │  └─ /new                  (full-page, tabbed: Template / Settings)
   │  └─ /library/procedures      Procedure Library
   │     └─ /new                  (full-page, "Build with AI")
   ├─ /categories                 Categories  (master-detail)
   ├─ /locations                  Locations  (master-detail, hierarchical)
   ├─ /teams-users                Teams / Users  (tabs: Users / Teams)
   │  └─ /invite                  Invite Users flow
   └─ /vendors                    Vendors  (master-detail)
```

---

## 5. Design System Notes

Clean, modern, light SaaS aesthetic.

| Token | Value / Notes |
|---|---|
| Primary | Blue (`~#2563EB`) — buttons, links, active states |
| Active nav bg | Light blue tint |
| Danger/High | Red (badges, overdue dates, `−` stepper) |
| Success | Green (toggles on, `+` stepper) |
| Warning/Critical | Orange (`Critical` part type) |
| Surface | White cards on light gray page bg |
| Radius | Rounded (`~8px` inputs/cards, pill badges) |
| Overdue rule | Due dates render **red** when past due |

**Recurring UI shapes:**
- **Master-detail 2-pane** layout (list left, detail right) — used on Assets, Parts, Categories, Locations, Vendors, Procedures, Automations
- **Table view** — used on Work Orders, Teams/Users
- **Full-page create flows** — Maintenance Plan, WO Template, Procedure
- **Slide-over / centered modals** — New WO, New Asset, New Part, New Location, New Vendor, New Category, Restock

**Common controls:**
- 🔀 **View switcher** dropdown (`Panel View ⌄` / `Table View ⌄`)
- 🔍 Search bar (per page, scoped)
- **Filter bar** — quick-filter chips + `Add Filter` + `My Filters` (saved)
- ⚙️ Settings gear → column config panel
- `Sort By: <field>: <direction> ⌄`
- Split-caret buttons (`+ New X ▼`) for extra create options
- Per-row inline-editable dropdowns (status, part status)
- 🔗 copy-link icon on detail headers
- `⋮` overflow menus
- Progress rings / bars for completion

---

## 6. Shared / Reusable Components

**Build these once, reuse everywhere.** Spotted across 5+ create forms:

| Component | Used in |
|---|---|
| `<PictureUploader>` "Add or drag pictures" | WO, Asset, Part, Location, Vendor, Restock |
| `<FileAttach>` "Attach files" | WO, Asset, Part, Location, Vendor |
| `<QRCodeField>` input + "Generate Code" | Asset, Part, Location |
| `<EntitySearchSelect>` typeahead dropdown | Everywhere (Location, Asset, Parts, Vendors, Teams, Categories…) |
| `<ParentEntityPicker>` (hierarchy link) | Asset (Parent Asset), Location (Parent Location) |
| `<PrioritySegmented>` None/Low/Medium/High | WO, WO Template |
| `<ColorPicker>` preset swatches | Category (icons), Vendor (color) |
| `<MasterDetailLayout>` list + detail pane | Assets, Parts, Categories, Locations, Vendors, Procedures, Automations |
| `<FilterBar>` chips + Add Filter + My Filters | Every list page |
| `<ViewSwitcher>` | Work Orders, Assets, Parts, Locations, Vendors, Automations, Procedures |
| `<UseInNewWorkOrderButton>` floating CTA | Part, Category, Location, Vendor, Procedure detail |
| `<DataTable>` sortable, configurable columns, paginated | Work Orders, Teams/Users |
| `<ColumnSettingsPanel>` drag-reorder, show/hide, page size | Work Orders |

---

## 7. Permissions & Roles

**Confirmed real** (Requests page showed a "you do not have permission" gate).

**Two independent axes:**

```
User.role         → Administrator | (Manager? | Technician? — TBD)
User.accountType  → Full User | Requester | Viewer | (TBD)   ← license/seat tier
```

- `accountType` gates features + likely maps to billing seats
- Pages render **different states per permission** (e.g. Requests empty-state has no "add" button for non-admins)
- **Build:** a permission-check layer wrapping create/edit/delete actions + conditional empty states

---

## 8. Page-by-Page Spec

### 8.0 Setup Center *(onboarding home)*

**Purpose:** phased guided onboarding (reactive → preventive).

**Layout:** 2-column (checklist + right rail).

**Main — phased accordion:**
- **Phase 1** · Reactive Maintenance · "Build the Foundation"
  - Self-Led Implementation Training (`Optional`, 1h 45m)
  - Locations *(x of 5 added)* — 5 min — progress ring
  - Assets — 5 min — progress ring
  - Team Members — 5 min — progress ring
  - *→ 3 required steps · 15 min*
- **Phase 2** · Preventive Maintenance · "Reduce Downtime" *(2 required · 20 min)*

**Right rail:**
- Your Progress (bar, `%`, `x/5 Steps`, "N steps left")
- "Start with reactive maintenance" (collapsible)
- New User Program card → `Register Now`
- Help Center → `Check the documentation` · `Contact support`

**Logic:** each step tracks completion → drives progress % + rings. Steps deep-link to real pages.

---

### 8.1 Work Orders ⭐ (central page)

**Header:** title + `ViewSwitcher` · `Search Work Orders` · `+ New Work Order ▼`

**Views (switcher):** To Do · **Table** (default) · Calendar · Workload

**Filter bar:** Assigned To · Due Date · Location · Priority · `+ Add Filter` · `My Filters` · export · ⚙️ settings

**Table — full column set (all sortable unless noted, configurable):**

| Column | Type / Notes |
|---|---|
| ☑️ select | select-all + per-row |
| Title | text + type icon |
| ID | `#1` |
| Status | inline dropdown, 🔒 lock icon, e.g. `Open` |
| Priority | badge — None/Low/Medium/High (High = 🔴↑) |
| Part Status | inline dropdown, e.g. `Issued` |
| Part Availability | `—` when none |
| Work Type | `Reactive` / `Preventive` |
| Assigned To | user |
| Categories | tags |
| Asset | ref |
| Asset Status | ref-status |
| Criticality | text |
| Location | ref |
| Created By | user + avatar |
| Created On | date |
| Updated On | date |
| Due Date | datetime — **red if overdue** |
| Recurrence | text |
| Attached Procedure | ref |

**Footer:** `Results per page` · `‹ 1 ›`

**⚙️ Settings panel (gear → slide-over):**
- `Clear All`
- Results per page: 25 / 50 / 75 / 100
- Options (toggles): Unread first · Show upcoming Work Orders · Show deleted Work Orders · Show full date and time
- Column options: drag-reorder + show/hide (Title locked) + add-from-list picker · `Apply`

**Interactions:** status & part-status editable inline · row click → WO detail · saved views persist per user.

**➕ Modal — New Work Order** (only Title required):
`What needs to be done?*` · Pictures · Description · Sub-Work Orders (`+ Add`) · Location · Asset · Procedure (`+ Add Procedure`) · Assign to · Estimated Time (Hrs/Min) · Due Date · Start Date · Recurrence (`Does not repeat`) · Work Type (`Reactive`) · Priority (segmented) · Files · Parts · Categories · Vendors · `Create`

> Sub-Work Orders = recursive WorkOrder relation (parent/child).

---

### 8.1b Work Order — Detail Page ⭐⭐ (opens on row click)

**The heart of the app.** Full-screen/slide-over detail of one work order.

**Overdue banner** (red, top): "Overdue since `<date>`" + `✕` — shows only when overdue.

**Header:** title + 🔗 · calendar/overdue subtitle · `💬 Comments` · `✏️ Edit` · `⋮` overflow

**Status control** (segmented buttons, click to transition):
```
Open · On Hold · In Progress · Done
```
- Right: `🔗 Share Externally` (external vendor link)

**Field grid:**
| Field | Notes |
|---|---|
| Due Date | red + `⏰ Overdue` when past |
| Priority | badge (`High`) |
| Work Order ID | `#1` |
| Assigned To | user avatar |
| Description | text |
| Estimated Time | `1h` |
| Work Type | `Reactive` |
| Part Status | inline dropdown (`Issued`) |

**💰 Time & Cost Tracking section:**
- **Parts (N)** table → Part · Location · Quantity · Unit Cost · `Add / Edit ›`
  - subtotal row: **Parts Cost** (`$60.00`)
- **Time** → total (`10h 30m 00s ›`) · **Time Cost** (`$105.00`)
- **Other Costs** → `Add ›`
- **Total Work Order Cost** (highlighted) → `$165.00`

```
TotalWorkOrderCost = PartsCost + TimeCost + OtherCosts
PartsCost = Σ(quantity × unitCost)   // unit cost can be WO-level override
TimeCost  = logged time × hourly rate
```

**Meta:** Created by `dp` on `<date>` · Last updated on `<date>`

**💬 Comments / Activity feed** (bottom — combined comment box + audit log):
- Composer: `Write a comment…` · 📎 attach · `Send`
- **Chronological activity stream** — every action auto-logged with actor + timestamp:
  - "Reopened the work order." · "Set the priority to High." · "Set the start/due date to …"
  - "Changed N part attached…" · "Completed the work order." (green highlight)
  - "Started progress…" · "Put the work order on hold." · "Logged time 10h 30m 00s (Other: …)"
  - "Work order external link activated/deactivated." · "Created work order"

**⚡ Build logic → ACTIVITY LOG is first-class**
```
Every state change / field edit / time log / status transition
  → writes a WorkOrderActivity entry (actor, action, payload, timestamp)
Comments and system events share ONE timeline (like Linear/Jira).
"Done" status can be reopened → generates a "Reopened" entry.
```

---

### 8.2 Requests

**Purpose:** intake queue → convert to Work Orders.

**Header:** title · `Search Requests`
**Filter bar:** Asset · Location · Priority · Status · `+ Add Filter`

**Empty state:** inbox illustration + "Start adding Requests to `<workspace>`". **Permission-gated** — non-admins see: *"You do not have permission to add Requests…"* (no create button).

> Requests likely mirror WO fields and convert into a WorkOrder.

---

### 8.3 Automations

**Purpose:** condition-triggered actions ("if X then create task/WO").

**Header:** title · `Panel View ⌄` · `+ New Automation`
**Filter bar:** `Enabled` (toggle) · Asset · Meter · `Reset Filters`

**Layout:** master-detail
- Left: automation cards (⚡ icon + name + asset + location)
- Right: empty state — animated ▶️ play → 🔀 branch → ⚡ action graphic + "Start building automated workflows" + `+ New Automation`

**Rule engine:**
```
Automation = TRIGGER (condition) → ACTION
scope: Asset | Meter | Location
state: Enabled/Disabled
shape: event(play) → condition(branch) → action
```

---

### 8.4 Assets

**Purpose:** equipment registry, **hierarchical** (parent → child).

**Header:** title · `Panel View ⌄` · `Search` · `+ New Asset ▼`
**Filter bar:** Criticality · Status · Downtime Reason · Downtime Type · Asset Types · Asset · `+ Add Filter` · `My Filters`
**Sort:** `Name: Ascending ⌄`

**Layout:** master-detail. Empty state shows a **hierarchy tree** illustration (parent → 3 children).

> Downtime tracking is first-class (2 dedicated filters).

**➕ Modal — New Asset** (only Name required):
`Asset Name*` · Asset Types · Pictures · Files · Location (`General`) · Criticality · Description · Year · **Manufacturer** (search-or-customize) · **Model** (🔒 disabled until Manufacturer set — *dependent field*) · Serial Number · Teams in Charge · QR Code/Barcode (`Generate Code`) · Vendors · Parts · **Parent Asset** · `Create`

**Key logic:**
```
Model.enabled = Manufacturer != null
Model.options = manufacturer-specific
```

---

### 8.5 Parts Inventory

**Purpose:** inventory, **stock tracked per location**.

**Header:** title · `Panel View ⌄` · `Search parts…` · `+ New Part ▼`
**Promo banner:** `✨New` inventory-management tip (dismissible)
**Filter bar:** Find by name · Needs Restock · Part Types · Location · Asset · Vendor · Area · `+ Add Filter` · `My Filters`

**Layout:** master-detail
- Left: cards (⚙️ icon + name + `At <location>` + `N units`)
- Right: **Part Detail** — title + 🔗 · `+ Restock` · `✏️ Edit` · `⋮` · floating `Use in New Work Order`
  - Tabs: **Details** · Insights · History

**Details tab:**
- Unit Cost · Part Type (`Critical`, orange)
- **Stock box:** In Stock · Assigned · Committed (⌄ expandable) · Available
- Min in Stock · Max in Stock
- **Location table:** Location · Area · Units · Min · Max *(per-location rows)*
- Description · QR/Barcode (`Add`) · Assets (`Add Assets`) · Vendors · Created/Updated meta

**Stock math:**
```
Available    = InStock − Assigned − Committed
NeedsRestock = InStock < Minimum
Stock is tracked PER (location + area) — a part can live in many places
```

**🔄 Modal — Restock Items:** quantity stepper (`−` red / input / `+` green — allows deduct too) · Location · note · Add Pictures/Files · `Confirm Restock` (disabled until qty≠0). → writes a **StockTransaction** feeding the History tab.

**➕ Modal — New Part** (only Name required):
`Part Name*` · Pictures · Unit Cost · Description · QR/Barcode (`Generate Code`) · Part Types · **Stock row** (Location `General` · Area · Units `0` · Min `1` · Max) · `+ Add location 🔒` (multi-location, lock may = premium) · Assets · Teams in Charge · Vendors · Files · `Create`

---

### 8.6 Maintenance Plans

**Purpose:** PM engine — schedules that auto-generate recurring work orders. Supports **time-based OR usage-based** (meter) schedules.

**Empty state:** "Plan ahead with Maintenance Plans" + `+ New Maintenance Plan` + `Learn More ↗`

**➕ Full-page — New Maintenance Plan** (own route):
- `‹` back · title `Untitled plan*`
- **Accordion sections:**
  - 🔗 **Asset** — "Choose the asset where this plan will apply" → Select Asset (search)
  - 📅 **Schedule** — "Specify how often work orders will be created" → Recurrence dropdown
  - 📋 **Work Orders details** — "Set the default details each WO will include" → `+ Add work order details` (embeds a WO-template mini-form)
- Footer: `Preview` (shows generated schedule) · `Create`

**PM logic:**
```
MaintenancePlan = Asset + Schedule + WO-template
on each recurrence tick → spawn a WorkOrder pre-filled from the template
Schedule: time-based (every N days/wks/mos) OR usage-based (meter every N units)
Preview = upcoming generated WO dates
```

---

### 8.7 Library ▸ Work Order Templates

**Purpose:** reusable WO blueprints → create WOs faster.

**Header:** title · `Search Work Order Templates` · `+ New Work Order Template`
**Filter bar:** Relevant Teams · Location · Asset · Asset Types · Category · Procedure · `+ Add Filter`
**Empty state:** "Create your first Work Order Template."

**➕ Full-page — New WO Template** (tabbed: **Work Order Template** / **Settings** · `Continue`):

**⭐ Per-field controls** — every field carries:
- 👁️ show/hide toggle
- ☑️ `Required Field`
- some also ☑️ `Read Only`

**Sections (accordion):**
- **Summary:** Title* · Attachments · Description · Estimated Time (`+ Specify`)
- **Work Information:** Procedure (`+ Add`) · Assignees · Priority (segmented, can be Read Only)
- **Details:** Locations · Assets · Asset Types (*"assets sharing a type can use this template"*) · Parts · Categories · Vendors

**Template logic:**
```
TemplateField = { key, value?, visible, required, readOnly }
Using template to create a WO stamps values + enforces required/readonly
Asset Types link = template auto-available to matching assets
```

---

### 8.8 Library ▸ Procedures (Procedure Library)

**Purpose:** reusable forms / checklists / inspections attached to WOs.

**Header:** title · `Panel View ⌄` · `Search Procedure Templates` · `+ New Procedure Template`
**Filter bar:** Category · Teams in Charge · Location · Asset · `+ Add Filter`

**Layout:** master-detail
- Left: `My Templates` — cards (✅ icon + name + `N field(s)`)
- Right: **Procedure Detail** — title · `✏️ Edit` · `⋮` · floating `Use in New Work Order`
  - Tabs: **Fields** · Details · History
  - Fields tab shows built fields (e.g. text input)

**➕ Full-page — New Procedure** (own route):
- **🤖 "Build a Procedure with AI"**
  - Title · Asset · Type · Frequency · Describe your procedure (textarea) · Attach manuals/checklists (`Upload…`) · `Build Procedure` (AI drafts it)
- Alt paths: `Browse Templates` (Procedure Hub) · `Create Manually` (field-by-field)

**AI logic:**
```
input: title + asset + type + frequency + description + uploaded docs
→ LLM drafts structured procedure (typed fields/steps) → user edits
field types: text, number, checkbox, inspection, signature, … (extensible)
```

---

### 8.9 Categories

**Purpose:** cross-cutting tags for WOs / procedures.

**Header:** title · `Search Categories` · `+ New Category`

**Layout:** master-detail
- Left: colored-icon + name list. **Seeded set:** Damage · Electrical · Inspection · Mechanical · Preventive · Project · Refrigeration · Safety · Standard Operating Procedure
- Right: **Category Detail** — title + 🔗 · `✏️ Edit` · `⋮` · Created By meta · `Use in New Work Order`

**➕ Modal — New Category:** `Category Name*` · Category Icons (9 presets + `Upload custom icon`) · Description · `Create`

---

### 8.10 Locations

**Purpose:** physical facilities/areas, **hierarchical** (sub-locations).

**Header:** title · `Panel View ⌄` · `Search Locations` · `+ New Location ▼`
**Filter bar:** Teams in Charge · Asset · Part · Procedure · `+ Add Filter`

**Layout:** master-detail
- Left: cards (image + name + address). Sub-locations shown as `N Sub-Location ›` (drill-in)
- Right: **Location Detail** — title + 🔗 · `✏️ Edit` · `⋮` · Address (linked) · Description · Image · Team in Charge · QR/Barcode · `Use in New Work Order`

**➕ Modal — New Location:** `Location Name*` · Pictures · Address · Description · Teams in Charge · QR/Barcode (`Generate Code`) · Files · Vendors · **Parent Location** · `Create`

---

### 8.11 Teams / Users

**Header:** title · `Search Users` · `+ Invite Users ▼`
**Tabs:** **Users** · Teams

**Users table:** Full Name (avatar) · Role (`Administrator`) · Teams (tag) · Last Visit (`Today`) · `⋮` · pagination.

**➕ Flow — Invite Users** (own route):
- Rows: Full Name · Mobile Phone or Email · Account Type (`Full User ⌄`) · `✕`
- `+ Add another` (bulk) · `Notify invitees` toggle · `Send Invite` · `Get an invite link to share`

**Logic:**
```
User.role        = Administrator | … (permission tier)
User.accountType = Full User | Requester | Viewer | … (license/seat tier)
Invite: by phone OR email · bulk · notify toggle · shareable link
```

---

### 8.12 Vendors

**Purpose:** external suppliers/service providers.

**Header:** title · `Panel View ⌄` · `Search Vendors` · `+ New Vendor`
**Filter bar:** Asset · Location · Part · Vendor Types

**Layout:** master-detail
- Left: cards (colored avatar + name + `N contacts`)
- Right: **Vendor Detail** — title + 🔗 · `✏️ Edit` · `⋮` · Description · **Contact List** (`+ New Contact`) · **Parts (N)** (linked) · Vendor Type (`Distributor`) · Created meta · `Use in New Work Order`

**➕ Modal — New Vendor:** `Vendor Name*` · Pictures · Vendor Color (8 swatches) · Description · Contact List (`+ New Contact`) · Files · Locations · Assets · Parts · Vendor Types · `Create`

---

### 8.13 Messages

**Purpose:** in-app team chat (Slack-lite).

**Header:** title · `Search or start a new… (⌘+K)` · `+ New Message`
**Tabs:** **Messages** · **Threads**

**Layout:** master-detail
- Left: conversation list — avatar + name + last-message preview + date
  - Types: 1:1/team convos (e.g. `Abc` "Team-only conversation") + `All Team` (group, 👥 icon)
- Right: **Conversation pane** — header (avatar + name + `View Conversation Information` + 🔔 + `⋮`) · message stream · composer (📎 attach · `Write a message…` · `Send`)
- Empty convo: "Go ahead and write the first message!"

```
Conversation → id · name · type(oneOnOne|team|allTeam) · members[] · messages[]
Message → id · conversation · sender→User · body · attachments[] · sentAt
Threads = threaded replies off a message
"All Team" = org-wide auto-created channel
```

---

### 8.14 Meters

**Purpose:** track asset usage readings → feed usage-based Maintenance Plans + Automations.

**Header:** title · `Panel View ⌄` · `Search Meters` · `⚙️ Manage Integrations` · `+ New Meter`
**Filter bar:** Asset · Location · Meter Type · `+ Add Filter`

**Layout:** master-detail (`Sort By: Name ⌄`)
- Left: cards — 📏 icon (+ 📶 if automated) + name (`ytuy`) + asset + location + unit (`Miles`)
- Right: **Meter Detail**
  - Title · asset/location subline · `✏️ Edit` · `⋮`
  - **Readings** chart ℹ️ + time-range toggles: `1H · 1D · 1W · 1M · 3M · 6M · 1Y · Custom` · empty = "No readings yet."
  - **Meter Details:** Source (`REST API` / manual) · Measurement Unit (`Miles`) · Last Reading · Operating range

**➕ Full-page — New Meter:**
| Field | Detail |
|---|---|
| ✅ Meter Name | **Required** |
| Meter Type | segmented: **Manual** / **Automated** (📶) |
| Description | textarea |
| ✅ Measurement Unit | search-or-customize |
| Asset | search-select |
| Location | search-select |
| Reading Frequency | `Every [N] [None/day/week/…]` |
| Additional Info | Add Pictures/Files |
| — | `Create` |

**⚡ Build logic → METERS**
```
Meter.source = Manual (user logs readings) | Automated (REST API / integration push)
Readings feed: usage-based MaintenancePlan triggers + Automation conditions
"Manage Integrations" = connect external data source for automated readings
Reading frequency = reminder cadence for manual meters
```

---

### 8.15 Pages still captured only by name

- **Reporting** sub-pages (6) — Work Orders, Asset Health, Reporting Details, Recent Activity, Export Data, Dashboards
- **Teams** tab + New Team form
- *(Settings fully covered in the companion `Settings-Spec.md`)*

---

## 9. Complete Data Model

> PostgreSQL/Prisma-style. Hierarchical tables use a self-referencing `parentId`.

### WorkOrder ⭐
```
id · title(req) · description · pictures[] · files[]
status(Open|…) · priority(None|Low|Medium|High)
partStatus(Issued|…) · partAvailability · workType(Reactive|Preventive|…)
criticality · isLocked · isUnread · isDeleted
estimatedHours · estimatedMinutes
startDate · dueDate(datetime) · recurrence
createdBy→User · createdOn · updatedOn
// relations
assignedTo→User · location→Location · asset→Asset
procedure→Procedure · parts[]→Part · categories[]→Category
vendors[]→Vendor · parentWorkOrder→WorkOrder (sub-orders)
maintenancePlan→MaintenancePlan (if auto-generated)
externalLinkActive(bool)
// cost roll-up (detail page)
partsCost · timeCost · otherCosts[] · totalCost (derived)
```

### WorkOrderActivity (comments + audit log — one timeline)
```
id · workOrder→WorkOrder · actor→User · timestamp
kind(comment | statusChange | fieldChange | timeLog | partChange |
     externalLink | created | reopened | completed)
body?           // for comments
payload?        // e.g. {field, from, to} or {minutes, note}
attachments[]
```

### WorkOrderTimeEntry / WorkOrderPartLine / WorkOrderOtherCost
```
TimeEntry → workOrder · user · seconds · timeType · note · loggedAt
PartLine  → workOrder · part→Part · location → quantity · unitCost(override?)
OtherCost → workOrder · label · amount · costType
```

### Request
```
id · title · description · asset→Asset · location→Location
priority · status · requestedBy→User · createdOn
convertedWorkOrder→WorkOrder (nullable)
```

### Asset (hierarchical)
```
id · name(req) · assetType→AssetType · pictures[] · files[]
location→Location · criticality · status
description · year · manufacturer · model · serialNumber
qrCode · parentAsset→Asset · childAssets[]→Asset
downtimeReason · downtimeType · downtimeHistory[]{start,end,reason,type}
// relations
teamsInCharge[]→Team · vendors[]→Vendor · parts[]→Part
workOrders[]→WorkOrder · meters[]→Meter
```

### Part
```
id · name(req) · pictures[] · files[] · unitCost · description
qrCode · partType(Critical|…)
stockLevels[]{ location→Location, area, unitsInStock, minimum, maximum }
// derived: inStock, assigned, committed, available
assets[]→Asset · teamsInCharge[]→Team · vendors[]→Vendor
createdBy→User · createdOn · updatedBy · updatedOn
```

### StockTransaction (powers Part History)
```
id · part→Part · type(restock|deduct|assign|commit)
quantityDelta · location→Location · note · media[]
actor→User · timestamp
```

### MaintenancePlan
```
id · title(req) · asset→Asset · isActive
schedule{ type(time|usage), recurrence, meterTrigger→Meter? }
workOrderTemplate{ description, priority, workType, assignedTo,
                   procedure, estimatedTime, parts[], categories[] }
generatedWorkOrders[]→WorkOrder · createdBy→User · createdOn
```

### WorkOrderTemplate
```
id · title(req) · relevantTeams[]→Team · assetTypes[]→AssetType
fields[]{ key, value?, visible, required, readOnly }
// field keys: attachments, description, estimatedTime, procedure,
//   assignees, priority, locations, assets, parts, categories, vendors
settings{ … }
```

### Procedure / ProcedureTemplate
```
id · name · category→Category · teamsInCharge[]→Team
location→Location · asset→Asset · type · frequency
createdVia(AI|template|manual)
fields[]→ProcedureField
```
### ProcedureField
```
id · label · type(text|number|checkbox|inspection|signature|…) · value · required
```

### Automation
```
id · name · enabled
trigger{ type, condition, source(Asset|Meter|Location) }
action{ type(createWorkOrder|assignTask|notify|…) }
scope{ asset→Asset?, meter→Meter?, location→Location? }
```

### Meter
```
id · name · meterType(Manual|Automated) · source(manual|REST_API|integration)
measurementUnit · description · pictures[] · files[]
asset→Asset · location→Location
readingFrequency{ every, unit } · operatingRange · lastReading
readings[]→MeterReading
```
### MeterReading
```
id · meter→Meter · value · readAt · readBy→User (manual) | source (automated)
```

### Conversation / Message (Messages page)
```
Conversation → id · name · type(oneOnOne|team|allTeam) · members[]→User · messages[]
Message      → id · conversation · sender→User · body · attachments[] · sentAt
               threadParent→Message? (Threads tab)
```

### Location (hierarchical)
```
id · name(req) · pictures[] · address · description
teamsInCharge[]→Team · qrCode · files[] · vendors[]→Vendor
parentLocation→Location · subLocations[]→Location
// relations: assets[], parts[], procedures[], workOrders[]
createdBy→User · createdOn
```

### Category
```
id · name(req) · icon(preset|customUpload) · iconColor · description
createdBy→User · createdOn
```

### Vendor
```
id · name(req) · pictures[] · color · description
contacts[]→VendorContact · files[] · vendorType→VendorType
locations[]→Location · assets[]→Asset · parts[]→Part
createdBy→User · createdOn
```
### VendorContact
```
id · name · phone · email · role · vendor→Vendor
```

### User
```
id · fullName · email · phone · avatar
role(Administrator|…) · accountType(FullUser|Requester|Viewer|…)
teams[]→Team · lastVisit · status(active|invited)
```

### Team
```
id · name · members[]→User
```

### Type tables (same shape)
```
AssetType · PartType · VendorType  → { id, name, description }
```

### UserView (saved list config)
```
id · user→User · page · columns[]{key,visible,order} · pageSize · toggles{} · filters{}
```

### Permission / Role
```
role → { canAddRequests, canAddWorkOrders, canManageUsers, … per-feature flags }
```

---

## 10. Core Business Logic / Engines

**1. Stock Engine** (Parts)
```
Available = InStock − Assigned − Committed
NeedsRestock = InStock < Minimum (per location)
Every stock change → StockTransaction (audit trail + History tab)
```

**2. PM Generation Engine** (Maintenance Plans)
```
On schedule tick (time OR meter threshold):
  spawn WorkOrder from plan.workOrderTemplate, linked back to plan
Preview computes upcoming dates without creating records
```

**3. Automation / Rule Engine**
```
When trigger condition met (on Asset/Meter/Location event):
  run action (create WO / assign / notify)
Only fires if Automation.enabled
```

**4. Template Engine** (WO Templates)
```
Each field: {visible, required, readOnly}
Applying a template pre-fills a WorkOrder + enforces field rules
Asset-Type binding auto-surfaces templates on matching assets
```

**5. Permission Engine**
```
Wrap create/edit/delete + conditional empty states on
(role × accountType). Non-permitted → informational empty state, no CTA.
```

**6. Hierarchy Engine** (Assets, Locations, Sub-WOs)
```
Self-referencing parentId → render as drill-in trees ("N Sub-X ›")
```

**7. QR/Barcode** (Assets, Parts, Locations)
```
Manual entry OR Generate Code → scannable tag for mobile field lookup
```

---

## 11. Build Order

Suggested sequence (dependencies first):

1. **Foundation** — auth + User/Team/Role + Permission engine + App Shell (sidebar/topbar/nav)
2. **Locations** (hierarchy) — needed by almost everything
3. **Assets** (hierarchy, depends on Locations)
4. **Categories · Vendors · Types** (simple reference entities)
5. **Parts** + Stock engine + Restock (depends on Locations/Vendors/Assets)
6. **Work Orders** ⭐ — the core; `DataTable` + `ColumnSettings` + inline edits + New WO modal + **Detail page** (status flow, cost roll-up, activity log)
7. **Procedures** (+ AI builder) & **WO Templates** (Library)
8. **Maintenance Plans** + PM generation engine
9. **Requests** (→ convert to WO)
10. **Automations** + rule engine
11. **Meters** (feeds PM + automations) + readings
12. **Reporting / Dashboards / Export**
13. **Messages · Setup Center · Settings** (see Settings-Spec.md)

> Build the **shared components** (Section 6) alongside step 1 so every later page reuses them.

---

## 12. Open Questions / Not-Yet-Captured

Fill these before/while building:

**✅ Now closed (was open):**
- ~~Work Order detail page~~ → §8.1b (status flow, cost roll-up, activity log)
- ~~Messages page~~ → §8.13 · ~~Meters page~~ → §8.14
- ~~Status values~~ → confirmed: **Open · On Hold · In Progress · Done** (Done reopenable)
- ~~Settings, roles, account types~~ → companion `Settings-Spec.md`

**🔵 Still open:**
- 🔵 Full **Status** meaning of 🔒 lock icon on the WO table
- 🔵 Full **Recurrence** options (daily/weekly/monthly/custom/meter-based)
- 🔵 To Do / Calendar / Workload **view layouts** for Work Orders
- 🔵 `New Work Order ▼` split-caret menu contents (import? from template?)
- 🔵 All 6 **Reporting** sub-page layouts
- 🔵 **Teams** tab + New Team form + New Role permission matrix
- 🔵 Part **Insights** & **History** tab layouts
- 🔵 Procedure **field types** (only Text seen) + manual builder + Procedure Hub
- 🔵 What each `⋮` overflow menu contains (delete/duplicate/export?)
- 🔵 What the 🔒 on Part "Add location" gates (premium tier?)
- 🔵 **Integrations** tab · **Purchase Orders** UI · **Request Portals** UI (from Settings)

---

*Spec compiled from 16 core pages + 14 modals/flows + global shell + full activity log. Ready to feed to an AI coding tool.* 🚀

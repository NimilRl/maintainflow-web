# 📱 MaintainFlow — Multi-Device & Responsive Audit Report (Phase 1)

> **Document Status:** Comprehensive Audit Complete — Awaiting Approval for Phase 2 Implementation.  
> **Target Devices Audited:**  
> - `360x640` (Small Phone — Galaxy S8/S9, budget Android)  
> - `390x844` (Standard Phone — iPhone 12/13/14/15)  
> - `430x932` (Large Phone — iPhone 14/15/16 Pro Max, Pixel 8 Pro)  
> - `844x390 / 932x430` (Phone Landscape)  
> - `768x1024` (Tablet Portrait — iPad Mini/Air 10.2")  
> - `1024x768` (Tablet Landscape / Small Laptop)  
> - `1280x800 / 1440x900` (Standard Laptop / MacBook Air)  
> - `1920x1080 / 2560x1440` (Desktop Full HD & Ultra-Wide 2K/4K)  

---

## 1. Responsive Audit Findings Matrix

| Page / Component | Device Width | Issue Description | Severity | Suggested Fix | Affected File(s) |
|---|---|---|---|---|---|
| **Global App Shell** | 360px, 390px, 430px, 768px | In-flow sidebar (`w-64` / `w-16`) consumes up to 71% of screen width; no mobile drawer, overlay backdrop, or focus trap. | **Critical** | Convert sidebar to an off-canvas drawer under `1024px` triggered by a hamburger button; persistent collapsible sidebar at `≥1024px`. | `src/components/layout/Sidebar.tsx`, `AppShell.tsx`, `uiStore.ts` |
| **Global App Shell** | All mobile (<768px) | `AppShell` uses `h-screen` (`100vh`), causing iOS Safari / Android Chrome address bar jump and hidden action footers. | **Critical** | Switch to `h-dvh` / `h-[100dvh]` with `min-h-[100dvh]`. | `src/components/layout/AppShell.tsx` |
| **Global App Shell** | 360px, 390px, 430px | Hardcoded `px-6 pt-6 pb-8` (48px horizontal padding) eats 13.3% of 360px screen width. | **High** | Responsive padding tokens: `px-4 pt-4 pb-6` on mobile (<640px), `px-6 pt-6 pb-8` on tablet (640–1023px), `px-8 pt-8 pb-10` on desktop (≥1024px). | `src/components/layout/AppShell.tsx`, `PageShell.tsx` |
| **Global Top Bar** | 360px, 390px, 430px, 768px | Top bar has Facility Selector (~160px) + 7-Theme Switcher (~284px) + Global Search (~180px) + ThemeToggle + Bell + Help + Avatar = ~892px min. Horizontally overflows / crushes elements on all screens <1024px. | **Critical** | Mobile topbar (<1024px): show Hamburger + Logo + Search trigger + Notifications + Avatar. Move Facility Switcher, Theme Switcher, Dark mode, and Help into Avatar menu or a compact settings sheet. | `src/components/layout/Topbar.tsx`, `theme-switcher.tsx` |
| **Theme Switcher** | 360px, 390px, 430px, 768px | 7 theme color pills + divider + dark mode toggle rendered inline in header; cannot fit on phone/tablet. | **Critical** | Render a compact dropdown select or sheet under `1024px`; keep full pill strip only at `≥1024px`. | `src/components/theme-switcher.tsx`, `Topbar.tsx` |
| **Safe-Area Insets** | Phone Landscape (844x390, 932x430) | No `viewport-fit=cover` in metadata or safe-area padding; notch clips sidebar/topbar and home bar overlaps buttons. | **High** | Add `viewport: { width: "device-width", initialScale: 1, viewportFit: "cover" }` in `layout.tsx`; apply `env(safe-area-inset-*)` padding. | `src/app/layout.tsx`, `AppShell.tsx`, `Sidebar.tsx` |
| **DataTable (All Pages)** | 360px, 390px, 430px | Multi-column table overflows horizontally; columns truncate or wrap into unreadable 20px slivers. | **Critical** | Transform rows to stacked cards on phone (<640px) with key fields + status badge + 3-dot touch action menu. Keep inner-card horizontal scroll on tablet/desktop. | `src/components/shared/DataTable.tsx` |
| **DataTable (All Pages)** | All Touch (360px to 1024px) | Row actions (Edit, Delete, Toggle) use `opacity-0 group-hover:opacity-100`. Inaccessible on touch devices because hover doesn't exist. | **Critical** | Use `@media (hover: none)` / `@media (pointer: coarse)` to make actions always visible or display a touch-friendly `⋮` overflow menu. | `src/components/shared/DataTable.tsx` |
| **Search & Toolbar** | 360px, 390px, 430px | Search input has `min-w-[200px] max-w-[380px]`; filter pills wrap into 3–4 staggered rows, taking over the viewport. | **High** | Full-width search on phone; filter pills scroll horizontally in a single row without wrapping, or collapse into a "Filters" button with count badge. | `src/components/shared/Toolbar.tsx`, `SearchInput.tsx`, `FilterPill.tsx` |
| **Touch Targets (Global)** | 360px to 1024px (Touch) | Buttons, icons, and table actions use `h-7 w-7` (28px), `h-8` (32px), or `p-0.5`, violating the 44x44px minimum tap target. | **High** | Enforce minimum 44x44px hit areas via `min-h-[44px] min-w-[44px]` or pseudo-element touch expanders on touch pointers (`pointer: coarse`). | `src/components/ui/button.tsx`, `DataTable.tsx`, `CalendarHeader.tsx`, `Sidebar.tsx` |
| **Input Zoom (iOS)** | 360px, 390px, 430px | Inputs across forms and search use `text-xs` (12px) / `text-sm` (14px). iOS Safari forces automatic page zoom on focus. | **High** | Set base font-size to 16px (`text-base`) on mobile (<768px) and scale to `md:text-sm` (14px) on desktop. | `src/components/ui/input.tsx`, `SearchInput.tsx`, all form fields |
| **Work Orders (Calendar)** | 360px, 390px, 430px | Defaults to 7-column Month grid; day cells are crushed into ~42px width, titles truncate to 2 letters. | **High** | Default to Agenda / Day list view on phone screens (<640px); Month view only on tablet and desktop. | `src/features/work-orders/components/calendar/WorkOrderCalendarView.tsx`, `CalendarHeader.tsx` |
| **Work Orders (Calendar)** | 360px, 390px | Calendar header view switcher (Month/Week/Day/Agenda) wraps awkwardly and clips period navigation buttons. | **Medium** | Convert view mode buttons to a compact dropdown or segmented control on small screens. | `src/features/work-orders/components/calendar/CalendarHeader.tsx` |
| **Work Orders (Workload)** | 360px, 390px, 430px, 768px | Matrix grid exceeds viewport; technician names scroll out of view when scrolling across days. | **Medium** | Make technician label column sticky on horizontal scroll (`sticky left-0 bg-card z-10`). | `src/features/work-orders/components/workload/WorkOrderWorkloadView.tsx` |
| **Work Order Detail (`[id]`)** | 360px, 390px, 430px | Status action buttons (Start, Hold, Complete, Cancel) wrap into uneven rows; Edit & Delete buttons collide with header title. | **Medium** | Stack header actions cleanly; make status buttons a full-width grid on phone (`grid grid-cols-2 gap-2`). | `src/app/(app)/work-orders/[id]/page.tsx`, `StatusActions.tsx` |
| **Modals & Dialogs (Global)** | 360px, 390px, 430px | Floating centered dialogs with `max-h-[90vh]` get clipped when on-screen keyboard opens; submit buttons pushed off-screen. | **Critical** | Convert dialogs to full-screen sheets or bottom sheets on phone (<640px) with scrollable content body and sticky footer buttons. Centered modals on `≥640px`. | `src/components/ui/dialog.tsx`, `WorkOrderCreateDialog.tsx`, `WorkOrderEditDialog.tsx` |
| **WorkOrderForm & Form Dialogs** | 360px, 390px, 430px | Hardcoded `grid grid-cols-2` crushes Priority, Work Type, Category, and Location into ~150px columns. | **High** | Responsive form grids: `grid-cols-1` on phone (<768px), `md:grid-cols-2` on tablet/desktop. | `src/features/work-orders/components/WorkOrderForm.tsx` |
| **Page Header** | 360px, 390px | Titles wrap onto 3 lines; primary action green pill button consumes horizontal space next to title. | **Medium** | Stack title row and action row on phone: title full-width on top, primary action full-width or aligned below. | `src/components/shared/PageHeader.tsx` |
| **Settings Hub (`/settings`)** | 360px, 390px | 5-tab bar overflows horizontally without visual swipe cues; cards in General tab crush into narrow rows. | **Medium** | Add soft horizontal scroll cues to tabs list; stack profile and regional cards in single-column layout on mobile. | `src/app/(app)/settings/page.tsx`, `GeneralSettingsTab.tsx` |
| **Reporting Dashboard** | 360px, 390px | Recharts `<ResponsiveContainer>` can clip or trigger layout shift during animation on 360px width. | **Medium** | Set explicit responsive height (`h-64 sm:h-80`) with `min-w-0` on chart containers; stack KPI tiles into `grid-cols-2`. | `src/app/(app)/reporting/page.tsx`, `CostsOverTimeChart.tsx`, `CostsByTypeChart.tsx` |
| **People / Users (`/users`)** | 360px, 390px | Teammates table with Avatar, Name, Email, Role, Sites, Status, and Actions causes extreme horizontal overflow. | **High** | Card list view on phone: Avatar + Name + Role badge on top, Facility + Status in middle, touch action menu at right. | `src/app/(app)/users/page.tsx`, `DataTable.tsx` |
| **Roles (`/roles`)** | 360px, 390px | Role name, Type badge, Permissions count chip, and action buttons crush on narrow screens. | **Medium** | Stack role details in card format on mobile; preserve table at `≥768px`. | `src/app/(app)/roles/page.tsx` |
| **Security (`/security`)** | 360px, 390px | Active sessions table displays Device/Browser, IP, Started, Expires, Revoke. IP and dates wrap into unreadable blocks. | **Medium** | Card format on phone: Device name with "Current Session" badge, IP + Started date as subtitle, Revoke button full-width. | `src/app/(app)/security/page.tsx` |
| **Company (`/company-settings`)** | 360px, 390px | Company settings form inputs and brand color swatch crush horizontally when sidebar is visible. | **Medium** | Single column form layout on mobile, brand color picker stacked above input. | `src/app/(app)/company-settings/page.tsx` |
| **Webhooks & Escalations** | 360px, 390px | URL strings and condition formulas overflow card bounds and force horizontal page scroll. | **High** | Apply `break-all` / `truncate` on URLs and condition strings; display toggle switch and actions prominently. | `src/app/(app)/webhooks/page.tsx`, `escalation-rules/page.tsx` |
| **Ultra-Wide Screens** | 2560x1440, 4K | Page content pinned to far left edge with >900px of empty space to the right; eye strain scanning across screens. | **Low** | Maintain `max-w-[1600px]`, ensure balanced left margin or optional wide layout support. | `src/components/shared/PageShell.tsx` |

---

## 2. Shared Root Causes (Fix Once in Shared Components)

The issues above are **not** 25 separate random bugs; they originate from **7 shared structural patterns**:

### Root Cause 1: In-Flow Sidebar vs. Responsive Off-Canvas Drawer
- **The Pattern:** `AppShell` renders `Sidebar` as a permanent sibling inside `<div className="flex h-screen">`.
- **The Impact:** On screens `<1024px`, the 256px (or 64px) sidebar permanently steals viewport width from pages.
- **The Fix:** Move `Sidebar` to an off-canvas drawer on `<1024px` (using mobile drawer sheet, backdrop, `aria-modal`, and route-change listener). Topbar gets a hamburger button at `<1024px`.

### Root Cause 2: Overcrowded Header & Desktop-Only Theme Switcher
- **The Pattern:** `Topbar` places 7 separate widgets in a single horizontal row with `justify-between`.
- **The Impact:** The bar needs ~892px to render comfortably. On mobile and tablet portrait, widgets wrap, overlap, or clip.
- **The Fix:** At `<1024px`, Topbar displays only: Hamburger + Logo + Search Icon + Notifications + User Avatar. Move Facility Selector, Theme Switcher (as compact dropdown), Dark Mode, and Help into a mobile navigation/settings drawer or the Avatar dropdown menu.

### Root Cause 3: Table-Only Layouts & Hover-Only Actions on Touch
- **The Pattern:** `DataTable.tsx` only outputs `<table>` elements and styles row actions with `group-hover:opacity-100`.
- **The Impact:** Tables overflow on mobile, and users on touch devices cannot hover, making row actions completely inaccessible.
- **The Fix:** Implement dual-mode in `DataTable`:
  - `<640px` (Phone): Render responsive stacked card view with key fields, status badge, and always-visible or tap-triggered `⋮` overflow action menu.
  - `≥640px` (Tablet/Desktop): Render standard table with inner horizontal scroll, sticky header, and touch-compatible actions.

### Root Cause 4: Centered Desktop Modals Covered by Mobile Keyboards
- **The Pattern:** `DialogContent` is styled as `fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 max-h-[90vh]`.
- **The Impact:** When an on-screen keyboard appears on iOS or Android, the viewport shrinks by 300–400px. Centered dialogs get cut off; users cannot see what they are typing or reach the submit button.
- **The Fix:** Adapt `DialogContent` to render as a bottom sheet or full-screen modal on phone screens (`<640px`), with a scrollable body (`overflow-y-auto`) and a sticky footer action bar. Keep centered dialog on `≥640px`.

### Root Cause 5: Rigid Multi-Column Form Grids
- **The Pattern:** Forms throughout the app use unconditional `grid grid-cols-2` or `grid-cols-4`.
- **The Impact:** On phones (<640px), inputs are squeezed into ~150px columns, causing labels, placeholders, and error messages to wrap or clip.
- **The Fix:** Adopt mobile-first form grids: `grid-cols-1 sm:grid-cols-2 lg:grid-cols-4`.

### Root Cause 6: Sub-16px Inputs Triggering iOS Auto-Zoom
- **The Pattern:** Inputs use `text-xs` (12px) or `text-sm` (14px).
- **The Impact:** iOS Safari automatically zooms the entire viewport upon focusing any input with font size under 16px, breaking layout scaling and requiring manual pinch-to-zoom out.
- **The Fix:** Set all form inputs to `text-base` (16px) on mobile viewports (<768px), scaling down to `md:text-sm` on desktop.

### Root Cause 7: Viewport Height Units (`100vh` vs `100dvh`) & Safe Areas
- **The Pattern:** `AppShell` and overlays use `h-screen` (`100vh`) and ignore `env(safe-area-inset-*)`.
- **The Impact:** Mobile navigation bars cover content, and notch/home indicators overlap interactive buttons.
- **The Fix:** Upgrade layout containers to `100dvh` (`h-dvh`), add `viewportFit=cover` to layout metadata, and apply safe-area inset padding.

---

## 3. Proposed Breakpoint & Spacing System

All responsive design tokens follow a strict mobile-first structure using CSS variables and Tailwind v4 breakpoint tokens:

### A. Breakpoint Tokens (Mobile-First)
```css
/* Shared responsive breakpoint tokens */
--breakpoint-base: 0px;      /* Phone portrait: 320px - 639px */
--breakpoint-sm:   640px;    /* Large phone / Phone landscape: 640px - 767px */
--breakpoint-md:   768px;    /* Tablet portrait: 768px - 1023px */
--breakpoint-lg:   1024px;   /* Tablet landscape / Laptop: 1024px - 1279px */
--breakpoint-xl:   1280px;   /* Standard Desktop: 1280px - 1535px */
--breakpoint-2xl:  1536px;   /* Ultra-wide / 2K / 4K Monitors: ≥1536px */
```

### B. Device-Target Matrix
| Target Range | Category | Layout Behavior | Navigation Mode | Content Padding | Table Mode |
|---|---|---|---|---|---|
| **0 – 639px** | Small & Standard Phone | Single column, stacked cards, full-screen sheets | Off-canvas drawer (hamburger), compact topbar | `16px` (`px-4 pt-4 pb-6`) | Stacked Card List + `⋮` Actions |
| **640 – 767px** | Large Phone / Phone Landscape | 1–2 columns, bottom sheets | Off-canvas drawer, compact topbar | `20px` (`px-5 pt-5 pb-6`) | Stacked Card List or Inner Scroll Table |
| **768 – 1023px** | Tablet Portrait | 2 columns, centered modals | Off-canvas drawer (or auto-collapsed icon bar), semi-compact topbar | `24px` (`px-6 pt-6 pb-8`) | Inner Scroll Table + Sticky Header |
| **1024 – 1279px** | Tablet Landscape / Small Laptop | 2–3 columns, centered modals | Persistent Sidebar (collapsible to icon-only), full topbar | `24px` (`px-6 pt-6 pb-8`) | Full Data Table + Sticky Header |
| **1280 – 1535px** | Desktop / Large Laptop | Full multi-column dashboard | Persistent Sidebar, full topbar + Theme pill bar | `32px` (`px-8 pt-8 pb-10`) | Full Data Table + Hover Actions |
| **≥ 1536px** | Ultra-Wide & 4K | Max-width capped at 1600px | Persistent Sidebar, full topbar | `32px` (`px-8 pt-8 pb-10`) | Full Data Table + Max-width container |

### C. Touch & Typography Tokens
- **Minimum Tap Target:** `44px × 44px` with `8px` minimum spacing between interactive elements.
- **Mobile Input Font Size:** `16px` (`text-base`) on touch screens to eliminate iOS viewport auto-zoom.
- **Viewport Height:** `100dvh` for all root and modal containers.
- **Safe Area Insets:** `env(safe-area-inset-top)`, `env(safe-area-inset-bottom)`, `env(safe-area-inset-left)`, `env(safe-area-inset-right)`.

---

## 4. Prioritized Fix Plan (Phase 2 Execution Sequence)

The implementation must proceed in strictly ordered batches to fix root causes in shared components first before touching individual pages:

### Batch 1: App Shell, Mobile Navigation & Topbar Overhaul
1. **Viewport & Safe Areas:**
   - Add `viewportFit: "cover"` to `src/app/layout.tsx`.
   - Update `AppShell.tsx` from `h-screen` to `h-[100dvh] flex flex-col`.
   - Update page padding scale: `px-4 pt-4 pb-6 sm:px-6 sm:pt-6 sm:pb-8 lg:px-8 lg:pt-8 lg:pb-10`.
2. **Mobile Sidebar Drawer:**
   - Add `isMobileOpen` state to `uiStore.ts`.
   - Wrap `Sidebar.tsx` in a responsive off-canvas drawer on `<1024px` with backdrop overlay, Escape key listener, and auto-close on `pathname` change.
   - Maintain persistent collapsible sidebar at `≥1024px`.
3. **Responsive Topbar & Compact Theme Switcher:**
   - Add hamburger toggle button on `<1024px`.
   - On `<1024px>`, hide the 7-button theme strip and desktop facility pill from the main header row.
   - Upgrade `ThemeSwitcher.tsx` to support both compact dropdown mode (<1024px) and full pill mode (≥1024px).
   - Integrate Facility selector, Theme switcher, Dark toggle, and Help into the mobile drawer or avatar sheet.

### Batch 2: Core Shared Layout Components
1. **PageShell & PageHeader:**
   - Stack `PageHeader` title and primary action vertically on phone (<640px). Primary action button expands to full width or aligns cleanly under title.
2. **Toolbar & SearchInput:**
   - `SearchInput` expands to 100% width on mobile (<640px).
   - Filter pills scroll horizontally with `overflow-x-auto no-scrollbar` in a single line on mobile instead of wrapping into multiple staggered lines.
   - Ensure inputs use `text-base` (16px) on touch devices (`@media (pointer: coarse)`) to eliminate iOS zoom while keeping dense 32px controls on desktop mouse.
3. **DataTable Dual-Mode (Cards on Phone, Table on Tablet/Desktop):**
   - Implement card list renderer in `DataTable.tsx` for `<640px`: renders card for each record with Title, Badges, and prominent touch action button.
   - For `≥640px`, preserve table view with sticky header and inner horizontal scroll.
   - Replace hover-only action styles (`opacity-0 group-hover:opacity-100`) with touch-accessible buttons or dropdown action menu.
4. **Dialogs & Modals Responsive Pattern:**
   - Update `DialogContent` in `src/components/ui/dialog.tsx`: on `<640px`, render as a bottom sheet or full-screen dialog with `max-h-[92dvh]`, scrollable body, and sticky footer action buttons.
   - Centered modal on `≥640px`.
5. **Approved Additional Global Overhauls (Batch 2 Amendments):**
   - **Global Search (Cmd+K):** Full-screen sheet on phone (<640px); centered palette on tablet and up.
   - **Notifications & Avatar Dropdowns:** Must not overflow viewport; bottom sheet on phone (<640px).
   - **Facility Selector:** Full-width sheet or select on phone.
   - **Date Pickers, Toasts, Pagination:** Position toasts above safe-area inset (`env(safe-area-inset-bottom)`); compact pagination on phone ("Page 1 of 3").
   - **Phone Landscape (844x390):** Topbar remains compact and all dialogs/sheets remain scrollable.

### Batch 3: Complex Views & Forms Refactor
1. **Work Orders Calendar View:**
   - Default to Agenda/Day view on phone (<640px); Month view on `≥640px`.
   - Responsive `CalendarHeader` with touch-friendly 44px tap targets and compact view mode selector.
2. **Work Orders Workload View:**
   - Make technician header/column sticky on horizontal scroll (`sticky left-0 bg-card`).
3. **Work Order Detail Page (`work-orders/[id]`):**
   - Responsive header actions and full-width status transition action grid on mobile.
4. **Form Grids Across Application:**
   - Convert `WorkOrderForm`, `GeneralSettingsTab`, `EscalationRules`, `Webhooks`, `Users`, and `Teams` dialogs from fixed `grid-cols-2` to `grid-cols-1 sm:grid-cols-2`.
   - Enforce 44px input height and 16px font-size on touch screens.

### Batch 4: Verification & Multi-Device Testing
1. Test all target widths (`360px`, `390px`, `430px`, `844px landscape`, `768px`, `1024px`, `1440px`, `2560px`).
2. Run `npx tsc --noEmit` and verify 0 type errors.
3. Validate acceptance checklist across all 8 themes + dark mode.
4. Prepare before/after screenshots and deliver final changelog.

---

**PHASE 2 BATCH 1 IN PROGRESS (APPROVED BY USER).**  
*Scope: AppShell, Sidebar mobile off-canvas drawer, Topbar responsive overhaul, compact theme switcher, uiStore, layout.tsx.*

# REDESIGN_PHASE1.md: apply "Warm Paper + Section Colors"

Read design.md first (it is the source of truth for every value). Frontend only. NO new pages, NO API or logic changes.
Honesty contract (rules.md) applies: never claim a pass you did not run and show. Short outputs only. Commit after every step.
Do the part the owner names, then STOP.

---

## PART 1: tokens and color migration (no layout changes)

### STEP 0: safety and probe (short answers)
- Confirm design.md starts with "Warm Paper + Section Colors". If it still says "Industrial Precision", STOP and tell the owner.
- `git status` must be clean. Then run `git tag pre-redesign-warm-paper` (rollback point).
- Report: where tokens live (globals.css) and how the light/dark toggle works; every file that uses raw hex or palette classes
  (grep: `#[0-9a-fA-F]{3,8}`, `emerald-`, `slate-`, `cyan-`, `amber-`, `red-`, `zinc-`, `gray-`, `bg-white`, `text-black`) as a count per file;
  the badge components (work order status, priority, request status, asset status, criticality, role, low stock); the Recharts color constants; the login background.

### STEP 1: tokens
- Implement design.md section 2 EXACTLY in globals.css: `:root` (light) and `.dark`, using the existing toggle mechanism, and map them in `@theme inline`.
- Keep the OLD token names (for example cta, active-nav-bg) as temporary aliases pointing at the new tokens, so nothing breaks.
- Add the `main[data-section=...]` rules from design.md section 3.

### STEP 2: migrate colors
Replace every raw hex or palette class in components with semantic tokens (use the probe list), including:
- all badge components, per design.md section 6. Add a COMPACT variant (7px dot plus the word for status; icon plus colored word for priority) and use it in all tables.
  Keep the pill style in detail headers.
- Recharts charts use `var(--chart-1..5)`; tooltips use `--popover`.
- The login page background/mesh is derived from tokens (teal and ochre at low alpha on `--background`).
- The overdue date style is `--danger` with medium weight.
- Remove an old alias ONLY if grep shows zero remaining use.

### STEP 2b: contrast script
Create `scripts/verify-contrast.mjs`. It parses the token values for `:root` and `.dark` from globals.css and asserts every gate in design.md section 8.
It prints a pass/fail table for both themes.

### PART 1 Definition of Done (paste evidence)
- tsc, lint and build clean
- the verify-contrast table (both themes)
- existing smoke suite passes
- grep results: no raw hex or palette classes outside globals.css
- list of files changed, the `pre-redesign-warm-paper` tag exists, commit list
- Playwright screenshots (light and dark) of /work-orders, /assets and /login saved to tests/screenshots/
- Visual = NEEDS HUMAN CONFIRMATION. Append a brief memory.md entry. STOP.

---

## PART 2: navigation, sections, rules, theme checks (run only after Part 1 is confirmed)

### STEP 3: nav and sections (single source of truth)
- Create `components/layout/navConfig.ts` with: id, labelKey, icon (lucide), href, section (work | equipment | supply | insights | admin), roles, built.
  Order and labels exactly as design.md section 4. Items with `built:false` are NOT rendered (flip the flag when a page ships).
- Rewrite the Sidebar to render from navConfig:
  - 20px icon tile: tint when inactive, solid section color when active
  - group label in the section fg color; active row in the section tint
  - Admin collapsed at the bottom, open/closed state kept in uiStore
  - keep the collapse behavior and the facility switcher
  - role-aware visibility (cosmetic) per design.md section 4
- The app shell reads the current route's section from navConfig and sets `data-section` on `<main>`; the page shows the 3px top line.
- i18n (en/fr/es): "Parts Inventory" becomes "Parts", "Teams / Users" becomes "People", "Maintenance Plans" becomes "Planned maintenance"; group labels in sentence case.
- Do NOT add a search box, count badges, or a Today page in this phase.

### STEP 4: rules and memory
- Append to rules.md under the design section:
  "design.md is the single source of truth for colors, section colors, nav and status mapping. Use tokens only: no raw hex or palette classes
  (bg-emerald-600, text-slate-500, bg-white, text-black) in components. Every page is registered in navConfig.ts with a section; never pick section
  colors inside a page. A new status or badge gets its mapping added to design.md section 6 first. Run scripts/verify-contrast.mjs after any token change;
  it must pass in light and dark. UI work is not done until light and dark screenshots exist and the owner confirms them."
- Append a memory.md entry: DECISION design system = Warm Paper + Section Colors (supersedes Industrial Precision); rollback tag pre-redesign-warm-paper.

### STEP 5: automated theme checks
`scripts/verify-theme.mjs` (Playwright, light and dark):
- visit /login, /work-orders, a WO detail, /requests, /assets, /parts, /vendors, /locations, /categories, /users, /reporting
- assert `main[data-section]` is correct on each; no horizontal scroll at 1280 and 1440 widths; no relevant console errors
- save screenshots to tests/screenshots/theme-<mode>-<page>.png
- assert a requester-role session sees only the requester nav items (use the existing test accounts or mock the stored role; never guess passwords)

### PART 2 Definition of Done (paste evidence)
- tsc, lint and build clean; verify-contrast and verify-theme output; existing smoke suite passes
- grep: no raw hex or palette classes outside globals.css (and navConfig if needed)
- list of files changed and the commit list
- Visual = NEEDS HUMAN CONFIRMATION. STOP.

# rules.md — Binding rules (read FIRST, every session)

You are an AI coding agent building **MaintainFlow Web** — a multi-tenant CMMS SaaS (MaintainX clone)
on top of a REAL running backend. These rules are binding. Read the doc set in this order before any task:
`rules.md` (this) → `memory.md` (history/resume) → `docs/product/task.md` (what's next) → `docs/product/prd.md` (product) →
`docs/architecture/architecture.md` (tech) → `design.md` (UI) → `docs/architecture/API_CONTRACT.md` (the real backend) →
`docs/product/MAINTAINX_FLOW.md` (reference flow) → `docs/product/differentiation.md` (build it BETTER; ranked priorities).

## 0. Stack (LOCKED)
Next.js (App Router) + TypeScript strict · Tailwind + shadcn/ui · TanStack Query · Zustand ·
React Hook Form + Zod · orval (typed API codegen from the backend) · Recharts · lucide-react ·
next-intl (en/fr/es) · date-fns · pnpm. Do not substitute.

## 1. Clean-code architecture (non-negotiable)
A page LOOKS like one page to the user, but underneath is composed of many small, well-named files,
so changing one piece updates it EVERYWHERE (single source of truth).
- ONE component per file. Every reusable piece (Sidebar, Topbar, DataTable, FilterBar, StatusPill,
  form field, modal) is its own file, imported where needed. Edit once → applies everywhere.
- Parent composes; children do the work. Split by responsibility & reuse — NEVER by line count.
- Feature-folder layout:
  `src/features/<feature>/{components,hooks,api,types.ts,index.ts}` ·
  `src/components/{ui,layout,states}/` (one component per file) ·
  `src/lib/api/` (auth interceptor, config) · `src/lib/api/generated/` (orval output — never hand-edit) ·
  `src/lib/` · `src/stores/`.
- Every file: top doc-comment (what + why) + comments on non-obvious blocks. No `any`. No committed console.logs.

## 2. Data layer (REAL API — see docs/architecture/API_CONTRACT.md)
- Generate the client with orval from `/api/docs-json` into `src/lib/api/generated/`. Never hand-write calls.
- Components use generated hooks (or thin feature wrappers). NEVER call fetch directly.
- Auth first: login → store accessToken (zustand) + refreshToken + userId → Bearer on every request →
  on 401 refresh once → retry → else logout.
- `siteId` = facility scope ("Sites" in API == "Facilities" in docs). WO status changes via ACTION
  endpoints (/start /complete /hold /cancel /approve /reject), not a PATCHed field.
- Responses are { data, request_id }. Unwrap once, via unwrapData, in the hook's queryFn. Never cast the raw response.

## 3. Tenancy & security (server is source of truth)
Backend enforces tenant isolation + entitlements. `active_site_id` in Zustand, never in the JWT.
Plan codes FREE|CORE|PREMIUM. Roles: owner, admin, manager, technician, requester, operator.
PLUS accountType axis (Full User | Requester | Viewer) gates features per MAINTAINX_FLOW §7.
UI gating is cosmetic; server always enforces. Never hardcode/commit credentials (.env.local, gitignored).

## 4. Every screen ships complete
4 states (loading/empty/error/success) · design tokens only (no raw hex) · light+dark · WCAG AA ·
keyboard focus · i18n keys for ALL strings (en/fr/es) · validation from API/docs (phone `^\d{10}$`).
Non-permitted users get an informational empty state, no CTA (MAINTAINX_FLOW §7).

## 5. Design discipline (see design.md)
shadcn/ui is the backbone. Avoid generic-AI tells (ALL-CAPS eyebrows, one-word-accent headings,
identical soft-shadow cards, `A · B · C` meta, `→` on buttons). One bold focal point per screen.
Copy: active voice, sentence case, plain language.
design.md is the single source of truth for colors, section colors, nav and status mapping. Use tokens only: no raw hex or palette classes (bg-emerald-600, text-slate-500, bg-white, text-black) in components. Every page is registered in navConfig.ts with a section; never pick section colors inside a page. Pages not yet built render as "Soon" items (muted, non-clickable), never as dead links. A new status or badge gets its mapping added to design.md section 6 first. Scrollbars: use .scroll-thin for thin token-colored scrollbars in scrolling dialogs, drawers, sidebars, and tables. Run scripts/verify-contrast.mjs after any token change; it must pass in light and dark. UI work is not done until light and dark screenshots exist and the owner confirms them.

## 6. Honesty contract (every turn)
You CANNOT see the browser. Never claim "renders/looks correct." Verify only what you can prove
(tsc, build, lint, generated types, real API status codes) and paste evidence; hand the visual to the
human as NEEDS HUMAN CONFIRMATION. Never write unproven success into memory.md.
For interactive features, run the Playwright check and paste its output. Looks still need human confirmation.

## 7. Logbook = memory.md (single running log, append-only)
End every session with a dated entry: ✅ DONE · 📦 INSTALLED · ⚙️ CONFIG · 🧩 DECISION · ⚠️ WATCH OUT ·
🧪 STATE (evidence) · ▶ RESUME HERE · 📋 NEXT PROMPT. The latest ▶ RESUME HERE is the current position.

## 7b. Scratch rule (binding)
Agents never write outside the repo folder. Scratch, probes, logs and screenshots go to `.scratch/<card-or-topic>/` (git-ignored). Never commit anything from `.scratch/`.

## 8. Workflow & mindset
MaintainX is a REFERENCE, not a cage. Build in the smartest order and make it BETTER than MaintainX
(see docs/product/differentiation.md). On any design tie, serve the owner's highest-ranked priority (generous free
tier → speed/polish → offline/consistency → simpler workflows → better reporting). When building a
MaintainX page, note ONE concrete improvement over theirs. Never add friction "because MaintainX does it."
Plan mode first for anything new (produce/patch docs/product/task.md, get human approval) → then build ONE task →
self-verify → human confirms in browser → next. One task at a time unless it repeats a proven pattern.

## Evidence block (mandatory)
Finish your reply with these sections, as plain text the owner can paste, no summaries and no "all passed":
 E1 GIT: `git branch --show-current`; `git log --oneline -6` (full hashes); `git status --short` (empty, or list the files).
 E2 FILES: `git diff --stat <start-commit>..HEAD` for this task.
 E3 CHECKS: one line per check: `PASS|FAIL|BLOCKED [id] expected=<value> actual=<value>`. DOM assertions must read RENDERED text (innerText or textContent), never input values or attributes.
 E4 GATES: copy the verbatim final line of each command (tsc exit code, lint, build, every verify-* script with its N/N count).
 E5 DATA SIDE EFFECTS: rows, plans, work orders created and deleted (ids or counts), plus the leftover queries with their counts. For any real row touched, print its before and after values.
 E6 DEVIATIONS: everything you did differently from the card, every rule you did not follow, every item skipped or BLOCKED, with the reason.
 E7 ENVIRONMENT: active site id, name and timezone; API base URL; which server processes are running.
 E8 RISKY CODE: for anything touching permissions, money, scheduling, authentication or work-order creation, paste the final function bodies (not whole files).
 E9 UNVERIFIED: anything you believe works but did not test.
 E10 VISUALS: filenames of the screenshots saved to .scratch/screenshots/.

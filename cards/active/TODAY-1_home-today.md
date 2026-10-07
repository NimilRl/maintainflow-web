# CARD TODAY-1: Home "Today" page, end to end (MAC, Claude Code, Opus)

Destination: `maintainflow-web/cards/active/TODAY-1_home-today.md` (the agent moves it to `cards/done/` as the last step).

Prompt line to run it:
`Read cards/active/TODAY-1_home-today.md and execute it exactly. Reply format: every result in its own RAW block, never write PASS without the raw block above it. Never print .env.local, tokens or passwords.`

```
ROLE
You are the only agent working in maintainflow-web (Mac, branch main). Frontend only: NO backend changes, NO new endpoints, NO edits to the generated client by hand (only `pnpm gen:api`). Follow AGENTS.md, rules.md, design.md ("Warm Paper + Section Colors"), docs/architecture/API_CONTRACT.md. Never print tokens or passwords. The backend is live and shared: create only test data prefixed pw-pm-fe-today, delete it by exact id, never touch real plans or real work orders.

GOAL
A "Today" page at "/": what needs attention right now, per role, in one screen. Read-only. Built only from endpoints that already exist. Every number on screen is real or the tile is hidden.

WORKING STYLE (the person is away; keep output lean)
- Start with a plan of at most 15 lines (data source per tile, files to create, role matrix). Do NOT wait for approval. Continue unless a STOP condition below fires.
- Do not paste whole files into the report. Paste only: commands + the requested raw output (last 15 lines for long outputs).
- Commit after each phase. Small files (under 200 lines), one component per file.
- STOP and report (do not improvise) if: git status is not clean at start; the backend does not answer; a needed endpoint or query parameter does not exist; a login for a role is missing from .env.local (then skip that role's checks and list it under UNVERIFIED, never invent credentials).

PHASE 0: DISCOVER (read-only, no code yet)
0.1 RAW: `git status --short` (must be empty) and `git log --oneline -3`.
0.2 RAW: what route "/" renders today (path + first 15 lines), the full navConfig.ts entry list (id, href, status, roles), and how the current user, role and active site are read (store/hook names).
0.3 Run `pnpm gen:api`. From the LIVE OpenAPI JSON (do not guess) RAW the following for: work orders list, work requests list, inventory parts list, preventive-maintenance upcoming, analytics wo-status, sites (timezone field):
    path, query params (status, priority, dueDate range, assignee, search, limit, cursor/page), and the response shape. State for each: does it return a real total? Is it cursor paginated? Is it site scoped (X-Site-Id)?
0.4 RAW: the work order status values and which ones mean "open" (not completed, not cancelled), the priority values, and the field names for due date and assignee.
0.5 RAW: tzHelpers exports (names + signatures) and how the site time zone is read (e.g. site.timezone). Never hard-code America/Detroit; it is only today's value for Main Plant.
0.6 RAW: which roles exist in the UI and how role gating is done elsewhere (hook/component name), plus which role logins exist in .env.local (NAMES of variables only, never values).
0.7 Decision table (RAW, one line per tile): tile -> endpoint + params -> honest source of the number (server total / capped page limit=100 with "100+" / hidden). If analytics wo-status is used for any tile, prove with a direct comparison that it matches the list endpoint count for the same filter; otherwise do not use it.

PHASE 1: DATA LAYER (src/features/today/)
1. Hooks wrap the generated client, unwrap { data } once, return typed results. TanStack Query keys include siteId and role. One hook per block so one failure never blanks the page.
2. Number rules (strict):
   - Real server total when the endpoint gives one for a filtered call.
   - Otherwise fetch a capped page (limit 100) and show "100+" if the cap is hit.
   - NEVER show an invented, estimated or client-extrapolated number. A tile that cannot be computed honestly is hidden and listed under UNVERIFIED.
3. Time rules: all boundaries ("overdue", "due today", "next 7 days") are computed in the ACTIVE SITE time zone via tzHelpers, converted to the ISO instants the API expects. Never use the browser zone. "Overdue" = due before the start of today in site time and still open. "Due today" = due from site-start-of-day to site-end-of-day, still open. A work order due 23:30 site time counts as today even if the browser is in Asia/Tokyo.
4. Refetch on window focus and every 60 seconds while the tab is visible; no spinner flash on background refetch.

PHASE 2: UI (src/features/today/components/, page at src/app/(app)/page.tsx or the existing "/" route)
Header: "Today", the long date in the site zone, the site name. One calm context line only when real, e.g. "3 overdue, 2 due today". Hidden when everything is zero.
Tiles (each is a link to the filtered list; the filter must really be applied on the destination page, else link to the plain list and say so in DEVIATIONS):
  - Open work orders, Overdue, Due today, New requests awaiting review, Planned runs in the next 7 days, Low stock parts (only if the parts list can honestly provide it).
  - Colors: work orders, requests, plans use the Work section tokens (section-work-*); parts use Supply (section-supply-*). Tokens only, no raw hex. Status shown as color + icon + label, never color alone.
Lists (max 5 rows, each row links to its detail page, plus a "View all" link):
  - Needs attention: overdue work orders (WO number in mono, title, priority chip, due date, "2 days late").
  - Due today.
  - Next planned runs: from the upcoming endpoint (plan title, date and time in the site zone, the app's existing 12/24 hour format).
Role matrix (cosmetic gating with the app's existing pattern; the server enforces):
  | role | page | content |
  | admin, manager | Today | everything |
  | viewer | Today | same as admin, read-only (no action buttons exist anyway) |
  | technician | Today | "My work" only: assigned to me, open / overdue / due today. No plan tiles, no parts tile, no cost info |
  | requester | none | "/" redirects to /requests; no Today nav item |
States: every block has loading skeleton, empty ("Nothing overdue", calm icon, not an error look), error with Retry (one failing block must not blank the page), success. Light + dark. 44px touch targets on mobile, keyboard focus visible, tiles reachable by tab, aria-labels that include the number and meaning.
Navigation: add "Today" as the FIRST item of the Work section in navConfig.ts (status live, href "/", roles: all except requester). Keep every existing item. Deep links to "/" must keep working.
Copy: friendly and short, sentence case, no emojis, no exclamation marks, codes in mono. Add strings the way the rest of the app does (i18n files if the app has them).
RAW at the end of the phase: tsc --noEmit, lint (last 15 lines), and a screenshot path for light and dark (do not commit screenshots).

PHASE 3: VERIFY SCRIPT scripts/verify-today.mjs
Model on scripts/verify-plans.mjs (same login helper, same cleanup style: delete leftovers at the start and in finally). Prefix pw-pm-fe-today. Create through the API: 1 overdue work order (due yesterday site time), 1 due today (due 23:30 site time), 1 future work order (+3 days). All titled pw-pm-fe-today-*. Do NOT create work requests (they cannot be deleted through the API); test the requests tile with route interception instead.
Each check prints raw values (page value and API value side by side):
 T1  Admin: header shows the site-zone date; every tile number equals the same number computed directly from the API.
 T2  The overdue list contains the overdue test WO and not the future one; the due-today list contains the due-today WO; rows link to /work-orders/<id>.
 T3  Next planned runs equals the upcoming API (count and first title, time in site zone).
 T4  Technician: only "My work", no plan tiles, no cost text, numbers equal the API filtered to that user. (Skip with UNVERIFIED if no technician login exists.)
 T5  Requester: "/" ends on /requests, no Today nav item. (Skip with UNVERIFIED if no requester login.)
 T6  Empty state: with route interception returning empty lists, the calm empty states render and the context line is hidden.
 T7  Error state: force a 500 on one block only; that block shows the error and Retry; Retry works; the other blocks still render.
 T8  Time zone: Playwright context timezone Asia/Tokyo; the 23:30 site-time WO is still "due today"; the numbers equal T1.
 T9  Cap rule: intercept a list to return 100 items with no total; the tile shows "100+", never a made-up number.
 T10 Tile links: each tile href opens the destination and the filter is applied (or the deviation is documented).
 T11 Light and dark screenshots saved under tests/screenshots (git-ignored), 390px and 1280px wide, no horizontal scroll on mobile.
 T12 Cleanup: delete the test WOs by exact id; print leftover counts with the prefix (expect 0); real plans unchanged (names + nextRunAt before and after).
End with exactly: SUMMARY: N PASS, M FAIL

PHASE 4: GATES (RAW, last 15 lines each)
pnpm tsc --noEmit, pnpm lint, pnpm build, then node scripts/ verify-copy, verify-theme, verify-computed, verify-contrast, verify-plans, verify-plan-builder-e2, verify-plan-upcoming, verify-plan-run-now, verify-schedule-helpers, smoke, verify-today. If verify-theme or verify-copy need the new nav item or strings in their expectations, update them and say so. A failing gate is fixed or reported; never skipped, never hidden.
Self-review before finishing: run `git diff --stat` and reread your own diff for (a) any number that is not backed by an API value, (b) any raw hex, (c) any browser-zone date logic, (d) any file over 200 lines. Fix what you find and list it.

PHASE 5: FINISH
Commits (message style "feat(today): ..."): hooks; components + page + nav; verify script; then docs. As the LAST step: `git mv cards/active/TODAY-1_home-today.md cards/done/TODAY-1_home-today.md` and include it in the final commit. Add a memory.md entry (append only): what was built, data source per tile, the cap rule, role matrix, how to run verify-today. No screenshots or scratch files committed (scratch goes to ~/Desktop/_scratch_today/).
RAW: `git status --short` (empty), `git log --oneline -8`, `git push origin main`, `git status -sb`.
Report ends with: DEVIATIONS (anything done differently, every file outside the task, every row deleted with its exact filter), UNVERIFIED (every skipped check and hidden tile with the reason), and one line each for the 3 riskiest places a reviewer should look. STOP.
```

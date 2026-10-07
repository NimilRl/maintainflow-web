# CARD TODAY-2: Today page redesign, presentation only (MAC, Claude Code, Opus)

Destination: `maintainflow-web/cards/active/TODAY-2_today-redesign.md` (the agent moves it to `cards/done/` as its last step).
Run only AFTER TODAY-1 is finished, committed and pushed (git status clean).

Prompt line:
`Read cards/active/TODAY-2_today-redesign.md and execute it exactly. Reply format: every result in its own RAW block, never write PASS without the raw block above it. Never print .env.local, tokens or passwords.`

```
CONTEXT FROM TODAY-1 (done, pushed a0a9029)
- Today page lives in src/features/today (components: TodayPage, TodayHeader, TodayTiles, TodayTile, TodayBlock, WorkOrderListBlock, TodayWorkOrderRow, UpcomingRunsBlock, UpcomingRunRow, Block*; hooks; todayRules.ts; copy.ts). scripts/verify-today.mjs + scripts/today/*.mjs hold the 12 checks.
- Known from its report: AppShell has NO mobile layout (at 390px the page content is only about 86px wide, on every page). Tiles Open/Overdue/Due today link to the plain /work-orders list (that page has no URL filters yet); Low stock links to plain /parts. Keep those hrefs; do not invent filters.
- Test data conventions: prefix pw-pm-fe-today, deleted by exact id.

ROLE
Only agent in maintainflow-web (Mac, main). PRESENTATION ONLY: do not change hooks, queries, counting rules, time zone logic, role gating or any API call. Every number and every row keeps coming from the same hooks as today. No backend work. Follow rules.md section 5 (design discipline), design.md (Warm Paper + Section Colors), AGENTS.md. Never print secrets. Scratch and screenshots go to ~/Desktop/_scratch_today2/ (tests/screenshots is tracked: never commit changes there; after gates run `git restore tests/screenshots/`).

WHY
The first version works and is correct (verify-today 12/12) but reads as a generic KPI dashboard: six identical tiles, equal weight for every number, the real message ("11 overdue, 2 due today") buried in a small grey line, everything teal so urgency has no colour, zero-value blocks taking hero space. rules.md section 5 asks for ONE bold focal point per screen and bans identical soft-shadow card grids.

PHASE 0: LOOK FIRST (no code)
0.1 RAW: git status --short (must be empty), git log --oneline -3.
0.2 RAW: read design.md sections on tokens, section colors, status mapping, typography; list which tokens exist for danger/warning/success tints, display type sizes and spacing. If the design needs a token that does not exist, add it to design.md first (rules.md section 5), then globals.css for light AND dark, then run scripts/verify-contrast.mjs.
0.3 Take light + dark screenshots of the current page at 1280px and 390px into ~/Desktop/_scratch_today2/before-*.png. In 8 lines max, list the generic tells you will remove (equal-weight tiles, icon-in-square, all-teal, empty cards at full size, etc.).
0.4 Plan in at most 15 lines. Do not wait for approval; continue.
0.5 MOBILE SHELL (separate commit, only if minimal). Measure and RAW the content width at 390px on /work-orders and "/". If the sidebar eats the width, fix it in its OWN commit "fix(shell): off-canvas sidebar below md": under the md breakpoint the sidebar becomes an off-canvas drawer opened by a menu button in the Topbar (reuse the existing Sidebar component inside the existing sheet/drawer primitive, no new library); at md and above the desktop layout must stay exactly as it is (compare 1280px before/after screenshots and run verify-theme, verify-computed, verify-smoke). If a minimal fix is not possible, do NOT widen scope: report the measurements, build the page mobile-ready inside the current shell, and list the shell as a blocker in DEVIATIONS.

PHASE 1: THE DESIGN (build exactly this structure, polish the details yourself)
A. Hero (the one focal point)
   - Left: the overdue count in large display type (use the largest display size in design.md; mono or tabular numerals), in the danger tone, with the word "overdue" and one line of fact: "Oldest is WO-0026, 6 days late" (from existing data only).
   - Under it, one calm line: "2 more due today". Primary button: "Start with WO-0026" linking to that work order. If nothing is overdue, the hero switches to a calm success state: "Nothing overdue" with the due-today count as the next focus, and the button targets the first due-today work order or is hidden if none.
   - Right of the hero on wide screens (or below on mobile): the site and date line stays in the header above; do not repeat it.
B. Quiet stat strip (replaces the six boxes)
   - ONE row of inline stats: Open work orders, New requests, Low stock parts, Planned in next 7 days. Number + label, separated by hairline dividers, each still a link to its filtered list (keep the same hrefs).
   - Zero values render dimmed (muted foreground) and never get icons or colour. "100+" and honest-count rules stay exactly as they are.
   - Colours: work, requests and plans keep Work section tokens only as a thin accent (e.g. a small dot or underline), parts keep Supply. No tinted icon squares.
C. Needs attention (main column)
   - Group the late work orders by lateness with a coloured left bar and a group header with a count: "Late 4+ days", "Late 1 to 3 days", "Late today" (due earlier today, already past). Thresholds computed from the existing site-zone helpers; do not introduce browser-zone date logic.
   - Row: WO number in mono, title (truncate), priority chip (colour + icon + label), due date, "6 days late". Whole row is the link. Show at most 8 rows total, then "View all N overdue".
D. Later today (side column)
   - Due-today work orders and the next planned run as ONE time-ordered list: time in the site zone with the app's existing 12/24h format, WO number or plan title, a small type marker (work order vs planned run). If both are empty the whole column collapses to one muted line, not an empty card.
E. States and responsiveness
   - Keep all four states per block (loading skeleton, empty, error with Retry, success), but empty blocks must be SMALL (one line), not a full-size card.
   - 1280px: hero full width, then 2 columns (about 60/40). 390px: single column in this order: hero, stat strip (wraps to 2x2), needs attention, later today. No horizontal scroll. 44px touch targets. Visible keyboard focus. aria-labels keep the number and meaning.
   - Light AND dark must both look intentional (not just inverted). Motion: at most a short fade/slide on first load, respect prefers-reduced-motion.
F. Copy: sentence case, no emojis, no exclamation marks, friendly and short. Keep strings in the existing i18n files (en/fr/es).
G. Role views keep working exactly as before (admin/manager/viewer full; technician "My work"; requester/operator redirect). The hero for a technician says "My overdue work" and uses the same data as their current tile.

PHASE 2: PROOF
RAW: pnpm tsc --noEmit, pnpm lint, pnpm build (last 15 lines each).
RAW: node scripts/verify-today.mjs full output; it must still end with SUMMARY: 12 PASS, 0 FAIL. If a check fails only because a selector changed, update the selector in scripts/today/ (not the check's meaning) and list every selector change in DEVIATIONS. T1 must still compare every number on screen with the API.
RAW: verify-copy, verify-theme, verify-computed, verify-contrast, verify-plans, verify-smoke (last 15 lines each). Then `git restore tests/screenshots/`.
Screenshots into ~/Desktop/_scratch_today2/: after-light-1280, after-dark-1280, after-light-390, after-dark-390, plus an all-clear state (route interception with empty lists) in light and dark. Print the file paths. The owner confirms the look; do not claim it looks good.
Self-review of your diff: no raw hex or palette classes, no browser-zone date logic, no file over 200 lines (except navConfig and generated), no change to any hook or counting rule. Run: git diff --stat and list any file under src/features/today/hooks that changed (expected: none).

PHASE 3: FINISH
Commits: "feat(today): redesign hero, stat strip and grouped lists" (+ "chore(design): ..." only if a token was added). Last step: git mv cards/active/TODAY-2_today-redesign.md cards/done/TODAY-2_today-redesign.md, in the final commit. Append a memory.md entry (what changed visually, tokens added, thresholds for the lateness groups). RAW: git status --short (empty), git log --oneline -5, git push origin main, git status -sb.
Report ends with DEVIATIONS, UNVERIFIED (including: looks need owner confirmation), and the 3 places a reviewer should look first. STOP.
```

# CARD TODAY-3: Today page, make every count findable + bigger hero (MAC, Antigravity, Gemini Flash High)

Destination: `maintainflow-web/cards/active/TODAY-3_today-consistency.md` (the agent moves it to `cards/done/` as its last step).
Prompt line:
`Read cards/active/TODAY-3_today-consistency.md and execute it exactly. Reply format: every result in its own RAW block, never write PASS without the raw block above it. Never print .env.local, tokens or passwords.`

```
NOTE: your Mac, Gemini Flash High, repo maintainflow-web, branch main. You are the only agent working in the repo. PRESENTATION and COPY only: do NOT change hooks, queries, counting rules, time zone logic or role gating. Follow rules.md section 5, design.md, AGENTS.md. Never print secrets. Screenshots and scratch go to ~/Desktop/_scratch_today3/. tests/screenshots is tracked: never commit changes there; after the gates run `git restore tests/screenshots/`.

WHY
TODAY-2 looks good but has four honesty and layout problems, seen in light and dark at 1280px:
 P1 The hero says "2 more due today" but nothing on the page shows those 2 work orders (they are due-today items whose time already passed, hidden by the 8-row cap and the "Late today" group is cut off).
 P2 "Late 1 to 3 days (5)" shows only 2 rows. A count must never be bigger than the rows under it without saying so.
 P3 The right column shows only "Nothing else today." in a box while the left column is long, so the page is lopsided.
 P4 The overdue number in the hero is only 32px, so it is not a bold focal point.
RULE FOR THIS CARD: every number on the page must be findable on the page, or say plainly how many more there are and where to see them.

PHASE 0 (no code)
0.1 RAW: git status --short (must be empty, else STOP and report) and git log --oneline -3.
0.2 RAW: the current copy of the hero second line, the group headers and the empty states (file + lines). RAW: how lateGroups.ts builds groups and where the 8-row cap is applied.
0.3 RAW: design.md type scale and how a display size could be added (names of the current tokens, max size now 32px).
0.4 Plan in at most 12 lines. Do not wait for approval; continue.

PHASE 1: FIXES
F1 (P2) Per-group rows. Each lateness group shows up to 4 rows. If a group has more, add a quiet line inside the group: "3 more late 1 to 3 days" that links to /work-orders. Remove the global 8-row cap. A group header count always equals rows shown + the "N more" number. The "View all N overdue" footer stays.
F2 (P1) The "Late today" group (due earlier today, time already passed) is always shown as its own group when it has rows, using the same per-group rule. The hero second line must match what the list shows:
   - if every due-today item is already past: "2 were due earlier today"
   - if some are still ahead: "N more due today" with the number being the total, and the Later today column lists the ones still ahead
   Clicking the hero second line scrolls to / focuses the matching group (anchor link, keyboard accessible).
   Do not change how the numbers are computed; only how they are worded and listed.
F3 (P3) When the Later today column has nothing to show, do NOT render the side box. Instead Needs attention spans the full content width at lg and up, and a single muted one-line note "Nothing else coming up today." sits directly under the stat strip. When the column has content, keep the two-column layout (about 60/40). At md and below it is one column as now.
F4 (P4) Bigger hero number. Add ONE display size to design.md first (type scale section), e.g. 56px desktop and 44px at 390px, mono + tabular numerals, then add it to globals.css, then use it ONLY for the hero overdue number. Keep the word "overdue" at the current size next to it. If nothing is overdue the success state keeps its current size. Run scripts/verify-contrast.mjs after the token change (light and dark must pass).
F5 Check tablet. Take screenshots at 768px and 1024px (light and dark) of "/" with the sidebar drawer closed and open. If the layout breaks (overflow, clipped stats, overlapping hero), fix it within the Today feature or report a shell issue without changing the shell.
F6 Copy stays sentence case, no emojis, no exclamation marks, strings in the existing i18n files/copy.ts (en/fr/es).

PHASE 2: PROOF
RAW: pnpm tsc --noEmit, pnpm lint, pnpm build (last 15 lines each).
RAW: node scripts/verify-today.mjs full output; it must end SUMMARY: 12 PASS, 0 FAIL. Where a check fails only because wording/selectors changed (T2, T6, T9), update the expectation without changing what it proves, and list each change under DEVIATIONS. Add 2 new checks to the script and report them: 
  T13 every lateness group header count equals visible rows + the "N more" number, for the live data and for an intercepted dataset with 12 late rows in one group;
  T14 the hero second line wording matches the data (all due-today past, some ahead, none), checked with route interception.
RAW: verify-copy, verify-theme, verify-computed, verify-contrast, verify-smoke (last 15 lines each). Then `git restore tests/screenshots/`.
Screenshots to ~/Desktop/_scratch_today3/: light and dark at 1280, 1024, 768, 390, plus the all-clear state. Print the paths. Do not claim it looks good; the owner confirms.
Self-review: no raw hex or palette classes, no browser-zone date logic, no file over 200 lines (except navConfig/generated), no change in src/features/today/hooks (expected: none). RAW git diff --stat.

PHASE 3: FINISH
Commits: "feat(today): per-group rows, honest hero wording, adaptive columns"; "chore(design): add display type size" (only if the token was added). Last step: git mv cards/active/TODAY-3_today-consistency.md cards/done/TODAY-3_today-consistency.md in the final commit. Append a memory.md entry (the rule "every number findable", the display token, group row cap 4). RAW: git status --short (empty), git log --oneline -5, git push origin main, git status -sb.
End with DEVIATIONS, UNVERIFIED (looks need owner confirmation) and the 3 places a reviewer should look first. STOP.
```

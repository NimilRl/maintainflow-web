# CARD 3B-2: "Run now" button (MAC, Antigravity, Gemini Flash High)

Paste this one line into the agent:
`Read CARD_3B2_RUN_NOW.md in the repo root and execute it exactly. Reply format: every result in its own RAW block, never write PASS without the raw block above it.`

```
NOTE: your Mac, Gemini Flash High, repo maintainflow-web, branch main. You are the ONLY agent allowed to run dev/build/Playwright. Never print tokens or passwords. Login only through .env.local exactly like scripts/verify-plans.mjs. Run now creates a REAL work order: test ONLY on plans named pw-pm-fe-<timestamp> that you create. NEVER click it on "Montly oil change", "montuly water change", "sample ..." or any real plan.

PART 0: START
a) RAW: git status --short (must be empty, else STOP). Branch main.
b) `pnpm gen:api`. RAW: the run-now operation from the live OpenAPI JSON: path, method, request body, every response code with its schema, and the error codes you can find. Do not guess: print what the spec says. Also RAW: the plan fields the list/detail returns that matter here (status/paused flag, skipIfOpen, nextRunAt, runsCount, lastWorkOrder).
c) Backend facts you may rely on (proven by the backend verify script): run-now creates a work order immediately; it does NOT change the schedule (nextRunAt, runsCount stay); if skipIfOpen is on and an open WO from that plan exists, no new WO is made; two simultaneous calls make only one WO; a 10-second double-click guard exists; only Admin and Manager have the permission (technician, requester, viewer do not). If the spec in (b) disagrees, say so before building.

PART 1: BUILD (small files, one component per file, under 200 lines each)
1. Hook: useRunPlanNow (wraps the generated client, unwraps { data } once). On success invalidate plan list, plan detail, upcoming, and work orders list queries.
2. Component RunNowDialog: title "Run now"; text in plain words: "Creates a work order now for <plan title>. The schedule does not change, the next run stays <next run in plan time zone, locale time format>." Buttons: Cancel, "Run now" (primary). Button disabled and shows a spinner while pending (no double submit).
3. Entry points: (i) the table row three-dots menu, (ii) the plan drawer actions, next to Skip next run. Use the same role gating as Skip next run: not rendered for technician/requester/viewer. Paused plan: disabled with title "Plan is paused" (same as Skip).
4. Results:
   - Created: toast "Work order WO-#### created" with a link to /work-orders/<id>.
   - skipIfOpen blocked (use the real response/code from Part 0b): info message "Not created: this plan already has an open work order" with a link to that WO if the response gives its id. NOT a success toast.
   - Double-click guard / 409 / 429-like responses: friendly message from the real error text, no crash.
   - 403: "You do not have permission to run plans". 404: "This plan no longer exists" and refresh the list.
   - Network error: error message with Retry inside the dialog.
5. Copy: sentence case, no emojis, codes in mono font (design.md). 4 states respected. Light and dark checked. Section color = Work (teal) via existing tokens, no raw hex.
6. Drawer: after success the "Last work order" line updates without a manual refresh.

PART 2: VERIFY SCRIPT scripts/verify-plan-run-now.mjs
Model it on scripts/verify-plans.mjs (same login helper, same cleanup style, delete leftovers at start and in finally). Plan prefix pw-pm-fe-<timestamp>-runnow. Checks, each printed as PASS/FAIL with the raw values:
 R1 Admin: row menu shows Run now; dialog text names the plan; Cancel sends 0 requests.
 R2 Confirm: exactly 1 POST; toast shows a WO number; API says exactly 1 work order for this plan; plan nextRunAt and runsCount unchanged vs before (print before/after).
 R3 Drawer: "Last work order" shows that WO number without reload.
 R4 Double-click on the confirm button: still only 1 WO total for the plan (print the count).
 R5 skipIfOpen plan with an open WO: Run now shows the "Not created" message, WO count unchanged.
 R6 Paused plan: Run now disabled with title "Plan is paused", 0 requests.
 R7 Technician and requester: no Run now anywhere (menu and drawer), 0 requests.
 R8 Error state: force a 500 through route interception; message shown, Retry works.
 R9 Dark and light screenshots of the dialog saved to tests/screenshots (do not commit them).
 R10 Cleanup: delete the test plans, and the test work orders you created by exact id if the API allows deleting them; if not, print their ids and titles and leave them (never delete anything else). Print: leftover plans with the prefix (expect 0), real plans untouched (names + nextRunAt unchanged).
 End with: SUMMARY: N PASS, M FAIL.

PART 3: GATES (paste the LAST 15 LINES of each, RAW)
tsc, lint, build, verify-copy, verify-theme, verify-computed, verify-contrast, verify-plans, verify-plan-builder-e2, verify-plan-upcoming, verify-schedule-helpers, smoke, verify-plan-run-now.

PART 4: FINISH
Small commits (hook; dialog + entry points; verify script), message style "feat(plans): run now ...". Do not commit screenshots or scratch files; scratch goes to ~/Desktop/_scratch_3b2/ outside the repo. Add a short entry to memory.md (what was built, the exact run-now response shapes found in Part 0b, how to run the new script). RAW: git status --short (empty), git log --oneline -6, then git push origin main and git status -sb.
End with DEVIATIONS (anything done differently, any file outside the task, every row deleted with its exact filter) and UNVERIFIED. STOP.
```

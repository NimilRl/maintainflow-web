# CARD HYGIENE-1: keep everything inside the project + use stable PM error codes (MAC, Claude Code)

Destination: `maintainflow-web/cards/active/HYGIENE-1_scratch-rule-and-error-codes.md` (the agent moves it to `cards/done/` as its last step).

Prompt line:
`Read cards/active/HYGIENE-1_scratch-rule-and-error-codes.md and execute it exactly. Reply format: every result in its own RAW block, never write PASS without the raw block above it. Never print .env.local, tokens or passwords.`

```
ROLE
Only agent in maintainflow-web (Mac, main). Two parts, two separate commits groups. Never print secrets. NEW RULE FOR THIS CARD AND ALL FUTURE WORK: the agent writes NOTHING outside the repo folder (no ~/Desktop, no /tmp, no os.tmpdir, no home directory). Scratch files, probes, logs and screenshots go to <repo>/.scratch/<CARD-CODE>/ (a sub folder per card or topic), and .scratch/ is git-ignored.

PART 0
0.1 RAW: git status --short (must be empty, else STOP), git log --oneline -3.
0.2 RAW: every place that writes outside the repo or into tracked screenshots:
    grep -rnE "Desktop|homedir|os\.tmpdir|/tmp|_scratch" scripts src package.json AGENTS.md rules.md
    grep -rnE "tests/screenshots" scripts .gitignore AGENTS.md rules.md
    git ls-files tests/screenshots | wc -l

PART A: THE FOLDER RULE
A1 Create a tiny shared module scripts/_paths.mjs exporting SCRATCH_DIR (= <repo>/.scratch) and scratchPath(card, ...parts) that mkdirs and returns the path. Every script that writes files (screenshots, logs, probes) must use it. Default sub folders: .scratch/screenshots/ (all verify-* screenshots), .scratch/today/ (verify-today), .scratch/<CARD-CODE>/ (agent probes).
A2 Update every script found in 0.2 so nothing writes to ~/Desktop, /tmp or tests/screenshots any more. Screenshot file names stay the same, only the folder changes.
A3 Stop tracking old screenshots: `git rm -r --cached tests/screenshots` (the files stay on disk), add `.scratch/` and `tests/screenshots/` to .gitignore. If tests/screenshots is then empty and unused, leave the folder alone (do not delete files).
A4 Exclude .scratch from tooling so it never slows or breaks anything: add it to tsconfig.json "exclude", to the eslint ignores, and confirm `next build` does not pick it up.
A5 Docs: add to AGENTS.md ("Where things live") and rules.md a short rule: "Agents never write outside the repo folder. Scratch, probes, logs and screenshots go to .scratch/<card-or-topic>/ (git-ignored). Never commit anything from .scratch/." Add the same line to cards/README.md.
A6 Proof (RAW): grep of 0.2 again (expect 0 hits writing outside the repo); run node scripts/verify-theme.mjs and node scripts/verify-today.mjs, then `ls .scratch` and `git status --short` (must show NO screenshot changes, only your intended edits); `pnpm tsc --noEmit`, `pnpm lint`, `pnpm build` (last 15 lines each). Commit: "chore(repo): keep scratch and screenshots inside .scratch (git-ignored)".

PART B: STABLE PM ERROR CODES IN THE FRONTEND
Background: the backend now returns, on 409: error.code = PM_RUN_NOW_OPEN_WORK_ORDER | PM_PLAN_PAUSED | PM_RUN_NOW_TOO_SOON (run-now) and PM_PLAN_PAUSED | PM_NO_NEXT_RUN (skip-next). Envelope: { error: { code, message }, request_id }. 403 = no permission, 404 = plan not found in this site.
B1 RAW: how useRunPlanNow and the skip-next hook decide today which message to show (they match message TEXT). Show the function bodies (not whole files), and how the API client exposes the error body.
B2 Change both hooks to switch on error.code first. Keep every current user-facing behaviour: open-work-order 409 -> info message with a link to the open work order; paused -> paused message; too-soon -> the existing duplicate-click message; no-next-run -> a calm message ("This plan has no upcoming run to skip."); 403 / 404 as today. Keep the old message-text matching ONLY as a fallback when error.code is absent, with a comment saying why. Add the copy for the new case in the existing copy/i18n place (sentence case, no exclamation marks).
B3 Put the code constants and the mapping in ONE small file (e.g. src/features/maintenance-plans/pmErrorCodes.ts), no magic strings elsewhere.
B4 Proof (RAW): node scripts/verify-plan-run-now.mjs (must stay 10/10) and node scripts/verify-plans.mjs, verify-plan-upcoming, verify-smoke (last 15 lines each). Add 3 checks to verify-plan-run-now (or a new scripts/verify-pm-errors.mjs modelled on it) using route interception to return each code and assert the right message appears: PM_PLAN_PAUSED, PM_RUN_NOW_TOO_SOON, PM_NO_NEXT_RUN, and one response WITHOUT a code to prove the fallback still works. End with SUMMARY: N PASS, M FAIL. Test data prefix pw-pm-fe-err, deleted by exact id, real plans untouched (names + nextRunAt before/after).
B5 Commit: "feat(plans): use stable PM error codes in run-now and skip-next".

FINISH
Gates (RAW, last 15 lines each): tsc, lint, build, verify-copy, verify-theme, verify-computed, verify-contrast, verify-plans, verify-plan-run-now, verify-today, smoke. `git status --short` must show nothing under tests/screenshots or .scratch.
Last step: git mv cards/active/HYGIENE-1_scratch-rule-and-error-codes.md cards/done/ in the final commit; append a memory.md entry (the folder rule and the error-code mapping). RAW: git status --short (empty), git log --oneline -6, git push origin main, git status -sb.
End with DEVIATIONS (every script changed and why, every row deleted with its exact filter), UNVERIFIED, and the 3 places a reviewer should look first. STOP.
```

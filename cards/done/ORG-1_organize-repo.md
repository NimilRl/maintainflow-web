# CARD ORG-1: tidy the repo root (MAC, Antigravity, Gemini Flash High)

Paste this one line into the agent (this file must be in the repo root):
`Read CARD_ORGANIZE_REPO.md in the repo root and execute it exactly. Reply format: every result in its own RAW block, never write PASS without the raw block above it.`

```
NOTE: your Mac, Gemini Flash High, repo maintainflow-web, branch main. You are the ONLY agent allowed to touch the repo now. Never print tokens or passwords. This card MOVES files and fixes path references. It does NOT change app code behaviour and does NOT rewrite the content of any document (only path references inside them, and the new index files listed below). Nothing is deleted: anything not needed goes to ~/Desktop/_scratch_org/ outside the repo.

TARGET LAYOUT
Root keeps ONLY what agents and tools read every session or must be at the root:
  AGENTS.md, README.md, rules.md, memory.md, design.md
  + tool/config files: package.json, pnpm-lock.yaml, pnpm-workspace.yaml, tsconfig.json, next.config.ts, next-env.d.ts, eslint.config.mjs, postcss.config.mjs, components.json, orval.config.ts, skills-lock.json, .env.example, .env.local, .gitignore
  + folders: src, scripts, tests, public, docs, cards (and the tool folders .agents, .kilo, .next, node_modules: leave untouched)

docs/
  README.md                       (new index: one line per file below, and what each is for)
  product/        prd.md, differentiation.md, MAINTAINX_FLOW.md, MAINTAINX_SETTINGS.md, task.md
  architecture/   architecture.md, API_CONTRACT.md
  design/         REDESIGN_PHASE1.md, REDESIGN_PHASE1B.md
  plans/          cost_ledger_plan.md, REMAINING_WORK.md
  standards/      BACKEND_RULES.md
  team/           FRIEND_TASKS.md, PLANNER_PRIMER_FRIEND.md, FRIEND_ONBOARDING.md (and STAND_IN_PLANNER_KIT.md, BUILD_SYSTEM.md, START_HERE.md, DEV_LOG.md if present)
cards/
  README.md                       (new: the card rules below)
  active/   cards not finished yet (CARD_TODAY_HOME.md goes here as TODAY-1_home-today.md if present)
  done/     finished cards (CARD_3B2_RUN_NOW.md goes here as 3B-2_run-now.md)

If a listed file does not exist, skip it and say so. If a file exists that is NOT listed (a .md or other loose file in the root), read its first 15 lines, put it in the best-fitting folder above, and list it under DEVIATIONS. CARD_ORGANIZE_REPO.md itself moves to cards/done/ORG-1_organize-repo.md as the LAST step before the final commit.

PART 0: START
a) RAW: git status --short. It may only show untracked .md files (BACKEND_RULES.md, FRIEND_TASKS.md, PLANNER_PRIMER_FRIEND.md, REMAINING_WORK.md, CARD_*.md, CARD_ORGANIZE_REPO.md). Anything else modified: STOP and report.
b) RAW: `ls -la` of the repo root (before).
c) RAW: `git ls-files | grep -E '^(files\.zip|tsconfig\.tsbuildinfo)$'` and the lines of .gitignore. files.zip and tsconfig.tsbuildinfo must not be in git.

PART 1: FIND EVERY REFERENCE FIRST (before moving anything)
RAW: `grep -rnE "(prd|differentiation|MAINTAINX_FLOW|MAINTAINX_SETTINGS|task|architecture|API_CONTRACT|REDESIGN_PHASE1B?|cost_ledger_plan|REMAINING_WORK|BACKEND_RULES|FRIEND_TASKS|PLANNER_PRIMER_FRIEND|CARD_[A-Z0-9_]+)\.md" . --include="*" --exclude-dir=node_modules --exclude-dir=.next --exclude-dir=.git -l` then the matching lines (file:line) for each. Pay special attention to AGENTS.md, rules.md, memory.md, README.md, design.md, scripts/*.mjs and package.json (a script that READS one of these files by path would break when it moves). Say which files are read by code and which are only mentioned in text.

PART 2: MOVE
- Tracked files: `git mv` (keeps history). Untracked files: plain `mv`.
- files.zip: move to ~/Desktop/_scratch_org/ (do not delete). Add `files.zip` and `tsconfig.tsbuildinfo` to .gitignore if not there.
- Create docs/README.md and cards/README.md. cards/README.md content: 
  "Cards: one file per build card. Name: <CODE>_<topic>.md (e.g. TODAY-1_home-today.md). New cards live in cards/active/. When a card is finished and its report is accepted, the agent moves it to cards/done/ in its last commit. Prompt line to run a card: Read cards/active/<file> and execute it exactly. Reply format: every result in its own RAW block, never write PASS without the raw block above it."
- Then fix every path reference found in Part 1 to the new location (relative paths where the file refers to a sibling doc). Content changes allowed ONLY for path references.
- Update AGENTS.md: add (or update) a short section "Where things live" listing root files, docs/ folders and cards/ with the card rule above, and a line "New standalone documents go in docs/<folder>/, new cards in cards/active/. Never add loose .md files to the repo root." Update README.md the same way if it has a project-structure section.
- Update memory.md: one new dated entry "Repo reorganised" with the new layout and the card rule (append only, do not edit old entries).

PART 3: PROVE NOTHING BROKE
a) RAW: `ls -la` of the root (after) and `find docs cards -type f | sort`.
b) RAW: the Part 1 grep again. Expect 0 hits that still use an old root path (a bare filename mention in prose is fine only if the text still makes sense; list any you left on purpose).
c) RAW (last 15 lines each): pnpm tsc --noEmit, pnpm lint, pnpm build, node scripts/verify-copy.mjs, node scripts/verify-contrast.mjs, node scripts/verify-theme.mjs, node scripts/verify-computed.mjs. If any script reads a moved file, fix the path and say so.
d) RAW: `git status --short` before committing: only renames (R), new index files, .gitignore, AGENTS.md, memory.md, README.md and reference fixes.

PART 4: FINISH
Commits: (1) "chore(repo): move docs into docs/ and cards into cards/", (2) "docs: where-things-live in AGENTS.md, README, memory". Move this card file as described, commit it with (2). RAW: git status --short (empty), git log --oneline -4, `git push origin main`, `git status -sb`.
End with DEVIATIONS (every file placed by judgement, every reference changed) and UNVERIFIED. STOP.
```

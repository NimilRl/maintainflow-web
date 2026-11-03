# AGENTS.md — entry point (auto-loaded by the agent)

Read the doc set in this order before ANY task, then follow it:
1. rules.md                          — binding coding rules + honesty contract (READ FIRST)
2. memory.md                         — running log; the latest ▶ RESUME HERE is the current position
3. docs/product/task.md              — the build plan; work the current (▶) task only
4. docs/product/prd.md               — product: what we're building + MVP scope
5. docs/architecture/architecture.md — stack, folders, data flow, codegen
6. design.md                         — design system, tokens, shadcn usage
7. docs/architecture/API_CONTRACT.md — the REAL backend (endpoints, auth). API > docs for data shapes.
8. docs/product/MAINTAINX_FLOW.md    — page-by-page flow of MaintainX — a REFERENCE, not a cage
9. docs/product/MAINTAINX_SETTINGS.md— the Settings area + new entities (feature flags, labels, org settings, roles, PO/portals/meters, time&cost, custom fields)
10. docs/product/differentiation.md  — build it BETTER than MaintainX; owner's ranked priorities (the tiebreaker)

Mindset: MaintainX is a REFERENCE, not a template to copy. Build in the smartest order and make it
BETTER than MaintainX per docs/product/differentiation.md. On any tie, serve the owner's highest-ranked priority.

Workflow: PLAN mode first for a new phase (produce/patch docs/product/task.md, get human approval) → BUILD one
task → self-verify with evidence → hand visual to human as NEEDS HUMAN CONFIRMATION → update
memory.md + check off docs/product/task.md → next. One task at a time. Never claim UI works; you can't see it.
End EVERY task with the mandatory Evidence block (see rules.md).

## Where things live
- **Root** keeps ONLY files read every session or required at root:
  `AGENTS.md`, `README.md`, `rules.md`, `memory.md`, `design.md`, plus tool configs (`package.json`, `pnpm-lock.yaml`, `pnpm-workspace.yaml`, `tsconfig.json`, `next.config.ts`, `next-env.d.ts`, `eslint.config.mjs`, `postcss.config.mjs`, `components.json`, `orval.config.ts`, `skills-lock.json`, `.env.example`, `.env.local`, `.gitignore`).
- **`docs/`**: project documentation by category:
  - `docs/product/`: `prd.md`, `differentiation.md`, `MAINTAINX_FLOW.md`, `MAINTAINX_SETTINGS.md`, `task.md`
  - `docs/architecture/`: `architecture.md`, `API_CONTRACT.md`
  - `docs/design/`: `REDESIGN_PHASE1.md`, `REDESIGN_PHASE1B.md`
  - `docs/plans/`: `cost_ledger_plan.md`, `REMAINING_WORK.md`
  - `docs/standards/`: `BACKEND_RULES.md`
  - `docs/team/`: `FRIEND_TASKS.md`, `PLANNER_PRIMER_FRIEND.md`
- **`cards/`**: build cards:
  - `cards/active/`: cards in progress
  - `cards/done/`: completed build cards
  - *Card rules:* Cards: one file per build card. Name: `<CODE>_<topic>.md` (e.g. `TODAY-1_home-today.md`). New cards live in `cards/active/`. When a card is finished and its report is accepted, the agent moves it to `cards/done/` in its last commit. Prompt line to run a card: `Read cards/active/<file> and execute it exactly. Reply format: every result in its own RAW block, never write PASS without the raw block above it.`
- **Scratch rule:** Agents never write outside the repo folder. Scratch, probes, logs and screenshots go to `.scratch/<card-or-topic>/` (git-ignored). Never commit anything from `.scratch/`.
- **Rule:** New standalone documents go in `docs/<folder>/`, new cards in `cards/active/`. Never add loose `.md` files to the repo root.


<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

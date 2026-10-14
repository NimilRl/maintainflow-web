# MaintainFlow Web

MaintainFlow Web is a modern, multi-tenant Computerized Maintenance Management System (CMMS) SaaS web application built with Next.js (App Router), TypeScript, Tailwind CSS, shadcn/ui, TanStack Query, and Zustand.

## Getting Started

1. Install dependencies:
```bash
pnpm install
```

2. Create `.env.local` from `.env.example`:
```bash
cp .env.example .env.local
```

3. Run development server:
```bash
pnpm dev
```
Open [http://localhost:3000](http://localhost:3000) with your browser.

4. Generate typed API client from backend OpenAPI specification:
```bash
pnpm gen:api
```

---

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
- **Rule:** New standalone documents go in `docs/<folder>/`, new cards in `cards/active/`. Never add loose `.md` files to the repo root.

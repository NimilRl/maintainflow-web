# AGENTS.md — entry point (auto-loaded by the agent)

Read the doc set in this order before ANY task, then follow it:
1. rules.md          — binding coding rules + honesty contract (READ FIRST)
2. memory.md         — running log; the latest ▶ RESUME HERE is the current position
3. task.md           — the build plan; work the current (▶) task only
4. prd.md            — product: what we're building + MVP scope
5. architecture.md   — stack, folders, data flow, codegen
6. design.md         — design system, tokens, shadcn usage
7. API_CONTRACT.md   — the REAL backend (endpoints, auth). API > docs for data shapes.
8. MAINTAINX_FLOW.md — page-by-page flow of MaintainX — a REFERENCE, not a cage
9. MAINTAINX_SETTINGS.md — the Settings area + new entities (feature flags, labels, org settings, roles, PO/portals/meters, time&cost, custom fields)
10. differentiation.md — build it BETTER than MaintainX; owner's ranked priorities (the tiebreaker)

Mindset: MaintainX is a REFERENCE, not a template to copy. Build in the smartest order and make it
BETTER than MaintainX per differentiation.md. On any tie, serve the owner's highest-ranked priority.

Workflow: PLAN mode first for a new phase (produce/patch task.md, get human approval) → BUILD one
task → self-verify with evidence → hand visual to human as NEEDS HUMAN CONFIRMATION → update
memory.md + check off task.md → next. One task at a time. Never claim UI works; you can't see it.
End EVERY task with the mandatory Evidence block (see rules.md).

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

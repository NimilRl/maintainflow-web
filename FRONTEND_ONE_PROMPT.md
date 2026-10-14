# One prompt: migrate the frontend to the updated API

Open your **frontend** repo in Antigravity on a machine that can reach the Tailscale address, commit or stash your work, then paste everything inside the code block.

```
You are working in my FRONTEND repository. Migrate it from the old backend API to the updated one. Work in phases, in order. Commit after each phase. Stop at the two CHECKPOINTS and wait for me. Never claim you ran something you did not run; paste real output for every check. Never print or store tokens, passwords or secrets.

SOURCES OF TRUTH
  API docs UI:   https://eliteserver.tail46b86c.ts.net:8443/api/docs#/
  API spec JSON: https://eliteserver.tail46b86c.ts.net:8443/api/docs-json
The spec is the truth. Where this prompt disagrees with the spec, the spec wins; write the disagreement in the plan file.

PHASE 0 - Setup
Create and switch to a branch feat/api-migration. Create the folder docs/audit/api/. Download the spec to docs/audit/api/swagger.json (PowerShell: Invoke-WebRequest -Uri "https://eliteserver.tail46b86c.ts.net:8443/api/docs-json" -OutFile "docs/audit/api/swagger.json"; otherwise curl). Do not disable TLS verification. If the download fails, stop and ask me to save the file there, then continue from it. Validate the JSON and print: OpenAPI version, number of paths, number of operations, servers. Keep a dated copy (swagger-YYYY-MM-DD.json).

PHASE 1 - Read-only audit (no application code changes)
1. Write docs/audit/api/swagger-summary.md: for every tag a table of method, path, summary, auth (bearer or public), request schema, success status code, response schema, documented error codes, X-Site-Id yes or no; a table of every schema (properties, required, enums, formats); the global conventions (auth scheme, pagination parameters and envelope, error body shape, headers); every deprecated operation.
2. Find how the frontend makes requests (HTTP wrapper, interceptors, token storage, refresh logic, error handling, pagination handling, base URL and env variables). Then search the WHOLE codebase (source, hooks, services, stores, utils, mocks, tests, env files) for every API call, including dynamically built URLs. Write docs/audit/api/FRONTEND_API_CALLS.md: id F-001..., method, path as written, file and line, function or hook, screen or component, request fields sent, response fields read, error handling, pagination handling. Also list: every place tokens are stored or read, every login request, every status-code check (=== 200, === 201), every place a response is assumed to be an array or to have .data, every hard-coded role id, status, priority or enum string. Anything you cannot resolve goes under 'Unresolved calls'.
3. Write docs/audit/FRONTEND_MIGRATION_PLAN.md. Match every F-id to the spec and give it a status: OK, CHANGED, REMOVED, DEPRECATED or UNKNOWN, with the exact differences, files to change and risk. Check these expected backend changes and report for each whether the frontend is affected (verify in the spec first):
   a) Login needs a company slug (read LoginDto).
   b) Refresh no longer takes userId; the refresh token ROTATES: every refresh returns a new refresh token that must replace the old one; reusing an old one ends the session; everyone logs in once after the backend deploy.
   c) GET /auth/me replaces POST /auth/me (deprecated).
   d) DELETE returns 204 with no body; action endpoints (start, complete, cancel, hold, assign, approve, reject) return 200, not 201.
   e) Lists return a plain array by default and { data, meta } when page or pageSize is sent, plus an X-Total-Count header; work orders offer one pagination style at a time.
   f) Error bodies carry a stable code field; list the codes in the spec.
   g) X-Site-Id header on site-scoped endpoints.
   h) Attachments: three steps (POST presigned-url, PUT file straight to storage, POST confirm), signed short-lived download URLs.
   i) Invites: public accept-invite, resend, revoke, reactivate; the invite response has no token; role ids may be slugs like system-role-viewer, not UUIDs.
   j) Password flows: forgot, reset, change; sessions list and revoke; logout-all.
   k) Changed enums, statuses and fields in work orders, assets, parts, PM plans, work requests, costs.
   l) Public portal form: site public key and CAPTCHA token.
   Then list every operation in the spec that no frontend call uses, grouped by module, with a recommendation (parity with an existing screen, useful new feature, admin only, not for the UI) and a size (S, M, L). Finish with an ordered task list M-01..: API client base; auth; errors; pagination; one task per module (users, sites, roles and teams, assets, work orders, PM, inventory, work requests, attachments, categories, locations, vendors, analytics, notifications); optional new-feature screens; verification. Add a 'Questions for me' section (for example where the company slug should come from: login field, subdomain or query string).
Commit the docs.

*** CHECKPOINT 1 ***
Print: operation count, F-id count, counts of OK, CHANGED, REMOVED, DEPRECATED, UNKNOWN, unresolved calls, the list of questions, and the list of unused endpoints as a numbered list so I can pick which new screens to build (write 'I will tell you which numbers'). STOP and wait for my answers.

PHASE 2 - Core migration (after my answers)
Do one task at a time; after each run type-check, lint, build and tests; commit 'M-<id>: <title>'; mark it DONE in the plan.
1. Types: add openapi-typescript as a dev dependency; generate types from docs/audit/api/swagger.json into the project's API folder; add script 'api:sync' that downloads the live spec, regenerates the types, and exits non-zero with a readable list of changed paths and schemas if it differs from the committed spec.
2. API client: one HTTP layer; base URL from one env variable (document it in .env.example, no real values); Authorization from the in-memory access token; X-Site-Id from the active-site store where the spec lists it; accept any 2xx; return undefined for 204; fix code that read response.data after deletes or actions or checked for 201.
3. Auth: login with the company slug (field on the login form, remember the last slug, source per my answer); refresh exactly as the spec defines, replace the stored refresh token every time, serialise concurrent refreshes with one shared promise (parallel 401s cause ONE refresh, then retry the queued requests), on any refresh failure clear the session and go to login with 'Your session ended, please log in again.', never loop; GET /auth/me; logout; handle old stored tokens after deploy without an error loop; add forgot-password, reset-password, change-password, invite-acceptance (public route, token from the link) and sessions pages if missing, using the spec's field names.
4. Errors: one error type from the new error body and one dictionary file mapping every error code in the spec to a user message; field errors beside inputs for 400 and 422; 401 refresh; 403 permission message; 409 with specific text for INVALID_STATE_TRANSITION, TIMER_ALREADY_RUNNING and PROCEDURE_INCOMPLETE; 402 plan or subscription; 429 with Retry-After; 5xx with the requestId available under details.
5. Pagination: one list helper returning { items, total, page, pageSize, hasNextPage } for both response shapes, sending page and pageSize (or the cursor parameters for work orders), reading X-Total-Count, respecting the maximum page size; update the shared table, list and infinite-scroll components.
6. Remove UUID validation from role id fields.
7. Tests: refresh serialisation (10 parallel 401s cause one refresh), token replacement, error mapper, list helper for both shapes, 204 handling.

PHASE 3 - Module migration
ONE module per commit, in the plan's order. For each: read the module's spec section and its F-ids; replace each old call with the new endpoint using the generated types (no 'any'); update request and response fields exactly (the backend rejects unknown fields with 400); update forms, tables, detail pages, filters and stores; replace hard-coded enum strings with the generated types; use the shared list helper, error mapper and X-Site-Id; add or update a test per changed API function (mock with the spec's examples); run type-check, lint, build, tests; commit 'M-<id>: <module> migrated'; mark DONE.
Module notes (verify against the spec):
- Users: invite, accept-invite, suspend, reactivate, resend and revoke invite, site access, skills, delete, search and status filters, role picker from GET /roles.
- Sites: create, update, public key regeneration; switching the active site refetches site-scoped data.
- Teams: list by site, create and edit with members, delete.
- Assets: list with filters, hierarchy, QR or barcode lookup, status, downtime start and end, history, CSV import with per-row dry-run results, category is now a category id.
- Work orders: list, create, update, start, complete (PROCEDURE_INCOMPLETE: show which required checklist items are missing), cancel, hold, reopen with reason, duplicate, bulk status, assign, timers (409 when a timer already runs anywhere), costs and reversal, comments, approve and reject, sub work orders, vendors, parts and consume (insufficient stock), checklists and item check, signatures, templates, print.
- Preventive maintenance: list, create (legacy frequency and the new schedule shape as the spec shows), preview, upcoming, run-now (PM_* error codes), skip-next, toggle (PATCH), jobs status.
- Inventory: parts CRUD, adjust, per-location quantities, transactions ledger (cursor pagination), transfers, cycle counts, purchase orders.
- Work requests: list, detail, create, update, comments, approve, decline; the public portal form with the site public key, the Cloudflare Turnstile token and a tracking-code result.
- Attachments: replace the old multipart upload with the three-step flow (PUT to the returned URL with exactly the headers it requires and NO Authorization header; progress bar; specific errors for type, size and mismatch); fetch signed download URLs on demand and never cache them; delete. If the browser blocks the PUT because of CORS, report it to me, do not work around it.
- Categories, locations, vendors (and vendor contacts): CRUD, delete returns 204, lists paginate.
- Analytics and reports: new query parameters and response shapes.
- Notifications: list, mark read, unread count; check the Socket.IO URL, namespace and auth.
- Global search and the audit-log viewer if those screens exist.
Do not change visual design beyond what new fields require. If the spec has no equivalent for something the UI does, add it to a 'Blocked on backend' table in the plan with its F-id; do not fake it. Leave no commented-out old calls. Each commit must build.

PHASE 4 - New screens
Build only the unused endpoints I selected at CHECKPOINT 1, using the existing design system, routing, forms and state; no new UI library. Each screen has loading, empty, error and success states, permission checks (hide what the user cannot use), validation matching the DTO constraints (min, max, length, enums, formats), tests for the API functions and one component test per screen, and works at phone width. Anything the API shows only once (a signing secret, an API key) is displayed once with a copy button and a warning and never stored.

PHASE 5 - Verification and cleanup
1. Run type-check, lint, build and all tests and paste the summary. Search for leftovers and fix them: POST /auth/me, userId in refresh requests, status === 201 checks on actions or deletes, reading response.data after delete, UUID checks on role ids, old enum strings, hard-coded base URLs, tokens in console.log, commented-out old code, unused API functions. Run 'npm run api:sync' and show there is no diff.
2. Write a contract check script (scripts/verify-api-contract) that confirms every API function's method and path exists in docs/audit/api/swagger.json; add it to the test or CI step; paste the result.
3. Live run against https://eliteserver.tail46b86c.ts.net:8443. Read the test company slug and the credentials of an ADMIN user and a read-only user from environment variables I set in my shell (names: E2E_SLUG, E2E_ADMIN_EMAIL, E2E_ADMIN_PASSWORD, E2E_RO_EMAIL, E2E_RO_PASSWORD); never print or write them. If they are not set, stop and tell me how to set them. With Playwright (install as a dev dependency) or the frontend's own API layer, check and record pass or fail with endpoint and status for: login with slug; five parallel requests with an expired access token cause one refresh and the new refresh token replaces the old; logout; GET /auth/me; one list per module (envelope and X-Total-Count); create, update and delete one record per module (204 on delete; clean up what you created); a work order lifecycle (create, start, timer start and stop, complete, reopen); a required checklist item blocks completion; attachment upload through the three-step flow and a signed download; a read-only user's write attempt shows a permission message; a conflict error shows the right message; the notifications list and live socket.
4. Frontend faults get fixed with a test. Backend faults (spec and behaviour disagree) are NOT worked around: put them in a 'Backend issues' table with endpoint, expected versus actual and requestId.
5. Write docs/audit/FRONTEND_VERIFICATION.md: coverage counts (F-ids covered, migrated, blocked), the results table, the backend issues table, remaining risks (where the refresh token is stored, CORS to the storage host, Socket.IO behind the proxy), and a release checklist (deploy backend first, clear old sessions, tell users to log in again, set new env variables, rollback steps).

*** CHECKPOINT 2 ***
Print a summary table: phase, status, evidence, what I must do next. Stop.
```

**Notes:** `eliteserver.tail46b86c.ts.net` is a Tailscale address, so the machine running the agent must be on your tailnet; if the download fails, save the JSON into `docs/audit/api/swagger.json` yourself. Set the five `E2E_*` environment variables in your own shell before phase 5 and never paste them into chat.

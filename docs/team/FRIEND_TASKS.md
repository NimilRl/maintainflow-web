# FRIEND_TASKS.md: what to build, in order (backend PC)

Rules: docs/standards/BACKEND_RULES.md applies to every task. One task at a time. One branch per task (`feat/<topic>`), one commit per step.
Every task ends with: unit tests + `scripts/verify-<module>-api.js` (`SUMMARY: N PASS, M FAIL`, 0 FAIL) + Swagger + HANDOFF note + clean `git status`.
Do not merge until 0 FAIL and the owner approves.

---

## PHASE 0: setup (do once)
- [ ] Copy docs/standards/BACKEND_RULES.md into repo root
- [ ] Backup DB (pg_dump -Fc), report path + size
- [ ] `git checkout master && git merge --ff-only feat/pm-actions`
- [ ] Rotate the Postgres password (update .env, never print it)

## PHASE 1: cleanup of PM (small, branch `feat/pm-hardening`)
| # | Task | Done when |
|---|---|---|
| 1.1 | Site scoping in all 6 PM lookups: always filter `{ id, tenantId, siteId }`, remove the `if (siteId)` condition | Test: plan of another site returns 404 on every PM route |
| 1.2 | `jobs/status` permission: decide UPDATE vs RUN (ask owner), apply, re-prove role matrix | verify-pm-api.js still 0 FAIL, no role lost read access |
| 1.3 | Clean test data: delete only rows with prefixes `pw-pm-vrf-`, `pw-pm-audit-`, `pw-pm-2b-` (exact ids). Leave `pw-pm-fe-` and real plans ("Montly oil change", "montuly water change", "sample ...") untouched | Before/after counts printed |
| 1.4 | Decide what to do with the ~20k test work orders (propose, do NOT delete without owner OK) | Written proposal + count query |

## PHASE 2: INV-1, Parts stock (branch `feat/inventory-adjust`)
- [ ] `POST /inventory/parts/:id/adjust` atomic (guarded updateMany inside one $transaction)
- [ ] `GET /inventory/parts/:id/transactions` newest first: type, signed quantity, unitCost, notes, workOrder {id, woNumber}, createdBy, createdAt, location
- [ ] Keep existing guards and 400 behavior; other tenant/site = 404
- [ ] Race test: 2 simultaneous adjusts that would overdraw, exactly one succeeds, stock never negative
- [ ] `scripts/verify-inventory-api.js`, `HANDOFF_inventory.md`

## PHASE 3: pick ONE (owner decides)
**Option B: Meters**
- [ ] Tables: meters (asset, name, unit, tenantId, siteId), meter_readings (value, readAt, createdBy)
- [ ] Endpoints: CRUD meters, POST reading (reject lower value for odometer-type meters), list readings
- [ ] Permissions: `meters.read/create/update/delete`, seeded; Admin+Manager write, others read
- [ ] (Later card) meter-based PM trigger

**Option C: WO attachments + sub-work-orders**
- [ ] Attachments: presigned upload, file type/size limits, list/delete, tenant+site scoped
- [ ] Sub-WOs: parentId on work orders, list children, block closing parent while children open (409)
- [ ] Permissions + verify script + HANDOFF

## PHASE 4: later (only when owner says)
- Settings (org, sites, roles, users)
- Hardening pass (security review, pagination everywhere, audit log, performance)

---

## HOW EACH TASK REPORT LOOKS
1. Backup path + size
2. `git status` before/after, `git log -3`
3. Unit test output (raw)
4. Verify script full output (raw), ending with SUMMARY line
5. Swagger check for new paths
6. DEVIATIONS (anything done differently, every row deleted with its filter)
7. UNVERIFIED (what was not proven)
Paste the whole report to the owner. Owner pastes it to the planner chat for review.

## HARD NO
- No reset / truncate / drop / rename on the live DB
- No `prisma migrate deploy` (old pending migrations exist)
- No printing .env, tokens, passwords
- No broad deleteMany (DB is shared with the owner's tests)
- No push to a remote unless the owner asks

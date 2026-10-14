# REMAINING WORK — MaintainFlow (as of 2026-10-06)

## Already live
Auth · Work orders · Assets · Parts · Cost ledger · Preventive Maintenance (engine + UI) · Warm Paper design

## Small finish items (owner = whoever holds that machine)
| # | Item | Side | Size |
|---|---|---|---|
| 1 | Polish 3 recovery (commit time-format code, restore verify-plan-upcoming.mjs, push) | Mac | small |
| 2 | 3B-2 "Run now" button on plan page (backend proven) | Mac | small |
| 3 | PM lookups: site filter always applied (remove `if (siteId)`), add tests | Backend | small |
| 4 | jobs/status guard: decide UPDATE vs RUN key | Backend | tiny |
| 5 | Merge feat/pm-actions into master | Backend | tiny |
| 6 | Rotate Postgres password (it was printed once) | Backend | tiny |
| 7 | Clean test data and the ~20k test work orders | Backend | small |

## New features (pick ONE per person; each = backend + frontend)
| # | Feature | Why | Size |
|---|---|---|---|
| A | Parts: atomic stock adjust + transaction history (INV-1) | stock safety + log | small |
| B | Meters (readings, meter-based PM triggers) | PM beyond calendar | medium |
| C | WO attachments (photos/files) + sub-work-orders | field use | medium |
| D | Settings (org, sites, roles, users) | admin needs | medium |
| E | Home "Today" page + Cmd+K search | daily use | medium |
| F | Hardening pass (security, perf, pagination, audit log) | pre-launch | medium |

## Suggested split
- Friend (backend PC): items 3-7 first, then A (INV-1), then B or C.
- Owner (Mac): items 1-2, then frontend for whatever the friend ships (use his HANDOFF note).
- Rule: backend feature merges first, frontend follows from the HANDOFF note.

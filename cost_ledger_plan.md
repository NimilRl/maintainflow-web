# cost_ledger_plan.md: Cost Ledger v1 (approved plan)

Status: owner-approved defaults. Replaces the "awaiting approval" note in memory.md Session 33.
Nothing here is built yet. Do NOT log any phase as done until it is verified live.

## Locked decisions
- Cost SOURCE (manual | inventory_part | internal_labor | vendor) is separate from cost TYPE.
- Reporting buckets stay labor | parts | other. Analytics must not break.
- KEEP the existing CostType enum column as the reporting bucket. Add new columns beside it. Never change or drop it.
- Corrections are reversal rows (negative total, same bucket), never edits or deletes. Every reversal has a reason.
- Snapshot at transaction time: part price, labor rate, descriptions. Old WOs never change when prices change.
- Insufficient stock BLOCKS (409). Stock never goes negative.
- All schema changes are additive. No reset, truncate, drop, or --accept-data-loss.
- Price overrides, rate visibility and reversals are permission-gated.

## Sequence (one card at a time)
| Step | What | Runs where | Model |
|---|---|---|---|
| A1 | Backend: GET costs, reverse endpoint, source columns, cost permissions | Friend's PC, backend repo | Claude Opus (Sonnet fallback) |
| A1-FE | Frontend: costs list from the new endpoint, Reverse action, "Reversed" badge | Your Mac | Gemini |
| B1 | Backend: atomic part consumption (stock down + WO-linked stock transaction + cost, one DB transaction) | Friend's PC | Claude Opus |
| B1-FE | Frontend: "Add part" picker in WO costs (price from part, stock check) | Your Mac | Claude Sonnet |
| C1 | Backend: user cost rate + labor cost derived from time entries, no double counting | Friend's PC | Claude Opus |
| C1-FE | Frontend: rates in Users, labor lines in WO costs | Your Mac | Gemini |

Later, only if needed: custom cost types (tenant-wide), vendor service costs, unified ledger UI,
related-page histories, expanded reporting, tax and multi-currency.
Why this order: reversal is the biggest gap today (a wrong cost cannot be fixed). Parts consumption is the
biggest CMMS value. Custom types are nice-to-have.

## Safety rules for every backend card
- The backend is LIVE and serves the frontend. Work on a git branch. Take a pg_dump backup first.
- Generate migrations with `prisma migrate dev --create-only`, read the SQL, and apply only if it is additive.
- If Prisma asks to reset the database, answer NO and stop.
- Test on rows titled "pw-...". Never edit or delete existing data.
- Regenerate the OpenAPI so the frontend can run `pnpm gen:api`.

## Facts to re-verify before building (memory.md may be off)
1. Session 33 says costType is a "string". The OpenAPI shows it that way, but the DTO validates a Prisma
   enum (labor | parts | other). Confirm in schema.prisma.
2. Session 33 says quantity >= 1. The Sept 28 fix used a positive-number rule (> 0). Confirm the actual DTO.
3. Confirm analytics sums totalCost (so negative reversal rows net out) and does not recompute quantity x unitCost.
4. Check whether the backend repo commits the Sept 28 fixes (work_requests seed, AddCostDto).

## Open product questions (answer before B1)
- Reversing a part consumption: return stock automatically? Recommended: yes, with an explicit toggle, default ON.
- Which stock location does consumption use? Recommended: user picks; default the part's main location.
- Should completed or cancelled WOs block normal cost creation? Deferred. Reversal stays allowed for privileged roles.

# BACKEND_RULES.md: standards for every backend change (MaintainFlow)

Read this before any backend task. A task is NOT done until every rule here is met and proven with raw output.

## 1. Live database safety
- Take a backup before any schema or data change: `pg_dump -Fc` (password only through the PGPASSWORD environment variable, never printed), then verify size > 0 and `pg_restore --list` works. Report the path and size.
- Migrations are additive only: ADD COLUMN, CREATE INDEX, CREATE TYPE, ALTER TYPE ADD VALUE, CREATE TABLE. NEVER reset, truncate, drop, rename, or use --accept-data-loss. If Prisma asks to reset the database, answer NO and stop.
- Do not run `prisma migrate deploy` while old pending migrations exist (20260918143331_add_wo_missing_fields contains RENAME and DROP TYPE; 20260926000001_add_pm_job_records has an invalid first line). Hand-write the SQL, paste it, apply with psql (ON_ERROR_STOP=1), then `prisma migrate resolve --applied <name>`.
- Seeds are idempotent upserts only. Never deleteMany roles, permissions or role_permissions.

## 2. Tenancy and sites
- Every lookup filters { id, tenantId }. Data that belongs to a site also filters siteId (req.activeSiteId). A record of another tenant or site answers 404, never 403 and never data.

## 3. Permissions
- Keys live in src/shared/rbac/permissions.constants.ts and are added to prisma/seed.ts (idempotent). Every route has @RequirePermissions.
- A new module gets its own keys (<module>.read / .create / .update / .delete, plus action keys). Admin and Manager get write access; other roles get read only unless the owner says otherwise.
- After changing guards, prove the role matrix with a script (rule 7) and compare read access before and after: nobody may silently lose access.

## 4. API shape
- Success: { data, request_id } through the ResponseInterceptor. Errors: { error: { code, message }, request_id }.
- DTOs use class-validator (whitelist and forbidNonWhitelisted are on) and Swagger decorators (@ApiProperty / @ApiPropertyOptional) so the frontend's orval client can generate types.
- Statuses: 201 create, 200 update or action, 204 delete, 400 validation, 403 permission, 404 missing or out of scope, 409 conflict or invalid state.

## 5. Concurrency
- Any "check, then write" rule (stock, run-now, status changes) must be atomic: a guarded updateMany (WHERE quantity >= x) or a row lock (SELECT ... FOR UPDATE) inside one $transaction. Prove it with a test that fires two simultaneous calls.

## 6. Money, stock and schedules
- Snapshot prices, rates and descriptions at transaction time. Corrections are reversal rows, never edits. Dates are stored as UTC instants; schedule math follows the plan's time zone.

## 7. Every feature ships with
1. Unit tests for the pure logic.
2. A verify script `scripts/verify-<module>-api.js` that prints a role x route status matrix, the semantic checks, its own cleanup, leftover counts, "demo data unchanged", and ends with `SUMMARY: N PASS, M FAIL`. Model it on scripts/verify-pm-api.js.
3. Swagger updated (/api/docs shows the new paths).
4. A HANDOFF note for the frontend owner: each endpoint (method, path, permission), request and response examples, error cases, limits, what is NOT supported, the SUMMARY line, and the commit hash.

## 8. Test data
- Prefix: `pw-<module>-vrf-`. The frontend tests use `pw-pm-fe-`. Delete only rows you created, by exact id AND prefix. Never run a broad deleteMany: the database is shared with the frontend owner's tests.

## 9. Secrets and files
- Never print .env, tokens or passwords. Never hardcode credentials. Never commit scratch scripts (use %TEMP%). The repo root contains only real project files.

## 10. Git
- Branch `feat/<topic>`. One commit per step. `git status` is clean before you start and after you finish. No push to a remote unless the owner asks. Merge only after the verify script shows 0 FAIL and the owner approves.

## 11. Reports
- Every command whose result matters is pasted as raw output in its own block. Never write PASS, Matched, correct or None without the raw block that proves it. End with DEVIATIONS (everything done differently, every file created outside the task, every row deleted with its exact filter) and UNVERIFIED.

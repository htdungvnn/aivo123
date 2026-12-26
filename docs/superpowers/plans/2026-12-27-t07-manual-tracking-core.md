# T07 Manual Tracking Core Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement the approved MVP Manual Tracking Core for water actuals, sleep actuals and explicit check-in records with shared contracts, authenticated D1 persistence, append-only correction revisions, OpenAPI documentation and automated verification.

**Architecture:** Add one polymorphic `tracking_records` owner table and one append-only `tracking_record_revisions` table under the existing Hono/Cloudflare Worker D1 architecture. Expose discriminated Zod DTOs from `packages/contracts`, implement `/api/tracking` routes in a focused domain module using verified Better Auth sessions, and keep Planner, target, metric, AI and client persistence concerns out of this slice.

**Tech Stack:** TypeScript, Zod 4.6.6, Hono, Cloudflare Workers, D1/SQLite, OpenAPI 3.1, Vite Plus/Vitest.

**Spec:** `docs/superpowers/specs/2026-12-27-t07-manual-tracking-core-design.md`; approved planning contract in `docs/plans/AIVO-MASTER-IMPLEMENTATION-PLAN.md` T07.

## Global Constraints

- Ownership is derived from the verified session; request DTOs must not accept `userId`.
- Water `amountMl = 0` is valid and is never converted to unknown or achievement.
- Sleep uses `[startAt, endAt)`; touching endpoints are accepted and real overlaps return `409 TRACKING_INTERVAL_CONFLICT`.
- Sleep `occurredAt` is server-derived from `endAt`; clients cannot submit a separate value.
- Update and delete require `expectedVersion`; stale mutations return `409 VERSION_CONFLICT` without silent overwrite or automatic replay.
- Every correction appends a row to `tracking_record_revisions`; DELETE is a soft-delete tombstone, and rejected mutations leave both the live record and revision history unchanged.
- `tracking_record_revisions` uses a restrictive foreign key to the tombstoned record; physical DELETE is not used.
- Cloudflare D1 `batch()` is the transaction boundary. Sleep overlap must use a per-owner lock row plus guarded SQL mutation inside one batch; never rely on standalone SELECT followed by INSERT. Do not issue `BEGIN`/`COMMIT` through D1.
- Store UTC instants. The server reads the authoritative reporting timezone from the authenticated user’s persisted Preferences snapshot; client query parameters cannot override it, and missing/invalid server state is unavailable rather than silently falling back to UTC.
- Do not add medical thresholds, target achievement, Planner reconciliation, percentage/score metrics, AI/provider integrations or persistent client health cache.
- Preserve all existing uncommitted planning changes; do not commit, push, deploy or create a PR.

## Review Focus

- Cross-user access by ID or list query must return no data/authorization-safe response and never mutate another owner.
- A stale update/delete must leave both the current record and revision history unchanged.
- Sleep intervals that only touch at a boundary must persist; true overlaps must be rejected atomically.
- A failed overlap or validation must not create a partial record or revision.
- Historical `occurredAt` and reporting-date grouping must preserve UTC facts and deterministic ordering.

---

### Task 1: Shared Tracking Contracts

**Files:**
- Create: `packages/contracts/src/tracking.ts`
- Modify: `packages/contracts/src/index.ts`
- Create: `packages/contracts/test/tracking.test.ts`
- Modify: `packages/contracts/test/compatibility.ts`

**Interfaces:**
- Produces `trackingRecordKindSchema`, `trackingSourceSchema`, `trackingCorrectionSchema`, `waterActualSchema`, `sleepActualSchema`, `checkInActualSchema`, `trackingRecordSchema`, `trackingListQuerySchema`, `createTrackingRecordSchema`, `updateTrackingRecordSchema`, `trackingRecordResponseSchema` and inferred TypeScript types.
- `createTrackingRecordSchema` is a discriminated union on `kind` with `water`, `sleep`, `check_in` branches.
- `updateTrackingRecordSchema` requires `id`, `expectedVersion` and a discriminated record update payload without server-owned fields.
- Server response schemas require `id`, `kind`, `occurredAt`, `recordedAt`, `createdAt`, `updatedAt`, `source`, `version`, `correction` and kind-specific data.

- [ ] **Step 1: Write failing contract tests.**
  - Assert valid water create accepts zero `amountMl`, nullable note and rejects `userId`, target and unknown fields.
  - Assert valid sleep create requires `startAt`/`endAt`, rejects client `occurredAt`, and accepts only UTC date-time strings.
  - Assert valid check-in create requires opaque non-empty `checkInKey`, accepts nullable note, and rejects schedule/target fields.
  - Assert update requires nonnegative integer `expectedVersion` and rejects server-owned fields.
  - Assert response parsing preserves `null`, zero, version and latest correction metadata.

- [ ] **Step 2: Run the focused test to verify RED.**
  - Run: `pnpm --filter @aivo/contracts test -- test/tracking.test.ts`
  - Expected: FAIL because tracking schemas/exports do not exist.

- [ ] **Step 3: Implement the minimal schemas and exports.**
  - Use strict objects and the existing `utcInstantSchema`/`expectedVersionSchema` conventions.
  - Keep `checkInKey` opaque; do not add habit or schedule validation.
  - Keep update payloads explicit per kind and exclude `userId`, timestamps, version, source and correction input.

- [ ] **Step 4: Run contract and compatibility verification.**
  - Run: `pnpm --filter @aivo/contracts test -- test/tracking.test.ts && pnpm --filter @aivo/contracts check-types && pnpm --filter @aivo/contracts check-compat`
  - Expected: all focused tests pass and three-target compatibility passes.

- [ ] **Step 5: Refactor only for shared schema duplication.**
  - Keep public names stable and rerun the focused contract command.

### Task 2: D1 Schema and Owner Repository Primitives

**Files:**
- Create: `apps/api/migrations/0005_tracking.sql`
- Create: `apps/api/src/domains/tracking-repository.ts`
- Create: `apps/api/test/tracking-repository.test.ts`

**Interfaces:**
- `TrackingRepository` consumes `D1Database` and verified `userId`.
- Produces `create`, `list`, `update`, and `delete` operations returning the approved shared response types or typed conflict results.
- Revision rows store the previous serialized record snapshot, operation, owner, source version, resulting version, correction time and optional reason. The record is soft-deleted, never physically deleted.

- [ ] **Step 1: Write failing repository tests against isolated D1.**
  - Apply auth, Preferences and tracking migrations.
  - Assert create stores owner-scoped water, sleep and check-in records at version 1.
  - Assert zero water amount persists as numeric zero.
  - Assert each update writes a new record version and one append-only revision containing the previous snapshot.
  - Assert delete writes a revision, sets a tombstone, preserves record identity and keeps all revisions queryable; normal list/get excludes the tombstone.
  - Assert a second update/delete cannot target a tombstoned record and creates no revision.
  - Assert a two-step correction chain preserves both historical snapshots in order, including the pre-delete snapshot.
  - Assert stale update/delete, failed validation and failed overlap create no revision and leave the live row/tombstone unchanged.
  - Assert deterministic ordering by server-authoritative reporting date, `occurredAt`, then `id`.
  - Assert cross-user reads, updates, deletes and revision queries cannot access another owner’s live or tombstoned records.

- [ ] **Step 2: Run repository tests to verify RED.**
  - Run: `pnpm --filter api test -- test/tracking-repository.test.ts`
  - Expected: FAIL because migration and repository do not exist.

- [ ] **Step 3: Add the additive migration.**
  - Define `tracking_records` with owner foreign key, kind discriminator, UTC timestamp columns, serialized kind-specific values, version, correction metadata and nullable `deleted_at` tombstone.
  - Define `tracking_record_revisions` with owner/record foreign keys using `ON DELETE RESTRICT`, operation, previous version/snapshot, correction timestamp and reason. Physical DELETE is not used.
  - Define a non-public per-owner `tracking_mutation_locks` row/table for serializing sleep overlap mutations.
  - Add indexes for owner/kind/occurred time, live-record filtering and sleep overlap lookup.
  - Enforce technical constraints only: supported kind, positive version, non-empty IDs, valid timestamp storage shape; do not add medical or duration bounds.

- [ ] **Step 4: Implement repository operations with owner/version predicates and D1 atomicity.**
  - Use guarded live-row predicates (`user_id`, `id`, `version`, `deleted_at IS NULL`) for update and soft-delete.
  - For successful update/delete, append the previous snapshot revision and mutate `version`/`deleted_at` in one `env.DB.batch([...])` transaction; a failed statement or commit must roll back both changes.
  - Never issue `BEGIN`, `COMMIT` or `ROLLBACK` through the D1 binding.
  - For sleep create/update, acquire the owner lock row with a guarded write, then use a guarded `INSERT ... SELECT ... WHERE NOT EXISTS` or guarded `UPDATE` overlap predicate inside the same D1 batch; inspect batch statement results and map zero affected rows to `TRACKING_INTERVAL_CONFLICT`. Do not rely on a standalone SELECT followed by INSERT or on an application decision between separate statements.
  - Return a typed conflict when owner/id/version/live-row predicates or lock acquisition do not match.
  - Serialize only approved record fields; never trust client user IDs or server-owned timestamps.

- [ ] **Step 5: Run repository tests to verify GREEN.**
  - Run: `pnpm --filter api test -- test/tracking-repository.test.ts`
  - Expected: all ownership/version/tombstone/revision/order/isolation/atomicity assertions pass.

### Task 3: Tracking API Routes and Sleep Overlap

**Files:**
- Create: `apps/api/src/domains/tracking.ts`
- Create: `apps/api/test/tracking.test.ts`
- Modify: `apps/api/src/app.ts`
- Modify: `apps/api/src/http/errors.ts` only if a dedicated safe conflict code is required by existing error conventions

**Interfaces:**
- `GET /api/tracking?kind=&from=&to=` returns deterministic owner-scoped records and derived `reportingDate` using the server-authoritative reporting timezone from the authenticated user’s persisted Preferences snapshot.
- The request must not expose a `timezone` override parameter. A client-supplied `timezone` query value is rejected as invalid input; missing/invalid server-managed timezone returns an unavailable/safe response rather than silently falling back to UTC.
- `POST /api/tracking/water`, `POST /api/tracking/sleep`, `POST /api/tracking/check-ins` create records.
- `PATCH /api/tracking/:id` updates the kind-specific mutable fields with `expectedVersion`.
- `DELETE /api/tracking/:id` deletes with `expectedVersion`.

- [ ] **Step 1: Write failing API tests.**
  - Assert unauthenticated requests return 401.
  - Assert authenticated create/list/update/delete are owner-scoped across two sessions.
  - Assert water zero persists and historical `occurredAt` is retained.
  - Assert sleep derives `occurredAt` from `endAt` and rejects a client-supplied `occurredAt`.
  - Assert touching sleep intervals succeed and true overlap returns 409 with `TRACKING_INTERVAL_CONFLICT` while the database remains unchanged.
  - Assert concurrent same-owner sleep creates cannot both pass a check-then-insert race: owner-lock/guarded-write serialization allows at most one overlapping record, with no partial record or revision from the rejected request.
  - Assert stale update/delete return 409 `VERSION_CONFLICT` and preserve the record/draft state.
  - Assert a two-update correction chain returns/querys both historical snapshots in order, and DELETE appends the final pre-delete snapshot while retaining the tombstoned record identity.
  - Assert rejected validation, overlap, stale, unauthorized and cross-user mutations create no revision; cross-user revision queries expose no rows.
  - Assert invalid payloads return safe validation errors without raw exception details.
  - Assert list ordering and reporting-date grouping use the server’s persisted reporting timezone, reject a client `timezone` override, and do not fall back to UTC when server timezone state is missing/invalid.

- [ ] **Step 2: Run API tests to verify RED.**
  - Run: `pnpm --filter api test -- test/tracking.test.ts`
  - Expected: FAIL because routes are not registered.

- [ ] **Step 3: Implement verified-session route protection and parsing.**
  - Follow the existing `health-profile` verified session pattern, requiring `session.user.emailVerified` and using only `session.user.id`.
  - Parse request bodies with shared schemas and map invalid input to the existing safe validation error contract.

- [ ] **Step 4: Implement sleep overlap, timestamp and authoritative-timezone semantics.**
  - Acquire the owner lock row, then use a guarded `INSERT ... SELECT ... WHERE NOT EXISTS` or guarded `UPDATE` overlap predicate plus the create/update/revision mutation in one `env.DB.batch([...])` transaction; inspect affected-row results and map zero affected rows to `TRACKING_INTERVAL_CONFLICT`. A standalone SELECT followed by INSERT is not an accepted implementation.
  - Query only the same owner’s live sleep records, excluding the record ID on edit.
  - Apply `startA < endB && startB < endA`; reject before any mutation and verify rollback/no revision.
  - Derive sleep `occurredAt` from `endAt`; do not accept a separate client value.
  - Read reporting timezone from the authenticated user’s persisted Preferences snapshot. Remove `timezone` from the public list query contract and reject any supplied override; missing/invalid server state is unavailable, not UTC fallback.
  - Return deterministic ordering by server-derived reporting date, `occurredAt`, then `id`.

- [ ] **Step 5: Register routes and return safe responses.**
  - Mount `createTrackingRoutes()` in `apps/api/src/app.ts`.
  - Return approved record DTOs, 401/409/422 statuses and generic safe error messages consistent with `ApplicationHttpError`.
  - Do not add Planner links, target evaluation, metrics, replay or client persistence.

- [ ] **Step 6: Run API tests to verify GREEN.**
  - Run: `pnpm --filter api test -- test/tracking.test.ts`
  - Expected: all focused API/D1/ownership/conflict assertions pass.

### Task 4: OpenAPI Contract

**Files:**
- Modify: `apps/api/src/docs/openapi.ts`
- Modify: `apps/api/test/docs.test.ts`

**Interfaces:**
- Add `Tracking` tag and all five tracking paths.
- Add schemas matching the shared contract exactly: create branches, update branches, response branches, correction and list response.

- [ ] **Step 1: Write failing OpenAPI assertions.**
  - Assert all tracking paths exist and protected operations require `cookieAuth`.
  - Assert the list operation exposes only `kind`, `from` and `to` filters; it does not expose a client `timezone` override.
  - Assert request schemas reject/omit `userId`, sleep create does not expose `occurredAt`, and update requires `expectedVersion`.
  - Assert documented responses include 401, 409 version conflict, 409 sleep overlap conflict and 422 validation failure.
  - Assert schemas expose zero-compatible `amountMl`, nullable notes, correction revisions, tombstone-excluded normal reads and no target/metric/Planner fields.

- [ ] **Step 2: Run docs tests to verify RED.**
  - Run: `pnpm --filter api test -- test/docs.test.ts`
  - Expected: FAIL because tracking paths/schemas are absent.

- [ ] **Step 3: Add exact OpenAPI paths and component schemas.**
  - Keep OpenAPI manual style consistent with existing Preferences and Health Profile definitions.
  - Document server-owned fields as response-only and describe ownership/version/error semantics without adding unsupported product claims.

- [ ] **Step 4: Run docs tests to verify GREEN.**
  - Run: `pnpm --filter api test -- test/docs.test.ts`
  - Expected: all OpenAPI reference assertions pass.

### Task 5: Refactor and Full Verification

**Files:**
- Modify only files created/changed by Tasks 1–4 if refactoring is required.
- Do not modify existing planning documents except the already-uncommitted files preserved from the user.

- [ ] **Step 1: Run focused contract/API/docs tests.**
  - Run: `pnpm --filter @aivo/contracts test -- test/tracking.test.ts && pnpm --filter api test -- test/tracking-repository.test.ts test/tracking.test.ts test/docs.test.ts`
  - Expected: all focused tests pass, including revision-chain/delete-integrity/cross-user assertions, failed-overlap rollback, serialized same-owner sleep mutation behavior and server-authoritative timezone/no-override assertions.

- [ ] **Step 2: Run relevant typechecks and compatibility.**
  - Run: `pnpm --filter @aivo/contracts check-types && pnpm --filter @aivo/contracts check-compat && pnpm --filter api typecheck`
  - Expected: all commands exit 0.

- [ ] **Step 3: Run lint, builds and T33 local verification.**
  - Run the existing API format/lint/build and local T33 verification commands identified from repository scripts, without remote deployment or production mutation.
  - Expected: relevant lint/build/T33 local checks pass; report any pre-existing warning separately.

- [ ] **Step 4: Run `git diff --check` and inspect the final diff.**
  - Verify only T07 source/tests/migration/OpenAPI/contracts plus the pre-existing planning files are changed.
  - Verify no secrets, client health cache, Planner code, AI/provider code or unapproved threshold was added.
  - Verify no physical DELETE path exists for tracking records, revision FK is restrictive, tombstones are omitted from normal reads, and no client timezone override is documented or accepted.

- [ ] **Step 5: Record the implementation checkpoint.**
  - Update the existing master implementation checkpoint with task status, files, commands/results, D1 atomicity evidence, unverified device/production areas and remaining blockers.
  - Do not commit, push, deploy or create a PR.

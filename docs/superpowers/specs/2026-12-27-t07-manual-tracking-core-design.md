# T07 Manual Tracking Core Design

**Date:** 2026-12-27
**Status:** Contract approved; implementation plan pending

## Intent

Implement the smallest server-owned Manual Tracking Core for AIVO: water actuals, sleep actuals and explicit check-in records. The slice provides truthful persisted owner facts for later read models without enabling target achievement, Planner reconciliation, health recommendations or metrics.

## Goals

- Shared strict TypeScript/Zod DTOs for three record kinds.
- Authenticated API with ownership derived only from the verified session.
- D1 persistence in one polymorphic `tracking_records` table with soft-delete tombstones.
- Append-only `tracking_record_revisions` for correction history, preserved after record DELETE.
- UTC event and server-recording timestamps.
- Sleep wake-date grouping through server-derived `occurredAt = endAt`.
- Half-open sleep overlap rejection with `409 TRACKING_INTERVAL_CONFLICT`.
- Optimistic concurrency on update/delete with `expectedVersion` and `409 VERSION_CONFLICT`.
- Deterministic list ordering and safe error envelopes.
- Serialized owner mutations for sleep overlap using a per-owner lock row and guarded writes in one D1 batch transaction; never rely on a standalone SELECT followed by INSERT.
- OpenAPI documentation and automated contract/API/DB tests.

## Non-goals

- No medical or business thresholds beyond intrinsic technical validation.
- No target achievement, Planner links or reconciliation.
- No percentage, score, habit schedule or metric calculation.
- No AI, provider import or deduplication.
- No persistent client health cache or automatic mutation replay.
- No production activation or remote migration.

## Approved contract

Record kinds are `water`, `sleep` and `check_in`. Requests never accept `userId`; ownership comes from the verified session. All records expose server-owned `id`, `kind`, `occurredAt`, `recordedAt`, `createdAt`, `updatedAt`, `source`, `version` and latest correction provenance.

Water requires `occurredAt` and finite canonical `amountMl`; zero is valid. Sleep requires `startAt < endAt`; the server derives `occurredAt` from `endAt`, and clients cannot submit it separately. Sleep intervals use `[startAt, endAt)` and reject only real overlaps for the same owner, excluding the record being edited. Check-ins require an opaque owner-provided `checkInKey`; no habit catalog or schedule is implied.

Create returns version 1. Update and delete require `expectedVersion`; stale mutations return 409 and never silently overwrite. Corrections append a revision containing the previous record snapshot and correction metadata. Rejected mutations leave persisted data unchanged. DELETE is a soft delete: the current record retains its ID, owner, versions and `deletedAt` tombstone, is excluded from normal reads and cannot be reused. The revision foreign key uses `ON DELETE RESTRICT` so revision history cannot disappear with the record. Delete does not cascade to Planner because T07 creates no Planner links.

### D1 atomicity and overlap serialization

Cloudflare D1 `batch()` runs ordered statements in one SQLite transaction and rolls back the whole batch if a statement or commit fails. A standalone `SELECT` followed by a later `INSERT` is not sufficient to prevent concurrent sleep-overlap races. Every sleep create/update must therefore acquire the owner’s lock row through a guarded write, then use a single guarded `INSERT ... SELECT ... WHERE NOT EXISTS` or guarded `UPDATE` for the overlap predicate in the same `DB.batch()` transaction. The implementation must inspect statement results after the batch and map zero affected rows to `TRACKING_INTERVAL_CONFLICT`; it must not perform a separate SELECT→INSERT decision. A lock conflict is a safe conflict without automatic replay. The implementation must not use `BEGIN`/`COMMIT` SQL through the D1 binding because D1 manages transaction control.

## Approaches

1. **Approved: one polymorphic table and `/api/tracking` routes.** Shared ownership/version/audit behavior is centralized while discriminated DTOs retain strict field validation.
2. Three tables/routes would make record shapes explicit but duplicate ownership, version and audit logic.
3. A generic JSON payload would minimize schema setup but weaken strict contracts, OpenAPI clarity and field-level validation.

The approved polymorphic approach best preserves the existing single Worker/D1 architecture and the shared contract boundary.

## Constraints

- Preserve all existing uncommitted planning changes.
- Follow RED → GREEN → REFACTOR.
- Use existing auth, error, migration, OpenAPI and test-harness patterns.
- Do not commit, push, deploy or create a PR.
- Production health-data activation remains outside this slice.

## Builder decisions remaining

Implementation may choose table column names, internal repository helpers and revision serialization format as long as the approved external contract and append-only audit semantics remain unchanged. The implementation must use a tombstone column (for example `deletedAt`) rather than physical DELETE, keep revision foreign keys restrictive, and exclude tombstoned rows from normal reads. The implementation must use the server-managed authoritative reporting timezone from the authenticated user’s persisted Preferences snapshot; client query parameters cannot override it. No unresolved product decision blocks this design.

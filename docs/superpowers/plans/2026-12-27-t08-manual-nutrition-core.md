# T08 Manual Nutrition Core Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Persist owner-entered confirmed meal logs with food items, UTC consumed time, nullable nutrients, optimistic concurrency, append-only revisions, soft-delete tombstones, and documented API contracts.

**Architecture:** Add a Nutrition Core contract module and D1 repository/route pair following the existing Hono, Cloudflare D1, shared Zod, and safe-error patterns. Meal mutations are owner-scoped verified-session operations; create/update/delete use one D1 batch boundary, with update replacing the meal and ordered item collection atomically and revisions storing complete prior snapshots.

**Tech Stack:** TypeScript, Zod, Hono, Cloudflare Workers/D1, Vite Plus/Vitest, OpenAPI 3.1, pnpm/Turborepo.

**Spec:** `docs/superpowers/specs/2026-12-27-t08-manual-nutrition-core-design.md`

## Global Constraints

- `source` is fixed to `manual`; item `provenance` is fixed to `user_entered`.
- `consumedAt`, `recordedAt`, `createdAt`, and `updatedAt` are UTC ISO instants ending in `Z`.
- Nutrients are independently nullable; `null` means unknown and known `0` remains `0`.
- `portionGrams` is required per item and nullable; non-null values must be finite canonical grams.
- `items` is required and non-empty on create/update; update replaces the complete collection.
- Strict schemas reject server-owned, Planner-owned, catalog-owned, AI-owned, identity, and client-timestamp fields.
- `userId` comes only from a verified, email-verified session; all reads and writes are owner-scoped.
- No Planner reconciliation, catalog lookup, AI/recognition, nutrient derivation, summary, targets, percentages, recommendations, medical thresholds, or persistent client cache.
- Do not commit or push T08; do not deploy or mutate production D1.

## Review Focus

- `null` and `0` nutrients remain distinct through create, update, persistence, and response: contract and API round-trip tests.
- Empty items, duplicate client item IDs, unknown keys, client timestamps, and owner/Planner/catalog/AI fields are rejected: contract tests.
- A stale or cross-owner update/delete changes neither meal/items nor revisions: repository/API concurrency tests.
- Updating item order/content is one atomic replacement and leaves a complete prior snapshot: repository revision test.
- Fractional UTC timestamps are filtered chronologically and ordered by `(consumedAt, id)`: API list test.

---

### Task 1: Shared Nutrition Contracts

**Files:**
- Create: `packages/contracts/src/nutrition.ts`
- Modify: `packages/contracts/src/index.ts`
- Test: `packages/contracts/test/nutrition.test.ts`
- Modify: `packages/contracts/test/compatibility.ts`

**Interfaces:**
- Produces strict schemas/types: `mealTypeSchema`, `mealSourceSchema`, `mealItemProvenanceSchema`, `nutrientsSchema`, `mealFoodItemCreateSchema`, `mealLogCreateSchema`, `mealLogUpdateSchema`, `mealFoodItemResponseSchema`, `mealLogResponseSchema`, `mealListQuerySchema`, and `deleteMealLogSchema`.
- `MealLogCreate` contains `consumedAt`, `mealType`, non-empty `items`, and fixed `source: "manual"`.
- `MealFoodItemCreate` requires opaque non-empty `name`, nullable `portionGrams`, optional nullable `servingDescription`, all four nutrient keys, and fixed `provenance: "user_entered"`.

- [ ] **Step 1: Write failing contract tests** for exact enums, UTC-only instants, nullable nutrients preserving zero, nullable portion, strict unknown-field rejection, non-empty items, duplicate item-ID rejection, and rejection of client/server/Planner/catalog/AI fields.
- [ ] **Step 2: Run `pnpm --filter @aivo/contracts test -- test/nutrition.test.ts` and verify expected failures.**
- [ ] **Step 3: Implement the strict Zod schemas and exported inferred types in `nutrition.ts`; re-export them from `index.ts`.** Use existing `z.iso.datetime()` plus an explicit `Z` check and safe-integer `expectedVersion` validation; do not add product or medical ranges.
- [ ] **Step 4: Run the focused contract tests and `pnpm --filter @aivo/contracts check-types`; verify all pass.**
- [ ] **Step 5: Add nutrition types to compatibility checks and run `pnpm --filter @aivo/contracts test && pnpm --filter @aivo/contracts check-compat`.**

### Task 2: D1 Schema and Nutrition Repository

**Files:**
- Create: `apps/api/migrations/0006_nutrition.sql`
- Create: `apps/api/src/domains/nutrition-repository.ts`
- Test: `apps/api/test/nutrition-repository.test.ts`

**Interfaces:**
- Produces `createNutritionRepository(db: D1Database, userId: string)` with `create(input)`, `get(id)`, `list()`, `update(input)`, `delete(id, expectedVersion)`, and `listRevisions(id)`.
- Repository responses use `MealLogResponse`; revision snapshots contain the complete meal and ordered item collection.

- [ ] **Step 1: Write failing repository tests** for schema creation, version-one create, item order, null/zero persistence, owner isolation, stale mutation no-op, atomic full replacement, append-only update/delete revisions, soft-delete exclusion, history retention, and tombstoned mutation rejection.
- [ ] **Step 2: Run `pnpm --filter api test -- test/nutrition-repository.test.ts` and verify failures identify missing migration/repository behavior.**
- [ ] **Step 3: Implement `0006_nutrition.sql`** with `meal_logs`, `meal_food_items`, and `meal_log_revisions`; use owner FKs, `ON DELETE RESTRICT` for revisions, fixed source/provenance checks, nullable nutrient/portion columns, item ordering, tombstones, version constraints, and owner/meal indexes.
- [ ] **Step 4: Implement repository create/get/list** with server timestamps, generated IDs, source/provenance fixed values, owner predicates, live-list filtering, and deterministic `(consumedAt, id)` ordering.
- [ ] **Step 5: Implement repository update/delete** using one `DB.batch()` boundary: append the complete prior snapshot, replace all items for update, increment version once, and set tombstone/correction metadata for delete. Map stale or tombstoned mutations to `VERSION_CONFLICT` and cross-owner/missing records to non-disclosing `NOT_FOUND`.
- [ ] **Step 6: Run repository tests and verify all pass with no extra revisions on rejected mutations.**

### Task 3: Nutrition HTTP Routes

**Files:**
- Create: `apps/api/src/domains/nutrition.ts`
- Modify: `apps/api/src/app.ts`
- Test: `apps/api/test/nutrition.test.ts`

**Interfaces:**
- Adds `GET /api/meals/logs`, `POST /api/meals/logs`, `PATCH /api/meals/logs/:id`, and `DELETE /api/meals/logs/:id`.
- All routes use the verified email session and `createNutritionRepository`; GET accepts only `mealType`, `from`, and `to` and derives `reportingDate` from persisted Preferences timezone.

- [ ] **Step 1: Write failing API tests** for unauthenticated/unverified access, create round-trip, owner isolation, server timestamps, fixed source/provenance, nullable nutrient/portion semantics, strict payload validation, UTC fractional filtering, deterministic ordering, and timezone-query rejection.
- [ ] **Step 2: Run `pnpm --filter api test -- test/nutrition.test.ts` and verify expected route failures.**
- [ ] **Step 3: Implement route registration and handlers** with safe JSON parsing, shared schemas, session-derived owner identity, persisted timezone lookup, numeric instant filtering, and `reportingDate` only on list responses.
- [ ] **Step 4: Run API nutrition tests and the complete API suite `pnpm --filter api test`; verify all pass.**

### Task 4: OpenAPI Publication

**Files:**
- Modify: `apps/api/src/docs/openapi.ts`
- Modify: `apps/api/test/docs.test.ts`

**Interfaces:**
- Publishes the four meal-log paths, request/response schemas, cookie security, 401/404/409/422 responses, strict discriminators/enums, nullable nutrient and portion fields, and no forbidden ownership/Planner/catalog/AI fields.

- [ ] **Step 1: Write failing documentation tests** for exact paths, security, required fields, fixed values, nullable fields, schema strictness, no timezone override, and no unapproved summary/target fields.
- [ ] **Step 2: Run `pnpm --filter api test -- test/docs.test.ts` and verify failures.**
- [ ] **Step 3: Add the OpenAPI paths/schemas using `oneOf`/discriminated request shapes where needed; keep response fields aligned with runtime DTOs.**
- [ ] **Step 4: Run docs tests and the API test suite; verify all pass.**

### Task 5: Contract Compatibility and Verification

**Files:**
- Modify: `docs/plans/AIVO-MASTER-IMPLEMENTATION-PLAN.md`
- Modify: `docs/shared/09-validation-matrix.md`
- Modify: `docs/shared/10-review-parameters.md`
- Modify: `docs/plans/AIVO-DECISION-REVIEW-MATRIX.md`

- [ ] **Step 1: Update the master checkpoint** with T08 status, approved MVP decisions, changed files, tests, verification evidence, blockers, and the next exact action; do not mark unapproved production/device behavior as verified.
- [ ] **Step 2: Run `pnpm --filter @aivo/contracts test`, `pnpm --filter @aivo/contracts check-compat`, `pnpm --filter api test`, `pnpm check-types`, `pnpm lint`, `pnpm build`, and `git diff --check`.**
- [ ] **Step 3: Review `git diff` and `git status` to confirm only T08 files and the preserved untracked spec are present; do not commit or push.**

# T08 Manual Nutrition Core — MVP Contract Design

**Date:** 2026-12-27
**Status:** Contract proposal / readiness only. No application code, migration or route is implemented by this document.

## Intent

Define the smallest manual Nutrition Core contract that can persist confirmed meal actuals without depending on Planner, food catalog, AI providers or target evaluation. A saved meal is an owner-entered actual fact; it is not evidence that a planned meal was completed and does not produce a nutrition percentage or health recommendation.

## Goals

- Persist a confirmed manual meal with one or more food items.
- Preserve UTC event time separately from server recording timestamps.
- Preserve unknown nutrient values as `null` and known zero as `0`.
- Keep ownership, optimistic concurrency and append-only correction history explicit.
- Keep per-item manual provenance visible.
- Define a D1 boundary that can atomically mutate a meal and its items.

## Non-goals

- No Planner reconciliation or `plannedMealId` / `planActionId` in this MVP contract.
- No target, remaining, adherence, percentage, score or recommendation fields.
- No catalog lookup, catalog identity, photo/voice analysis or AI-estimated values.
- No nutrient derivation from protein/carbohydrate/fat (including 4/4/9 calorie calculation).
- No medical/business min/max, meal schedule, dietary safety or allergen policy.
- No persistent client health cache or automatic mutation replay.

## Contract decisions

### Provenance

The MVP source is the fixed value `manual`. Every meal and item is user-entered in this slice; no AI or catalog provenance is accepted. A later source expansion must add a reviewed discriminated contract rather than silently reclassify a manual record.

### Time

`consumedAt` is a required UTC instant supplied by the owner. `recordedAt`, `createdAt` and `updatedAt` are server-owned UTC instants. Reporting local dates are derived at read time from the server-managed Preferences timezone; clients cannot override the timezone in the request.

### Unknown and zero

Each nutrient is independently nullable. `null` means unknown/not supplied and must not be converted to zero. `0` remains a known value. A meal with some known and some unknown nutrients is returned as partial at a future summary boundary; this MVP does not expose a summary or claim complete intake.

### Portion

`portionGrams` is nullable per item. `null` means the portion is unknown; a supplied value is canonical grams and must be finite. The contract does not choose a medical or product range. `servingDescription` is optional owner-entered context and is not parsed into grams.

### Corrections and deletion

Updates require `expectedVersion` and replace the submitted meal payload and item collection as one owner mutation. Before the mutation, the server appends a revision containing the complete previous meal and item snapshot. Delete is a soft-delete tombstone with a delete revision; normal list reads exclude tombstones, while owner-scoped history can retrieve them. No physical delete is used for tracked meal records or revisions.

## Shared DTOs

The following TypeScript shapes are normative for this MVP contract. Runtime schemas should be strict and reject server-owned, Planner-owned, catalog-owned and AI-owned fields.

```ts
type MealType = "breakfast" | "lunch" | "dinner" | "snack" | "other";
type MealSource = "manual";
type MealItemProvenance = "user_entered";

type Nutrients = {
  caloriesKcal: number | null;
  proteinG: number | null;
  carbsG: number | null;
  fatG: number | null;
};

type MealFoodItemCreate = {
  name: string;                    // required, non-empty opaque owner text
  portionGrams: number | null;     // required key; null means unknown
  servingDescription?: string | null;
  nutrients: Nutrients;            // every nutrient key required; values may be null
  provenance: MealItemProvenance;  // required and fixed to user_entered
};

type MealLogCreate = {
  consumedAt: string;              // required UTC instant
  mealType: MealType;              // required
  items: MealFoodItemCreate[];     // required, at least one item
  source: MealSource;              // required and fixed to manual
};

type MealLogUpdate = MealLogCreate & {
  id: string;                      // path identity is canonical; body id is not accepted
  expectedVersion: number;         // required nonnegative safe integer
};

type MealFoodItemResponse = MealFoodItemCreate & {
  id: string;                      // server-owned
};

type MealLogResponse = {
  id: string;
  consumedAt: string;
  recordedAt: string;
  createdAt: string;
  updatedAt: string;
  mealType: MealType;
  source: MealSource;
  items: MealFoodItemResponse[];
  version: number;
  correction: { correctedAt: string; reason: string | null } | null;
};
```

### Required, optional and nullable semantics

| Field | Create | Update | Response | Semantics |
|---|---|---|---|---|
| `consumedAt` | required | required | required | UTC actual event time; historical values allowed; no cutoff selected |
| `mealType` | required | required | required | Fixed enum above; no Planner schedule meaning |
| `items` | required, non-empty | required, non-empty | required | Full replacement collection on update |
| `name` | required, non-empty | required, non-empty | required | Owner text; no catalog identity |
| `portionGrams` | required, nullable | required, nullable | required, nullable | Canonical grams when known; null remains unknown |
| `servingDescription` | optional, nullable | optional, nullable | optional, nullable | Display context only; never parsed as a quantity |
| nutrient fields | required, nullable individually | required, nullable individually | required, nullable individually | Known zero preserved; null is not zero |
| `provenance` / `source` | required fixed values | required fixed values | required fixed values | Manual/user-entered only |
| server metadata | forbidden | forbidden | server-owned | IDs, timestamps, version and correction metadata |

## Validation

- Strict object schemas reject unknown keys, `userId`, target fields, Planner IDs, catalog IDs, AI fields and client timestamps.
- Timestamps are canonical UTC ISO instants ending in `Z`.
- `name` is a non-empty string after the contract's existing string validation; the contract does not invent a maximum or clinical rule.
- Nutrient and portion values, when non-null, must be finite numbers in canonical kcal/gram units. No additional medical or product range is selected here.
- `items` must contain at least one item. Duplicate item IDs are not accepted in create/update payloads; response IDs are server-owned.
- `expectedVersion` is required for update/delete and stale mutations return `409 VERSION_CONFLICT` without changing the meal or its items.

## Ownership and audit

- `userId` is always derived from a verified, email-verified session.
- Every meal and item read/write is owner-scoped. Cross-owner access is non-disclosing `404 NOT_FOUND`.
- Create starts at version `1`.
- Update and delete increment the meal version exactly once.
- A revision stores the previous complete meal and item snapshot, operation (`update` or `delete`), source/resulting version, correction timestamp and optional reason.
- Rejected stale, invalid and cross-owner mutations append no revision.
- Soft-deleted meals remain available to owner-scoped history and cannot be updated or deleted again.

## API boundary

The future manual-only route boundary is:

```text
GET    /api/meals/logs
POST   /api/meals/logs
PATCH  /api/meals/logs/:id
DELETE /api/meals/logs/:id   body: { expectedVersion }
```

`GET /api/meals/logs` accepts owner-scoped filters for `mealType`, `from` and `to` UTC instants. Reporting timezone is server-managed from Preferences and is not a client query parameter. Responses use deterministic `(consumedAt, id)` ordering. A daily/trend summary route is not part of this readiness contract; it requires a separate completeness and target policy.

Create/update/delete use the existing safe error envelope: `401` for absent/unverified session, `404` for absent or cross-owner records, `409 VERSION_CONFLICT` for stale mutation, and `422 VALIDATION_FAILED` for malformed contract data. No automatic replay is promised; idempotency-key retention and uncertain-ACK reconciliation remain a separate approved decision.

## D1 boundary

Use relational tables owned by Nutrition Core:

- `meal_logs`: owner, meal metadata, UTC event/recording timestamps, source, version, correction metadata and nullable `deleted_at` tombstone.
- `meal_food_items`: meal FK, owner, item order, name, nullable portion, serving description, nutrient columns, fixed manual provenance.
- `meal_log_revisions`: owner, meal FK with `ON DELETE RESTRICT`, operation/version metadata and a complete JSON snapshot of the meal plus items.

Create, update and delete are guarded owner mutations in one `DB.batch()` transaction boundary. Update writes the revision, replaces item rows and updates the meal version atomically. Physical deletion is not used for live meals, tombstones or revisions. Planner tables, catalog tables, AI draft tables and client storage are outside this D1 boundary.

## Readiness status

T08 is **READY FOR CONTRACT REVIEW**, not implementation-ready by default. Implementation may begin only after the exact DTO choices above are approved and any changed product policy is explicitly recorded. This document does not authorize application code, migration, OpenAPI publication or UI work.

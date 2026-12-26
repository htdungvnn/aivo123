import assert from "node:assert/strict";
import { test } from "node:test";
import {
  deleteMealLogSchema,
  mealFoodItemCreateSchema,
  mealLogCreateSchema,
  mealLogUpdateSchema,
  nutrientsSchema,
} from "../src/index.ts";

const nutrients = {
  caloriesKcal: 0,
  proteinG: null,
  carbsG: 12.5,
  fatG: null,
};

const item = {
  name: "Rice",
  portionGrams: null,
  servingDescription: null,
  nutrients,
  provenance: "user_entered" as const,
};

const meal = {
  consumedAt: "2026-12-27T08:00:00.10Z",
  mealType: "breakfast" as const,
  items: [item],
  source: "manual" as const,
};

test("preserves independently nullable nutrients and known zero", () => {
  const result = nutrientsSchema.safeParse(nutrients);
  assert.equal(result.success, true);
  if (result.success) {
    assert.equal(result.data.caloriesKcal, 0);
    assert.equal(result.data.proteinG, null);
  }
});

test("accepts a manual meal with nullable portion and UTC consumedAt", () => {
  assert.equal(mealLogCreateSchema.safeParse(meal).success, true);
});

test("rejects non-UTC instants and empty items", () => {
  assert.equal(
    mealLogCreateSchema.safeParse({ ...meal, consumedAt: "2026-12-27T08:00:00+07:00" }).success,
    false,
  );
  assert.equal(mealLogCreateSchema.safeParse({ ...meal, items: [] }).success, false);
});

test("rejects unknown fields and fields owned by other domains", () => {
  assert.equal(mealLogCreateSchema.safeParse({ ...meal, userId: "owner" }).success, false);
  assert.equal(mealLogCreateSchema.safeParse({ ...meal, plannedMealId: "plan" }).success, false);
  assert.equal(
    mealLogCreateSchema.safeParse({ ...meal, items: [{ ...item, catalogId: "catalog" }] }).success,
    false,
  );
  assert.equal(mealLogCreateSchema.safeParse({ ...meal, aiEstimate: true }).success, false);
  assert.equal(mealFoodItemCreateSchema.safeParse({ ...item, id: "client-id" }).success, false);
});

test("requires fixed manual source and user-entered provenance", () => {
  assert.equal(mealLogCreateSchema.safeParse({ ...meal, source: "catalog" }).success, false);
  assert.equal(
    mealLogCreateSchema.safeParse({ ...meal, items: [{ ...item, provenance: "ai" }] }).success,
    false,
  );
});

test("requires safe nonnegative expectedVersion for update and delete", () => {
  assert.equal(mealLogUpdateSchema.safeParse({ ...meal, id: "meal-1", expectedVersion: 0 }).success, true);
  assert.equal(mealLogUpdateSchema.safeParse({ ...meal, id: "meal-1", expectedVersion: 1.5 }).success, false);
  assert.equal(deleteMealLogSchema.safeParse({ expectedVersion: -1 }).success, false);
});

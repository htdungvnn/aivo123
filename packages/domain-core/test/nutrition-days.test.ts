import assert from "node:assert/strict";
import { test } from "node:test";
import * as domain from "../src/index.ts";

const nutrients = (kcal: number | null) => ({
  kcal,
  proteinG: null,
  carbsG: null,
  fatG: null,
});
const records = [
  {
    id: "a",
    occurredAt: Date.parse("2026-12-25T16:59:00Z"),
    nutrients: nutrients(100),
  },
  {
    id: "b",
    occurredAt: Date.parse("2026-12-25T17:01:00Z"),
    nutrients: nutrients(0),
  },
  {
    id: "c",
    occurredAt: Date.parse("2026-12-25T18:00:00Z"),
    nutrients: nutrients(null),
  },
];

test("daily Nutrition uses immutable event instants and explicit reporting zone, not record arrival order", () => {
  assert.equal(typeof domain.summarizeNutritionDays, "function");
  const before = structuredClone(records);
  const result = domain.summarizeNutritionDays(records, "Asia/Ho_Chi_Minh");
  assert.deepEqual(
    result.map((day) => day.date),
    ["2026-12-25", "2026-12-26"],
  );
  assert.equal(result[0].summary.nutrients.kcal.total, 100);
  assert.equal(result[1].summary.nutrients.kcal.total, null);
  assert.equal(result[1].summary.nutrients.kcal.knownSubtotal, 0);
  assert.equal(result[1].summary.nutrients.kcal.missingCount, 1);
  assert.deepEqual(
    domain.summarizeNutritionDays([...records].reverse(), "Asia/Ho_Chi_Minh"),
    result,
  );
  assert.deepEqual(records, before);
  const utc = domain.summarizeNutritionDays(records, "UTC");
  assert.equal(utc.length, 1);
  assert.equal(utc[0].summary.nutrients.kcal.knownSubtotal, 100);
});

test("DST repeated wall times remain separate actual records in the same local day", () => {
  assert.equal(typeof domain.summarizeNutritionDays, "function");
  const result = domain.summarizeNutritionDays(
    [
      {
        id: "a",
        occurredAt: Date.parse("2026-11-01T05:30:00Z"),
        nutrients: nutrients(100),
      },
      {
        id: "b",
        occurredAt: Date.parse("2026-11-01T06:30:00Z"),
        nutrients: nutrients(200),
      },
    ],
    "America/New_York",
  );
  assert.equal(result[0].date, "2026-11-01");
  assert.equal(result[0].summary.nutrients.kcal.total, 300);
});

test("daily aggregation rejects duplicate owner IDs and invalid instants/zones instead of double counting or fallback", () => {
  assert.equal(typeof domain.summarizeNutritionDays, "function");
  assert.throws(
    () => domain.summarizeNutritionDays([records[0], records[0]], "UTC"),
    TypeError,
  );
  assert.throws(
    () =>
      domain.summarizeNutritionDays(
        [{ ...records[0], occurredAt: NaN }],
        "UTC",
      ),
    RangeError,
  );
  assert.throws(
    () => domain.summarizeNutritionDays([], "Not/AZone"),
    RangeError,
  );
  assert.deepEqual(
    domain.summarizeNutritionDays([], "UTC"),
    [],
    "no synthetic empty days or zero-intake records",
  );
});

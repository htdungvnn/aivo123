import assert from "node:assert/strict";
import { test } from "node:test";
import * as domain from "../src/index.ts";

const fields = { kcal: null, proteinG: null, carbsG: null, fatG: null };
function summarize(items) {
  assert.equal(typeof domain.summarizeNutrients, "function");
  return domain.summarizeNutrients(items);
}

test("Nutrition without confirmed items is no_data, never a known zero total", () => {
  const result = summarize([]);
  assert.equal(result.status, "no_data");
  assert.deepEqual(result.nutrients.kcal, {
    total: null,
    knownSubtotal: null,
    knownCount: 0,
    missingCount: 0,
    completeness: "unknown",
  });
});

test("Nutrition known zero stays complete while each missing nutrient stays unknown", () => {
  const result = summarize([{ ...fields, kcal: 0, proteinG: 0 }]);
  assert.equal(result.status, "available");
  assert.deepEqual(result.nutrients.kcal, {
    total: 0,
    knownSubtotal: 0,
    knownCount: 1,
    missingCount: 0,
    completeness: "complete",
  });
  assert.deepEqual(result.nutrients.fatG, {
    total: null,
    knownSubtotal: null,
    knownCount: 0,
    missingCount: 1,
    completeness: "unknown",
  });
});

test("partial nutrient sums expose subtotal and coverage, not fabricated full totals", () => {
  const input = [
    { ...fields, kcal: 100, proteinG: 10 },
    { ...fields, kcal: null, proteinG: 0, fatG: 2 },
  ];
  const snapshot = structuredClone(input);
  const result = summarize(input);
  assert.deepEqual(result.nutrients.kcal, {
    total: null,
    knownSubtotal: 100,
    knownCount: 1,
    missingCount: 1,
    completeness: "partial",
  });
  assert.deepEqual(result.nutrients.proteinG, {
    total: 10,
    knownSubtotal: 10,
    knownCount: 2,
    missingCount: 0,
    completeness: "complete",
  });
  assert.deepEqual(input, snapshot);
  assert.equal(
    result.nutrients.kcal.knownSubtotal,
    100,
    "do not derive calories from macro ratios",
  );
});

test("finite technical validation rejects malformed nutrients and overflow without medical bounds", () => {
  for (const kcal of [NaN, Infinity, -Infinity, undefined, "10"]) {
    assert.throws(() => summarize([{ ...fields, kcal }]), TypeError);
  }
  assert.throws(
    () =>
      summarize([
        { ...fields, kcal: Number.MAX_VALUE },
        { ...fields, kcal: Number.MAX_VALUE },
      ]),
    RangeError,
  );
});

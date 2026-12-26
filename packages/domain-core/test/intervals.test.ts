import assert from "node:assert/strict";
import { test } from "node:test";

import * as domain from "../src/index.ts";

test("half-open intervals touching at either endpoint do not overlap", () => {
  assert.equal(
    domain.intervalsOverlap({ start: 0, end: 10 }, { start: 10, end: 20 }),
    false,
  );
  assert.equal(
    domain.intervalsOverlap({ start: 10, end: 20 }, { start: 0, end: 10 }),
    false,
  );
});

test("partial, nested and identical intervals overlap symmetrically", () => {
  for (const [first, second] of [
    [
      { start: 0, end: 10 },
      { start: 5, end: 20 },
    ],
    [
      { start: 0, end: 20 },
      { start: 5, end: 10 },
    ],
    [
      { start: 0, end: 10 },
      { start: 0, end: 10 },
    ],
  ] as const) {
    assert.equal(domain.intervalsOverlap(first, second), true);
    assert.equal(domain.intervalsOverlap(second, first), true);
  }
});

test("separate intervals do not overlap and pre-epoch instants remain valid", () => {
  assert.equal(
    domain.intervalsOverlap({ start: -20, end: -10 }, { start: 0, end: 10 }),
    false,
  );
  assert.equal(
    domain.intervalsOverlap({ start: -10, end: 5 }, { start: 0, end: 10 }),
    true,
  );
});

test("cross-midnight overlap depends on instants, not reporting-day buckets", () => {
  assert.equal(
    domain.intervalsOverlap(
      {
        start: Date.parse("2026-12-25T23:00:00Z"),
        end: Date.parse("2026-12-26T07:00:00Z"),
      },
      {
        start: Date.parse("2026-12-26T06:30:00Z"),
        end: Date.parse("2026-12-26T08:00:00Z"),
      },
    ),
    true,
  );
});

test("invalid intervals are rejected instead of silently classified as non-overlapping", () => {
  const valid = { start: 0, end: 10 };
  for (const invalid of [
    { start: 10, end: 10 },
    { start: 20, end: 10 },
    { start: NaN, end: 10 },
    { start: 0, end: Infinity },
    { start: -Infinity, end: 10 },
  ]) {
    assert.throws(() => domain.intervalsOverlap(invalid, valid), RangeError);
    assert.throws(() => domain.intervalsOverlap(valid, invalid), RangeError);
  }
});

test("overlap classification leaves owner inputs unchanged", () => {
  const first = Object.freeze({ start: 0, end: 10 });
  const second = Object.freeze({ start: 5, end: 20 });
  assert.equal(domain.intervalsOverlap(first, second), true);
  assert.deepEqual(first, { start: 0, end: 10 });
  assert.deepEqual(second, { start: 5, end: 20 });
});

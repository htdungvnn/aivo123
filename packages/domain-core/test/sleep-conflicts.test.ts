import assert from "node:assert/strict";
import { test } from "node:test";
import * as domain from "../src/index.ts";

test("sleep conflicts allow touching records and reject actual half-open overlap", () => {
  assert.equal(typeof domain.findIntervalConflicts, "function");
  const records = [
    { id: "before", start: 0, end: 10 },
    { id: "after", start: 20, end: 30 },
  ];
  assert.deepEqual(
    domain.findIntervalConflicts({ start: 10, end: 20 }, records),
    [],
  );
  assert.deepEqual(
    domain.findIntervalConflicts({ start: 9, end: 21 }, records),
    ["before", "after"],
  );
});

test("editing a sleep interval excludes itself, never other records, and preserves inputs", () => {
  assert.equal(typeof domain.findIntervalConflicts, "function");
  const records = [
    { id: "self", start: 0, end: 10 },
    { id: "other", start: 20, end: 30 },
  ];
  const before = structuredClone(records);
  assert.deepEqual(
    domain.findIntervalConflicts({ start: 1, end: 9 }, records, "self"),
    [],
  );
  assert.deepEqual(
    domain.findIntervalConflicts({ start: 1, end: 21 }, records, "self"),
    ["other"],
  );
  assert.deepEqual(records, before);
});

test("invalid candidate or persisted interval cannot be reported conflict-free", () => {
  assert.equal(typeof domain.findIntervalConflicts, "function");
  for (const candidate of [
    { start: 1, end: 1 },
    { start: 2, end: 1 },
    { start: NaN, end: 3 },
  ]) {
    assert.throws(
      () => domain.findIntervalConflicts(candidate, []),
      RangeError,
    );
  }
  assert.throws(
    () =>
      domain.findIntervalConflicts({ start: 1, end: 2 }, [
        { id: "bad", start: 4, end: 3 },
      ]),
    RangeError,
  );
});

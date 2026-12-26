import assert from "node:assert/strict";
import { test } from "node:test";
import * as domain from "../src/index.ts";

function close(actual: number, expected: number) {
  assert.ok(
    Math.abs(actual - expected) < 1e-10,
    `${actual} differs from ${expected}`,
  );
}
test("mass conversion preserves canonical precision without prescribing or rounding health values", () => {
  assert.ok("convertMass" in domain);
  close(domain.convertMass(1, "lb", "kg"), 0.45359237);
  close(domain.convertMass(0.45359237, "kg", "lb"), 1);
  close(
    domain.convertMass(domain.convertMass(72.3456789, "kg", "lb"), "lb", "kg"),
    72.3456789,
  );
  assert.equal(domain.convertMass(0, "kg", "lb"), 0);
  assert.equal(domain.convertMass(1.23456789, "kg", "kg"), 1.23456789);
});

test("length conversion uses explicit units and does not mutate canonical measurements", () => {
  assert.ok("convertLength" in domain);
  close(domain.convertLength(1, "in", "cm"), 2.54);
  close(domain.convertLength(1, "ft", "cm"), 30.48);
  close(domain.convertLength(182.88, "cm", "ft"), 6);
  close(domain.convertLength(6, "ft", "in"), 72);
  close(
    domain.convertLength(
      domain.convertLength(178.12345, "cm", "in"),
      "in",
      "cm",
    ),
    178.12345,
  );
});

test("non-finite unit inputs are rejected rather than displayed as plausible measurements", () => {
  assert.ok("convertMass" in domain);
  assert.ok("convertLength" in domain);
  for (const value of [NaN, Infinity, -Infinity]) {
    assert.throws(() => domain.convertMass(value, "kg", "lb"), RangeError);
    assert.throws(() => domain.convertLength(value, "cm", "ft"), RangeError);
  }
});

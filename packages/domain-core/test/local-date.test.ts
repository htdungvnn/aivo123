import assert from "node:assert/strict";
import { test } from "node:test";
import * as domain from "../src/index.ts";

test("reporting dates regroup the same UTC instant without changing it", () => {
  assert.ok("localDateAt" in domain);
  const instant = Date.parse("2026-12-25T18:00:00Z");
  assert.equal(domain.localDateAt(instant, "Asia/Ho_Chi_Minh"), "2026-12-26");
  assert.equal(domain.localDateAt(instant, "America/New_York"), "2026-12-25");
  assert.equal(instant, 1798221600000);
});

test("DST transitions preserve deterministic local-date grouping", () => {
  assert.ok("localDateAt" in domain);
  for (const instant of ["2026-03-08T06:59:00Z", "2026-03-08T07:01:00Z"]) {
    assert.equal(domain.localDateAt(Date.parse(instant), "America/New_York"), "2026-03-08");
  }
  for (const instant of ["2026-11-01T05:30:00Z", "2026-11-01T06:30:00Z"]) {
    assert.equal(domain.localDateAt(Date.parse(instant), "America/New_York"), "2026-11-01");
  }
});

test("invalid timezone or instant is rejected without UTC fallback", () => {
  assert.ok("localDateAt" in domain);
  for (const timezone of ["", "Not/A_Zone", "+07:00"]) {
    assert.throws(() => domain.localDateAt(0, timezone), RangeError);
  }
  for (const instant of [NaN, Infinity, -Infinity, 9e20]) {
    assert.throws(() => domain.localDateAt(instant, "UTC"), RangeError);
  }
});

test("workout start-date and sleep wake-date remain distinct across midnight", () => {
  assert.ok("localDateAt" in domain);
  const start = Date.parse("2026-12-25T16:50:00Z");
  const end = Date.parse("2026-12-25T17:20:00Z");
  assert.equal(domain.localDateAt(start, "Asia/Ho_Chi_Minh"), "2026-12-25");
  assert.equal(domain.localDateAt(end, "Asia/Ho_Chi_Minh"), "2026-12-26");
});

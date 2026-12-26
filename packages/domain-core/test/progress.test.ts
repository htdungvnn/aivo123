import assert from "node:assert/strict";
import { test } from "node:test";
import * as domain from "../src/index.ts";

test("Planner progress excludes cancelled, includes skipped, and never treats start as completion", () => {
  assert.ok("summarizeActionProgress" in domain);
  assert.deepEqual(domain.summarizeActionProgress(["completed", "pending", "in_progress", "skipped", "cancelled"]), {
    completed: 1, pending: 1, inProgress: 1, skipped: 1, cancelled: 1, total: 4, percent: 25,
  });
});

test("zero actionable items produce null progress rather than fabricated zero or full completion", () => {
  assert.ok("summarizeActionProgress" in domain);
  for (const statuses of [[], ["cancelled"]] as const) {
    const summary = domain.summarizeActionProgress(statuses);
    assert.equal(summary.total, 0);
    assert.equal(summary.percent, null);
  }
  assert.throws(() => domain.summarizeActionProgress(["scheduled"] as never), TypeError);
});

test("weight progress follows goal direction and preserves actual overshoot separately from clamped bar", () => {
  assert.ok("weightGoalProgress" in domain);
  assert.deepEqual(domain.weightGoalProgress({ baselineKg: 80, targetKg: 70, currentKg: 75 }), { actualPercent: 50, barPercent: 50 });
  assert.deepEqual(domain.weightGoalProgress({ baselineKg: 60, targetKg: 70, currentKg: 65 }), { actualPercent: 50, barPercent: 50 });
  assert.deepEqual(domain.weightGoalProgress({ baselineKg: 80, targetKg: 70, currentKg: 65 }), { actualPercent: 150, barPercent: 100 });
  assert.deepEqual(domain.weightGoalProgress({ baselineKg: 80, targetKg: 70, currentKg: 85 }), { actualPercent: -50, barPercent: 0 });
});

test("missing, non-finite or degenerate goal inputs remain unknown rather than zero", () => {
  assert.ok("weightGoalProgress" in domain);
  for (const input of [
    { baselineKg: 80, targetKg: 80, currentKg: 80 },
    { baselineKg: 80, targetKg: 70, currentKg: null },
    { baselineKg: NaN, targetKg: 70, currentKg: 75 },
    { baselineKg: 80, targetKg: Infinity, currentKg: 75 },
  ]) assert.equal(domain.weightGoalProgress(input), null);
});

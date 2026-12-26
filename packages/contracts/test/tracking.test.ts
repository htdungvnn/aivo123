import assert from "node:assert/strict";
import test from "node:test";
import {
  checkInActualSchema,
  createTrackingRecordSchema,
  sleepActualSchema,
  trackingRecordResponseSchema,
  updateTrackingRecordSchema,
  waterActualSchema,
} from "../src/index.ts";

const water = {
  kind: "water" as const,
  amountMl: 0,
  note: null,
  occurredAt: "2026-12-27T08:00:00Z",
};

const sleep = {
  kind: "sleep" as const,
  startAt: "2026-12-26T22:00:00Z",
  endAt: "2026-12-27T06:00:00Z",
  note: null,
};

const checkIn = {
  kind: "check_in" as const,
  checkInKey: "owner-defined-key",
  note: null,
  occurredAt: "2026-12-27T09:00:00Z",
};

test("water create accepts zero and nullable note but rejects owner and target fields", () => {
  assert.equal(createTrackingRecordSchema.parse(water).amountMl, 0);
  assert.equal(waterActualSchema.parse(water).note, null);

  for (const invalid of [
    { ...water, userId: "user-1" },
    { ...water, target: 2000 },
    { ...water, unsupported: true },
  ]) {
    assert.throws(() => createTrackingRecordSchema.parse(invalid));
  }
});

test("sleep create requires UTC interval and rejects client occurredAt", () => {
  assert.deepEqual(sleepActualSchema.parse(sleep), sleep);
  assert.throws(() => createTrackingRecordSchema.parse({ ...sleep, occurredAt: sleep.endAt }));
  assert.throws(() => createTrackingRecordSchema.parse({ ...sleep, startAt: "2026-12-26 22:00:00" }));
  assert.throws(() => createTrackingRecordSchema.parse({ ...sleep, endAt: "2026-12-27T06:00:00+07:00" }));
  assert.throws(() => createTrackingRecordSchema.parse({ ...sleep, endAt: "2026-12-27T06:00:00Z", startAt: "2026-12-27T06:00:00Z" }));
});

test("check-in create requires an opaque non-empty key and accepts nullable note", () => {
  assert.equal(checkInActualSchema.parse(checkIn).checkInKey, "owner-defined-key");
  assert.equal(checkInActualSchema.parse(checkIn).note, null);
  assert.throws(() => createTrackingRecordSchema.parse({ ...checkIn, checkInKey: "" }));
  assert.throws(() => createTrackingRecordSchema.parse({ ...checkIn, scheduleId: "schedule-1" }));
  assert.throws(() => createTrackingRecordSchema.parse({ ...checkIn, target: true }));
});

test("update requires a nonnegative expectedVersion and excludes server-owned fields", () => {
  assert.deepEqual(updateTrackingRecordSchema.parse({
    id: "record-1",
    expectedVersion: 0,
    kind: "water",
    amountMl: 250,
    note: null,
    occurredAt: "2026-12-27T08:00:00Z",
  }), {
    id: "record-1",
    expectedVersion: 0,
    kind: "water",
    amountMl: 250,
    note: null,
    occurredAt: "2026-12-27T08:00:00Z",
  });
  assert.throws(() => updateTrackingRecordSchema.parse({ id: "record-1", kind: "water", amountMl: 1 }));

  for (const field of ["userId", "createdAt", "updatedAt", "version", "source", "correction"]) {
    assert.throws(() => updateTrackingRecordSchema.parse({
      id: "record-1",
      expectedVersion: 1,
      kind: "water",
      amountMl: 250,
      [field]: field === "version" ? 2 : "forbidden",
    }));
  }
});

test("response preserves null note, zero amount, version and latest correction metadata", () => {
  const response = trackingRecordResponseSchema.parse({
    id: "record-1",
    kind: "water",
    amountMl: 0,
    note: null,
    occurredAt: "2026-12-27T08:00:00Z",
    recordedAt: "2026-12-27T08:01:00Z",
    createdAt: "2026-12-27T08:01:00Z",
    updatedAt: "2026-12-27T08:02:00Z",
    source: "manual",
    version: 2,
    correction: {
      reason: "corrected amount",
      correctedAt: "2026-12-27T08:02:00Z",
    },
  });

  assert.equal(response.amountMl, 0);
  assert.equal(response.note, null);
  assert.equal(response.version, 2);
  assert.deepEqual(response.correction, {
    reason: "corrected amount",
    correctedAt: "2026-12-27T08:02:00Z",
  });
});

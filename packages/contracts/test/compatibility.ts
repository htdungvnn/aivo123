import {
  createReadSectionSchema,
  expectedVersionSchema,
  versionedSchema,
} from "../src/index.js";
import type { ReadSection, Versioned } from "../src/index.js";
import type {
  CreateTrackingRecord,
  TrackingRecordResponse,
  UpdateTrackingRecord,
} from "../src/index.js";

const schema = createReadSectionSchema(versionedSchema);

const trackingCreate: CreateTrackingRecord = {
  kind: "water",
  amountMl: 0,
  note: null,
  occurredAt: "2026-12-27T08:00:00Z",
};
const trackingUpdate: UpdateTrackingRecord = {
  id: "record-1",
  expectedVersion: 1,
  kind: "water",
  amountMl: 0,
  note: null,
  occurredAt: "2026-12-27T08:00:00Z",
};
const trackingResponse: TrackingRecordResponse = {
  ...trackingCreate,
  id: "record-1",
  recordedAt: "2026-12-27T08:00:00Z",
  createdAt: "2026-12-27T08:00:00Z",
  updatedAt: "2026-12-27T08:00:00Z",
  source: "manual",
  version: 1,
  correction: null,
};
void trackingCreate;
void trackingUpdate;
void trackingResponse;

const result: ReadSection<Versioned> = schema.parse({
  status: "available",
  data: { id: "record", version: 1, updatedAt: "2026-12-26T00:00:00Z" },
  completeness: "complete",
  updatedAt: "2026-12-26T00:00:00Z",
  sourceRevision: "v1",
});
const version: number = expectedVersionSchema.parse({
  expectedVersion: 1,
}).expectedVersion;
void result;
void version;

import { createApiClient } from "../../api-client/src/index.js";
const injected = createApiClient(async () => new Response("{}"));
const typedRequest = (): Promise<ReadSection<Versioned>> =>
  injected("/api/example", (value) => schema.parse(value));
void typedRequest;

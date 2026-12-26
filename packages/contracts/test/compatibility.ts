import {
  createReadSectionSchema,
  expectedVersionSchema,
  versionedSchema,
} from "../src/index.js";
import type { ReadSection, Versioned } from "../src/index.js";

const schema = createReadSectionSchema(versionedSchema);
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

import assert from "node:assert/strict";
import { test } from "node:test";
import { createApiClient } from "../src/index.ts";
import {
  createReadSectionSchema,
  versionedSchema,
} from "../../contracts/src/index.ts";

test("injected transport validates shared owner data and preserves null-data read states", async () => {
  const schema = createReadSectionSchema(versionedSchema);
  const payload = {
    status: "no_data",
    data: null,
    completeness: "unknown",
    updatedAt: null,
    sourceRevision: null,
  };
  const request = createApiClient(async () => Response.json(payload));
  assert.deepEqual(
    await request("/api/example", (value) => schema.parse(value)),
    payload,
  );
});

test("malformed shared owner payload is not returned as successful application data", async () => {
  const schema = createReadSectionSchema(versionedSchema);
  const request = createApiClient(async () =>
    Response.json({
      status: "available",
      data: { id: "record", version: "1", updatedAt: "2026-12-26T00:00:00Z" },
      completeness: "complete",
      updatedAt: null,
      sourceRevision: null,
    }),
  );
  await assert.rejects(
    request("/api/example", (value) => schema.parse(value)),
    { code: "INVALID_RESPONSE" },
  );
});

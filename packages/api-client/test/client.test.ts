import assert from "node:assert/strict";
import { test } from "node:test";
import * as client from "../src/index.ts";
const parseCount = (input: unknown): { count: number } => {
  if (
    !input ||
    typeof input !== "object" ||
    !("count" in input) ||
    typeof input.count !== "number"
  ) {
    throw new Error("private-parser-details");
  }
  return { count: input.count };
};

test("request parses real JSON and preserves injected platform request options", async () => {
  let captured: RequestInit | undefined;
  const request = client.createApiClient(async (path, init) => {
    assert.equal(path, "/api/example");
    captured = init;
    return Response.json({ count: 0 });
  });
  const signal = new AbortController().signal;
  assert.deepEqual(
    await request("/api/example", parseCount, {
      method: "PATCH",
      body: JSON.stringify({ expectedVersion: 1 }),
      headers: { "Idempotency-Key": "intent-1" },
      signal,
      credentials: "include",
    }),
    { count: 0 },
  );
  assert.equal(captured?.signal, signal);
  assert.equal(
    new Headers(captured?.headers).get("Idempotency-Key"),
    "intent-1",
  );
  assert.equal(captured?.body, '{"expectedVersion":1}');
});

test("HTTP conflicts expose safe code/status but never retry mutations or leak response fields", async () => {
  let calls = 0;
  const request = client.createApiClient(async () => {
    calls++;
    return Response.json(
      {
        error: {
          code: "VERSION_CONFLICT",
          message: "private-health-detail",
          details: { secret: "private" },
        },
      },
      { status: 409 },
    );
  });
  await assert.rejects(
    request("/api/example", parseCount, { method: "POST" }),
    (error: unknown) => {
      assert.ok(error instanceof client.ApiRequestError);
      assert.equal(error.status, 409);
      assert.equal(error.code, "VERSION_CONFLICT");
      assert.doesNotMatch(
        JSON.stringify(error) + error.message,
        /private-health|secret/,
      );
      return true;
    },
  );
  assert.equal(calls, 1);
});

test("invalid successful responses produce protocol errors without leaking body or parser internals", async () => {
  for (const response of [
    new Response("not-json"),
    Response.json({ secret: "private" }),
  ]) {
    const request = client.createApiClient(async () => response);
    await assert.rejects(
      request("/api/example", parseCount),
      (error: unknown) => {
        assert.ok(error instanceof client.ApiRequestError);
        assert.equal(error.code, "INVALID_RESPONSE");
        assert.doesNotMatch(error.message, /private|not-json/);
        return true;
      },
    );
  }
});

test("transport rejection preserves uncertain mutation and abort semantics without a retry", async () => {
  const failure = new Error("network unavailable");
  let calls = 0;
  const request = client.createApiClient(async () => {
    calls++;
    throw failure;
  });
  await assert.rejects(
    request("/api/example", parseCount, { method: "POST" }),
    (error) => error === failure,
  );
  assert.equal(calls, 1);
});

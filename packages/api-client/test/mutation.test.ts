import assert from "node:assert/strict";
import { test } from "node:test";
import * as api from "../src/index.ts";

const key = {
  kind: "draft",
  resource: "preferences",
  date: null,
  timezone: "UTC",
  range: null,
  sourceRevision: "1",
} as const;
const intent = {
  path: "/api/preferences",
  method: "PATCH",
  body: '{"expectedVersion":1,"theme":"dark"}',
  idempotencyKey: "original-intent",
} as const;

test("conflicting mutations retain the original intent for review without automatic replay", async () => {
  assert.ok("createMutationAttempt" in api);
  const scope = new api.AccountDataScope();
  scope.beginSession("user-a");
  let calls = 0;
  const attempt = api.createMutationAttempt(
    scope,
    key,
    intent,
    async (path, init) => {
      calls++;
      assert.equal(path, "/api/preferences");
      assert.equal(init?.body, intent.body);
      assert.equal(
        new Headers(init?.headers).get("Idempotency-Key"),
        "original-intent",
      );
      return Response.json(
        { error: { code: "VERSION_CONFLICT", message: "private" } },
        { status: 409 },
      );
    },
  );
  await assert.rejects(
    attempt.execute((value) => value),
    { code: "VERSION_CONFLICT" },
  );
  assert.deepEqual(attempt.read(), { status: "conflict", intent });
  await assert.rejects(
    attempt.execute((value) => value),
    { name: "MutationAlreadyAttemptedError" },
  );
  assert.equal(calls, 1);
});

test("uncertain transport and invalid success responses require owner reconciliation, not retry", async () => {
  assert.ok("createMutationAttempt" in api);
  for (const invalidResponse of [false, true]) {
    const scope = new api.AccountDataScope();
    scope.beginSession("user-a");
    let calls = 0;
    const attempt = api.createMutationAttempt(scope, key, intent, async () => {
      calls++;
      if (invalidResponse) return Response.json({});
      throw new TypeError("connection lost after possible commit");
    });
    await assert.rejects(
      attempt.execute(() => {
        throw new Error("invalid response");
      }),
    );
    assert.deepEqual(attempt.read(), { status: "reconcile_required", intent });
    await assert.rejects(
      attempt.execute((value) => value),
      { name: "MutationAlreadyAttemptedError" },
    );
    assert.equal(calls, 1);
  }
});

test("logout purges mutation drafts and late acknowledgements cannot restore old-account state", async () => {
  assert.ok("createMutationAttempt" in api);
  const scope = new api.AccountDataScope();
  scope.beginSession("user-a");
  let finish!: (value: Response) => void;
  const attempt = api.createMutationAttempt(
    scope,
    key,
    intent,
    async () =>
      new Promise<Response>((resolve) => {
        finish = resolve;
      }),
  );
  const pending = attempt.execute((value) => value);
  assert.equal(attempt.read()?.status, "pending");
  scope.clear();
  scope.beginSession("user-b");
  finish(Response.json({ saved: true }));
  await assert.rejects(pending, { name: "AccountScopeChangedError" });
  assert.equal(attempt.read(), undefined);
  assert.equal(scope.peek(key), undefined);
});

test("a late response cannot overwrite a newer draft for the same resource", async () => {
  assert.ok("createMutationAttempt" in api);
  const scope = new api.AccountDataScope();
  scope.beginSession("user-a");
  let finish!: (value: Response) => void;
  const first = api.createMutationAttempt(
    scope,
    key,
    intent,
    async () =>
      new Promise<Response>((resolve) => {
        finish = resolve;
      }),
  );
  const pending = first.execute((value) => value);
  const second = api.createMutationAttempt(
    scope,
    key,
    { ...intent, body: '{"expectedVersion":2,"theme":"light"}' },
    async () => Response.json({}),
  );
  finish(Response.json({ saved: true }));
  await pending;
  assert.equal(first.read(), undefined);
  assert.equal(second.read()?.status, "ready");
  assert.equal(
    second.read()?.intent.body,
    '{"expectedVersion":2,"theme":"light"}',
  );
});

test("successful mutations run once and rejected HTTP writes preserve the draft", async () => {
  assert.ok("createMutationAttempt" in api);
  for (const status of [200, 400, 503]) {
    const scope = new api.AccountDataScope();
    scope.beginSession("user-a");
    const attempt = api.createMutationAttempt(scope, key, intent, async () =>
      Response.json({ ok: true }, { status }),
    );
    if (status === 200)
      assert.deepEqual(await attempt.execute((value) => value), { ok: true });
    else await assert.rejects(attempt.execute((value) => value));
    assert.deepEqual(attempt.read(), {
      status:
        status === 200
          ? "succeeded"
          : status === 400
            ? "rejected"
            : "reconcile_required",
      intent,
    });
  }
});

import assert from "node:assert/strict";
import { test } from "node:test";
import * as api from "../src/index.ts";

const key = { kind: "read", resource: "summary", date: "2026-12-26", timezone: "Asia/Ho_Chi_Minh", range: "day", sourceRevision: "v1" } as const;

test("account-scoped memory clears reads and drafts when switching accounts or logging out", () => {
  assert.ok("AccountDataScope" in api, "account isolation must be implemented");
  const scope = new api.AccountDataScope();
  const first = scope.beginSession("user-a");
  assert.equal(scope.accept(first, key, { count: 1 }), true);
  scope.accept(first, { ...key, kind: "draft" }, { text: "private draft" });
  assert.deepEqual(scope.peek(key), { count: 1 });
  scope.beginSession("user-b");
  assert.equal(scope.peek(key), undefined);
  assert.equal(scope.peek({ ...key, kind: "draft" }), undefined);
  assert.equal(scope.accept(first, key, { count: 2 }), false);
  scope.clear();
  assert.equal(scope.capture(), null);
  assert.equal(scope.peek(key), undefined);
});

test("cache dimensions and source revision cannot collide", () => {
  assert.ok("AccountDataScope" in api);
  const scope = new api.AccountDataScope();
  const token = scope.beginSession("user-a");
  scope.accept(token, key, 0);
  assert.equal(scope.peek(key), 0);
  for (const other of [
    { ...key, date: "2026-12-27" }, { ...key, timezone: "UTC" },
    { ...key, sourceRevision: "v2" }, { ...key, range: "week" },
    { ...key, resource: "other" }, { ...key, kind: "draft" as const },
  ]) assert.equal(scope.peek(other), undefined);
});

test("returning to the same user rejects requests from the prior session generation", () => {
  assert.ok("AccountDataScope" in api);
  const scope = new api.AccountDataScope();
  const old = scope.beginSession("user-a");
  scope.clear();
  const current = scope.beginSession("user-a");
  assert.equal(scope.accept(old, key, "stale"), false);
  assert.equal(scope.accept({ ...current }, key, "forged"), false);
  assert.equal(scope.accept(current, key, "current"), true);
});

test("late responses and errors after account switching are rejected before consumer delivery", async () => {
  assert.ok("AccountDataScope" in api);
  assert.ok("createScopedApiClient" in api);
  for (const rejectTransport of [false, true]) {
    const scope = new api.AccountDataScope();
    scope.beginSession("user-a");
    let finish!: (value: Response) => void;
    let fail!: (error: Error) => void;
    const pending = new Promise<Response>((resolve, reject) => { finish = resolve; fail = reject; });
    const request = api.createScopedApiClient(scope, async () => pending);
    let parsed = false;
    const result = request("/api/example", (input) => { parsed = true; return input; });
    scope.beginSession("user-b");
    if (rejectTransport) fail(new Error("old-user-error")); else finish(Response.json({ private: "old-user" }));
    await assert.rejects(result, { name: "AccountScopeChangedError" });
    assert.equal(parsed, false);
  }
});

test("scoped client delivers current-user data and refuses requests while signed out", async () => {
  assert.ok("AccountDataScope" in api);
  assert.ok("createScopedApiClient" in api);
  const scope = new api.AccountDataScope();
  let calls = 0;
  const request = api.createScopedApiClient(scope, async () => { calls++; return Response.json({ count: 0 }); });
  await assert.rejects(request("/api/example", (input) => input), { name: "AccountScopeChangedError" });
  assert.equal(calls, 0);
  scope.beginSession("user-a");
  assert.deepEqual(await request("/api/example", (input) => input), { count: 0 });
  assert.equal(calls, 1);
});

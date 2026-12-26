import assert from "node:assert/strict";
import { test } from "node:test";
import { AccountDataScope } from "../../../packages/api-client/src/index.ts";

import * as preferences from "../src/features/settings/preferences-model.ts";
const { SettingsPreferences } = preferences;
const empty = {
  status: "no_data",
  data: null,
  completeness: "unknown",
  updatedAt: null,
  sourceRevision: null,
};
const updatedAt = "2026-12-26T10:00:00.000Z";
const saved = {
  status: "available",
  data: { timezone: "Asia/Ho_Chi_Minh", version: 1, updatedAt },
  completeness: "partial",
  updatedAt,
  sourceRevision: "1",
};

test("initial screen load publishes busy before the owner response and clears it on success or failure", async () => {
  assert.equal(typeof preferences.loadSettingsPreferences, "function");
  for (const fails of [false, true]) {
    let resolve;
    let reject;
    const response = new Promise((yes, no) => {
      resolve = yes;
      reject = no;
    });
    const { model } = setup(async () => response);
    const snapshots = [];
    const pending = preferences.loadSettingsPreferences(model, (value) =>
      snapshots.push(value),
    );
    assert.equal(snapshots.length, 1);
    assert.equal(
      snapshots[0].busy,
      true,
      "spinner is visible while GET is pending",
    );
    if (fails) reject(new TypeError("offline"));
    else resolve(Response.json(empty));
    await pending;
    assert.equal(snapshots.at(-1).busy, false);
    if (fails) assert.match(snapshots.at(-1).error, /Unable to load/);
    else assert.equal(snapshots.at(-1).section.status, "no_data");
  }
});

test("initial screen load never publishes old-account data after a session switch", async () => {
  assert.equal(typeof preferences.loadSettingsPreferences, "function");
  let finish;
  const { scope, model } = setup(
    async () =>
      new Promise((resolve) => {
        finish = resolve;
      }),
  );
  const snapshots = [];
  const pending = preferences.loadSettingsPreferences(model, (value) =>
    snapshots.push(value),
  );
  scope.beginSession("user-b");
  finish(Response.json(saved));
  await assert.rejects(pending, { name: "AccountScopeChangedError" });
  assert.equal(snapshots.length, 1);
  assert.equal(snapshots[0].section, null);
});

function setup(transport) {
  const scope = new AccountDataScope();
  scope.beginSession("user-a");
  return { scope, model: new SettingsPreferences(scope, transport) };
}

test("Mobile starts with no defaults and saves only explicit validated preferences", async () => {
  let writes = 0;
  const { model } = setup(async (_path, init) => {
    if (init?.method === "PATCH") {
      writes++;
      assert.deepEqual(JSON.parse(String(init.body)), {
        expectedVersion: 0,
        timezone: "Asia/Ho_Chi_Minh",
      });
      return Response.json(saved);
    }
    return Response.json(empty);
  });
  await model.load();
  assert.deepEqual(model.read().form, {
    locale: "",
    theme: "",
    unitSystem: "",
    timezone: "",
  });
  model.edit("timezone", "+07:00");
  await model.save();
  assert.equal(writes, 0);
  assert.match(model.read().error, /valid named timezone/);
  model.edit("timezone", "Asia/Ho_Chi_Minh");
  await model.save();
  assert.equal(writes, 1);
  assert.equal(model.read().section?.status, "available");
});

test("Mobile preserves conflict input and requires explicit latest-owner read before another save", async () => {
  let writes = 0;
  const { model } = setup(async (_path, init) => {
    if (init?.method === "PATCH") {
      writes++;
      return Response.json(
        { error: { code: "VERSION_CONFLICT" } },
        { status: 409 },
      );
    }
    return Response.json(saved);
  });
  await model.load();
  model.edit("locale", "vi-VN");
  await model.save();
  assert.equal(model.read().blockedSave, true);
  await model.save();
  assert.equal(writes, 1);
  await model.load(true);
  assert.equal(model.read().form.locale, "vi-VN");
  assert.equal(model.read().blockedSave, false);
  assert.equal(writes, 1);
});

test("Mobile uncertain ACK blocks automatic replay and logout hides old controller state", async () => {
  let writes = 0;
  const { scope, model } = setup(async (_path, init) => {
    if (init?.method === "PATCH") {
      writes++;
      throw new TypeError("network lost");
    }
    return Response.json(saved);
  });
  await model.load();
  model.edit("theme", "dark");
  await model.save();
  assert.equal(model.read().blockedSave, true);
  assert.match(model.read().error, /uncertain/);
  await model.save();
  assert.equal(writes, 1);
  scope.clear();
  scope.beginSession("user-b");
  assert.throws(() => model.read(), { name: "AccountScopeChangedError" });
  await assert.rejects(model.save(), { name: "AccountScopeChangedError" });
});

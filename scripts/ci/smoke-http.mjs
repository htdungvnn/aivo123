import assert from "node:assert/strict";

/** Read-only document/API checks. This does not verify rendered auth or landing interactions. */
export async function checkPublicHttp(origin) {
  const get = (path) =>
    fetch(new URL(path, origin), {
      redirect: "error",
      signal: AbortSignal.timeout(20_000),
    });
  for (const path of ["/", "/login", "/app", "/app/settings"]) {
    const page = await get(path);
    assert.equal(page.status, 200, `${path} document did not load.`);
    assert.match(page.headers.get("content-type") || "", /text\/html/i);
    assert.match(
      await page.text(),
      /id=["']root["']/,
      `${path} React shell is missing.`,
    );
  }
  const health = await get("/api/health");
  assert.equal(health.status, 200, "Service health is unavailable.");
  assert.match(health.headers.get("content-type") || "", /application\/json/i);
  const healthBody = await health.json();
  assert.equal(healthBody.success, true);
  assert.equal(healthBody.service, "aivo-api");
  for (const path of ["/api/auth/me", "/api/preferences"]) {
    const response = await get(path);
    assert.equal(
      response.status,
      401,
      `${path} must reject an unauthorized read.`,
    );
    assert.match(
      response.headers.get("content-type") || "",
      /application\/json/i,
    );
    const body = await response.json();
    assert.equal(
      body.error?.code,
      "UNAUTHORIZED",
      `${path} must fail unauthorized, not configuration unavailable.`,
    );
  }
}

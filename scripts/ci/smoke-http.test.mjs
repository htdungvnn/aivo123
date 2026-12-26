import assert from "node:assert/strict";
import { createServer } from "node:http";
import { once } from "node:events";
import { test } from "node:test";
const smoke = await import("./smoke-http.mjs").catch(() => null);

async function withServer(overrides, run) {
  const requested = [];
  const server = createServer((request, response) => {
    requested.push(request.url);
    const route = overrides[request.url];
    if (route) {
      response.writeHead(route.status, { "Content-Type": route.type });
      response.end(route.body);
    } else if (["/", "/login", "/app", "/app/settings"].includes(request.url)) {
      response.writeHead(200, { "Content-Type": "text/html" });
      response.end('<html><div id="root"></div></html>');
    } else if (request.url === "/api/health") {
      response.writeHead(200, { "Content-Type": "application/json" });
      response.end(JSON.stringify({ success: true, service: "aivo-api" }));
    } else {
      response.writeHead(401, { "Content-Type": "application/json" });
      response.end(
        JSON.stringify({
          error: { code: "UNAUTHORIZED", message: "Please sign in." },
        }),
      );
    }
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  try {
    await run(`http://127.0.0.1:${server.address().port}`, requested);
  } finally {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
  }
}

test("smoke verifies root/login/app shell and first-party API health/unauthorized contract without mutations", async () => {
  assert.ok(smoke, "HTTP smoke helper must be implemented");
  await withServer({}, async (origin, requested) => {
    await smoke.checkPublicHttp(origin);
    assert.deepEqual(requested, [
      "/",
      "/login",
      "/app",
      "/app/settings",
      "/api/health",
      "/api/auth/me",
      "/api/preferences",
    ]);
  });
});

test("a working root cannot hide a broken login or app shell", async () => {
  assert.ok(smoke);
  for (const path of ["/login", "/app", "/app/settings"]) {
    await withServer(
      { [path]: { status: 200, type: "text/html", body: "missing shell" } },
      async (origin) => {
        await assert.rejects(smoke.checkPublicHttp(origin));
      },
    );
  }
});

test("smoke rejects HTML masquerading as API and wrong service identity", async () => {
  assert.ok(smoke);
  for (const overrides of [
    {
      "/api/auth/me": {
        status: 401,
        type: "text/html",
        body: '<div id="root"></div>',
      },
    },
    {
      "/api/preferences": {
        status: 200,
        type: "application/json",
        body: '{"status":"no_data"}',
      },
    },
    {
      "/api/preferences": {
        status: 401,
        type: "text/html",
        body: '<div id="root"></div>',
      },
    },
    {
      "/api/health": {
        status: 200,
        type: "application/json",
        body: '{"success":true,"service":"other"}',
      },
    },
    {
      "/api/auth/me": {
        status: 401,
        type: "application/json",
        body: '{"error":{"code":"AUTH_UNAVAILABLE"}}',
      },
    },
  ])
    await withServer(overrides, async (origin) => {
      await assert.rejects(smoke.checkPublicHttp(origin));
    });
});

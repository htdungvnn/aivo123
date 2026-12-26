import { env } from "cloudflare:workers";
import { beforeEach, expect, it } from "vite-plus/test";
import { createApp } from "../src/app";
import type { AuthEnv } from "../src/auth/config";
import authMigration from "../migrations/0001_auth.sql?raw";
import preferencesMigration from "../migrations/0002_preferences.sql?raw";
import trackingMigration from "../migrations/0005_tracking.sql?raw";

const app = createApp();
const mailbox: Array<string> = [];
let sequence = 0;
const bindings = (): AuthEnv => ({
	...env,
	BETTER_AUTH_SECRET: "test-only-secret-that-is-longer-than-32-characters",
	BETTER_AUTH_URL: "https://auth.example.com",
	AUTH_TRUSTED_ORIGINS: "https://app.example.com",
	AUTH_EMAIL_FROM: "test@example.com",
	EMAIL: {
		async send(message) {
			mailbox.push(message.text);
			return { messageId: "test" };
		},
	},
});

function request(path: string, method = "GET", body?: unknown, cookie?: string) {
	return app.request(
		`https://auth.example.com${path}`,
		{
			method,
			headers: {
				Origin: "https://app.example.com",
				"Content-Type": "application/json",
				"CF-Connecting-IP": `192.0.2.${++sequence}`,
				...(cookie ? { Cookie: cookie } : null),
			},
			...(body === undefined ? null : { body: JSON.stringify(body) }),
		},
		bindings(),
	);
}

async function apply(migration: string) {
	for (const sql of migration
		.split(";")
		.map((value) => value.trim())
		.filter(Boolean)) {
		await env.DB.prepare(sql).run();
	}
}

async function login() {
	const email = `tracking-${++sequence}@example.com`;
	await request("/api/auth/email-otp/send-verification-otp", "POST", { email, type: "sign-in" });
	const otp = mailbox.at(-1)!.match(/\b\d{6}\b/)![0];
	const response = await request("/api/auth/sign-in/email-otp", "POST", { email, otp });
	expect(response.status).toBe(200);
	return response.headers.get("set-cookie")!.split(";")[0];
}

beforeEach(async () => {
	await apply(authMigration);
	await apply(preferencesMigration);
	await apply(trackingMigration);
	await env.DB.prepare("DELETE FROM tracking_record_revisions").run();
	await env.DB.prepare("DELETE FROM tracking_records").run();
	await env.DB.prepare("DELETE FROM tracking_mutation_locks").run();
	await env.DB.prepare("DELETE FROM user_preferences").run();
});

it("requires a verified session for tracking routes", async () => {
	expect((await request("/api/tracking")).status).toBe(401);
	expect(
		(
			await request("/api/tracking/water", "POST", {
				amountMl: 0,
				note: null,
				occurredAt: "2026-12-27T08:00:00Z",
			})
		).status,
	).toBe(401);
});

it("creates and lists owner-scoped water records with zero and historical occurredAt", async () => {
	const first = await login();
	const second = await login();
	expect(
		(
			await request(
				"/api/preferences",
				"PATCH",
				{
					expectedVersion: 0,
					timezone: "UTC",
				},
				first,
			)
		).status,
	).toBe(200);
	expect(
		(
			await request(
				"/api/preferences",
				"PATCH",
				{
					expectedVersion: 0,
					timezone: "UTC",
				},
				second,
			)
		).status,
	).toBe(200);
	const created = await request(
		"/api/tracking/water",
		"POST",
		{
			amountMl: 0,
			note: null,
			occurredAt: "2025-01-01T08:00:00Z",
		},
		first,
	);
	expect(created.status).toBe(201);
	const record = await created.json<{
		id: string;
		amountMl: number;
		occurredAt: string;
		version: number;
	}>();
	expect(record.amountMl).toBe(0);
	expect(record.occurredAt).toBe("2025-01-01T08:00:00Z");
	expect(record.version).toBe(1);
	expect(
		(
			await (
				await request("/api/tracking", "GET", undefined, second)
			).json<{ records: Array<unknown> }>()
		).records,
	).toHaveLength(0);
	expect(
		(
			await (
				await request("/api/tracking", "GET", undefined, first)
			).json<{ records: Array<unknown> }>()
		).records,
	).toHaveLength(1);
});

it("derives sleep occurredAt, permits touching intervals and rejects true overlap atomically", async () => {
	const cookie = await login();
	expect(
		(
			await request(
				"/api/preferences",
				"PATCH",
				{
					expectedVersion: 0,
					timezone: "UTC",
				},
				cookie,
			)
		).status,
	).toBe(200);
	const first = await request(
		"/api/tracking/sleep",
		"POST",
		{
			startAt: "2026-12-26T22:00:00Z",
			endAt: "2026-12-27T06:00:00Z",
			note: null,
		},
		cookie,
	);
	expect(first.status).toBe(201);
	expect((await first.json<{ occurredAt: string }>()).occurredAt).toBe("2026-12-27T06:00:00Z");
	expect(
		(
			await request(
				"/api/tracking/sleep",
				"POST",
				{
					startAt: "2026-12-27T06:00:00Z",
					endAt: "2026-12-27T07:00:00Z",
					note: null,
				},
				cookie,
			)
		).status,
	).toBe(201);
	const overlap = await request(
		"/api/tracking/sleep",
		"POST",
		{
			startAt: "2026-12-27T05:00:00Z",
			endAt: "2026-12-27T08:00:00Z",
			note: null,
		},
		cookie,
	);
	expect(overlap.status).toBe(409);
	expect(await overlap.json()).toMatchObject({ error: { code: "TRACKING_INTERVAL_CONFLICT" } });
	expect(
		(
			await (
				await request("/api/tracking", "GET", undefined, cookie)
			).json<{ records: Array<unknown> }>()
		).records,
	).toHaveLength(2);
});

it("requires expectedVersion and keeps correction history through delete", async () => {
	const cookie = await login();
	const created = await (
		await request(
			"/api/tracking/water",
			"POST",
			{
				amountMl: 100,
				note: null,
				occurredAt: "2026-12-27T08:00:00Z",
			},
			cookie,
		)
	).json<{ id: string }>();
	expect(
		(
			await request(
				`/api/tracking/${created.id}`,
				"PATCH",
				{
					kind: "water",
					amountMl: 200,
					note: "first",
					occurredAt: "2026-12-27T08:00:00Z",
				},
				cookie,
			)
		).status,
	).toBe(422);
	const updated = await request(
		`/api/tracking/${created.id}`,
		"PATCH",
		{
			expectedVersion: 1,
			kind: "water",
			amountMl: 200,
			note: "first",
			occurredAt: "2026-12-27T08:00:00Z",
		},
		cookie,
	);
	expect(updated.status).toBe(200);
	const stale = await request(
		`/api/tracking/${created.id}`,
		"PATCH",
		{
			expectedVersion: 1,
			kind: "water",
			amountMl: 300,
			note: null,
			occurredAt: "2026-12-27T08:00:00Z",
		},
		cookie,
	);
	expect(stale.status).toBe(409);
	expect(await stale.json()).toMatchObject({ error: { code: "VERSION_CONFLICT" } });
	expect(
		(await request(`/api/tracking/${created.id}`, "DELETE", { expectedVersion: 2 }, cookie)).status,
	).toBe(204);
	expect(
		(await request(`/api/tracking/${created.id}`, "DELETE", { expectedVersion: 2 }, cookie)).status,
	).toBe(409);
});

it("rejects client sleep occurredAt and serializes concurrent overlapping creates", async () => {
	const cookie = await login();
	expect(
		(
			await request(
				"/api/preferences",
				"PATCH",
				{
					expectedVersion: 0,
					timezone: "UTC",
				},
				cookie,
			)
		).status,
	).toBe(200);
	const invalid = await request(
		"/api/tracking/sleep",
		"POST",
		{
			startAt: "2026-12-26T22:00:00Z",
			endAt: "2026-12-27T06:00:00Z",
			occurredAt: "2026-12-27T06:00:00Z",
			note: null,
		},
		cookie,
	);
	expect(invalid.status).toBe(422);
	const responses = await Promise.all([
		request(
			"/api/tracking/sleep",
			"POST",
			{
				startAt: "2026-12-26T22:00:00Z",
				endAt: "2026-12-27T06:00:00Z",
				note: null,
			},
			cookie,
		),
		request(
			"/api/tracking/sleep",
			"POST",
			{
				startAt: "2026-12-26T22:00:00Z",
				endAt: "2026-12-27T06:00:00Z",
				note: null,
			},
			cookie,
		),
	]);
	expect(responses.map((response) => response.status).sort((a, b) => a - b)).toEqual([201, 409]);
	expect(
		(
			await (
				await request("/api/tracking", "GET", undefined, cookie)
			).json<{ records: Array<unknown> }>()
		).records,
	).toHaveLength(1);
});

it("does not fall back to UTC when reporting timezone is missing", async () => {
	const cookie = await login();
	const response = await request("/api/tracking", "GET", undefined, cookie);
	expect(response.status).toBe(503);
	expect(await response.json()).toMatchObject({ error: { code: "SERVICE_UNAVAILABLE" } });
});
it("rejects client timezone overrides and uses persisted server timezone", async () => {
	const cookie = await login();
	expect(
		(
			await request(
				"/api/preferences",
				"PATCH",
				{
					expectedVersion: 0,
					timezone: "Asia/Ho_Chi_Minh",
				},
				cookie,
			)
		).status,
	).toBe(200);
	await request(
		"/api/tracking/water",
		"POST",
		{
			amountMl: 100,
			note: null,
			occurredAt: "2026-12-26T17:30:00Z",
		},
		cookie,
	);
	const override = await request("/api/tracking?timezone=UTC", "GET", undefined, cookie);
	expect(override.status).toBe(400);
	const list = await request("/api/tracking", "GET", undefined, cookie);
	expect(list.status).toBe(200);
	expect(await list.json()).toMatchObject({ records: [{ reportingDate: "2026-12-27" }] });
});

it("invalid payload returns safe validation error", async () => {
	const cookie = await login();
	const response = await request("/api/tracking/water", "POST", { amountMl: -1 }, cookie);
	expect(response.status).toBe(422);
	expect(await response.text()).not.toContain("Zod");
});

it("rejects fractional or negative delete versions as validation errors", async () => {
	const cookie = await login();
	const created = await (
		await request(
			"/api/tracking/water",
			"POST",
			{ amountMl: 100, note: null, occurredAt: "2026-12-27T08:00:00Z" },
			cookie,
		)
	).json<{ id: string }>();
	for (const expectedVersion of [1.5, -1]) {
		const response = await request(
			`/api/tracking/${created.id}`,
			"DELETE",
			{ expectedVersion },
			cookie,
		);
		expect(response.status).toBe(422);
		expect(await response.json()).toMatchObject({ error: { code: "VALIDATION_FAILED" } });
	}
});

it("does not expose deletedAt in normal tracking responses", async () => {
	const cookie = await login();
	const response = await request(
		"/api/tracking/water",
		"POST",
		{ amountMl: 100, note: null, occurredAt: "2026-12-27T08:00:00Z" },
		cookie,
	);
	expect(response.status).toBe(201);
	expect(await response.json()).not.toHaveProperty("deletedAt");
});

it("filters fractional UTC instants chronologically", async () => {
	const cookie = await login();
	await request("/api/preferences", "PATCH", { expectedVersion: 0, timezone: "UTC" }, cookie);
	for (const occurredAt of ["2026-12-27T08:00:00.9Z", "2026-12-27T08:00:00.10Z"]) {
		await request("/api/tracking/water", "POST", { amountMl: 1, note: null, occurredAt }, cookie);
	}
	const response = await request(
		"/api/tracking?from=2026-12-27T08:00:00.2Z&to=2026-12-27T08:00:00.95Z",
		"GET",
		undefined,
		cookie,
	);
	expect(response.status).toBe(200);
	expect(
		(await response.json<{ records: Array<{ occurredAt: string }> }>()).records.map(
			(record) => record.occurredAt,
		),
	).toEqual(["2026-12-27T08:00:00.9Z"]);
});

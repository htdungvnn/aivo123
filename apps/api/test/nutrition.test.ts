import { env } from "cloudflare:workers";
import { beforeEach, expect, it } from "vite-plus/test";
import { createApp } from "../src/app";
import type { AuthEnv } from "../src/auth/config";
import type { MealLogResponse } from "../../../packages/contracts/src/nutrition";
import authMigration from "../migrations/0001_auth.sql?raw";
import preferencesMigration from "../migrations/0002_preferences.sql?raw";
import nutritionMigration from "../migrations/0006_nutrition.sql?raw";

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
	const email = `nutrition-${++sequence}@example.com`;
	await request("/api/auth/email-otp/send-verification-otp", "POST", { email, type: "sign-in" });
	const otp = mailbox.at(-1)!.match(/\b\d{6}\b/)![0];
	const response = await request("/api/auth/sign-in/email-otp", "POST", { email, otp });
	expect(response.status).toBe(200);
	return response.headers.get("set-cookie")!.split(";")[0];
}

type MealListResponse = { records: Array<MealLogResponse & { reportingDate: string }> };

const item = {
	name: "Rice",
	portionGrams: null,
	servingDescription: null,
	nutrients: { caloriesKcal: 0, proteinG: null, carbsG: 12, fatG: null },
	provenance: "user_entered",
};

beforeEach(async () => {
	await apply(authMigration);
	await apply(preferencesMigration);
	await apply(nutritionMigration);
	await env.DB.prepare("DELETE FROM meal_log_revisions").run();
	await env.DB.prepare("DELETE FROM meal_food_items").run();
	await env.DB.prepare("DELETE FROM meal_logs").run();
	await env.DB.prepare("DELETE FROM user_preferences").run();
});

it("requires a verified session and rejects timezone override", async () => {
	expect((await request("/api/meals/logs")).status).toBe(401);
	const cookie = await login();
	expect((await request("/api/meals/logs?timezone=UTC", "GET", undefined, cookie)).status).toBe(
		400,
	);
});

it("creates and lists a manual meal with server timestamps and nullable nutrients", async () => {
	const cookie = await login();
	await request("/api/preferences", "PATCH", { expectedVersion: 0, timezone: "UTC" }, cookie);
	const created = await request(
		"/api/meals/logs",
		"POST",
		{
			consumedAt: "2026-12-27T08:00:00.10Z",
			mealType: "breakfast",
			items: [item],
			source: "manual",
		},
		cookie,
	);
	expect(created.status).toBe(201);
	const record = await created.json<MealLogResponse>();
	expect(record.source).toBe("manual");
	expect(record.items[0]?.nutrients.caloriesKcal).toBe(0);
	expect(record.items[0]?.nutrients.proteinG).toBeNull();
	expect(record.recordedAt).toMatch(/Z$/);
	const list = await request("/api/meals/logs", "GET", undefined, cookie);
	const listBody = await list.json<MealListResponse>();
	expect(listBody.records[0]?.reportingDate).toBe("2026-12-27");
});

it("filters fractional instants chronologically and orders by consumedAt then id", async () => {
	const cookie = await login();
	await request("/api/preferences", "PATCH", { expectedVersion: 0, timezone: "UTC" }, cookie);
	for (const consumedAt of ["2026-12-27T08:00:00.9Z", "2026-12-27T08:00:00.10Z"]) {
		await request(
			"/api/meals/logs",
			"POST",
			{ consumedAt, mealType: "snack", items: [item], source: "manual" },
			cookie,
		);
	}
	const response = await request(
		"/api/meals/logs?from=2026-12-27T08:00:00.2Z&to=2026-12-27T08:00:00.95Z",
		"GET",
		undefined,
		cookie,
	);
	const listBody = await response.json<MealListResponse>();
	expect(listBody.records.map((record) => record.consumedAt)).toEqual(["2026-12-27T08:00:00.9Z"]);
});

it("updates and deletes with optimistic concurrency", async () => {
	const cookie = await login();
	const created = await (
		await request(
			"/api/meals/logs",
			"POST",
			{ consumedAt: "2026-12-27T08:00:00Z", mealType: "lunch", items: [item], source: "manual" },
			cookie,
		)
	).json<MealLogResponse>();
	const stale = await request(
		`/api/meals/logs/${created.id}`,
		"PATCH",
		{
			id: created.id,
			expectedVersion: 0,
			consumedAt: created.consumedAt,
			mealType: "lunch",
			items: [item],
			source: "manual",
		},
		cookie,
	);
	expect(stale.status).toBe(409);
	const deleted = await request(
		`/api/meals/logs/${created.id}`,
		"DELETE",
		{ expectedVersion: 1 },
		cookie,
	);
	expect(deleted.status).toBe(204);
});

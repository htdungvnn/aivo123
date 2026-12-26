import { env } from "cloudflare:workers";
import { beforeEach, expect, it } from "vite-plus/test";
import { createApp } from "../src/app";
import type { AuthEnv } from "../src/auth/config";
import authMigration from "../migrations/0001_auth.sql?raw";
import { preferencesSectionSchema } from "../../../packages/contracts/src/preferences";
import {
	AccountDataScope,
	createScopedApiClient,
	createMutationAttempt,
} from "../../../packages/api-client/src/index";
import { SettingsPreferences } from "../../mobile/src/features/settings/preferences-model";

const migration = await import("../migrations/0002_preferences.sql?raw").catch(() => null);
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
			...(body !== undefined ? { body: JSON.stringify(body) } : null),
		},
		bindings(),
	);
}
async function login() {
	const email = `preferences-${++sequence}@example.com`;
	expect(
		(await request("/api/auth/email-otp/send-verification-otp", "POST", { email, type: "sign-in" }))
			.status,
	).toBe(200);
	const otp = mailbox.at(-1)!.match(/\b\d{6}\b/)![0];
	const response = await request("/api/auth/sign-in/email-otp", "POST", { email, otp });
	expect(response.status).toBe(200);
	return response.headers.get("set-cookie")!.split(";")[0];
}

beforeEach(async () => {
	for (const sql of authMigration
		.split(";")
		.map((value) => value.trim())
		.filter(Boolean)) {
		await env.DB.prepare(sql).run();
	}
	if (migration) {
		for (const sql of migration.default
			.split(";")
			.map((value) => value.trim())
			.filter(Boolean)) {
			await env.DB.prepare(sql).run();
		}
	}
});

it("requires a verified session and returns no defaults before explicit preference selection", async () => {
	expect(migration, "additive Preferences migration must exist").not.toBeNull();
	expect((await request("/api/preferences")).status).toBe(401);
	const cookie = await login();
	const response = await request("/api/preferences", "GET", undefined, cookie);
	expect(response.status).toBe(200);
	expect(preferencesSectionSchema.parse(await response.json())).toEqual({
		status: "no_data",
		data: null,
		completeness: "unknown",
		updatedAt: null,
		sourceRevision: null,
	});
});

it("persists only explicit values, isolates accounts and rejects stale or concurrent versions", async () => {
	expect(migration).not.toBeNull();
	const first = await login();
	const second = await login();
	const create = await request(
		"/api/preferences",
		"PATCH",
		{ expectedVersion: 0, theme: "dark", timezone: "Asia/Ho_Chi_Minh" },
		first,
	);
	expect(create.status).toBe(200);
	const initial = preferencesSectionSchema.parse(await create.json());
	expect(initial.status).toBe("available");
	if (initial.status !== "available") {
		throw new Error("Expected saved preferences");
	}
	expect(initial.data.version).toBe(1);
	expect(initial.data.theme).toBe("dark");
	expect(initial.data.locale).toBeUndefined();
	expect(
		(await (await request("/api/preferences", "GET", undefined, second)).json<{ status: string }>())
			.status,
	).toBe("no_data");
	const responses = await Promise.all([
		request("/api/preferences", "PATCH", { expectedVersion: 1, unitSystem: "imperial" }, first),
		request("/api/preferences", "PATCH", { expectedVersion: 1, locale: "vi-VN" }, first),
	]);
	expect(
		responses.map((response) => response.status).sort((first, second) => first - second),
	).toEqual([200, 409]);
	expect(
		(await request("/api/preferences", "PATCH", { expectedVersion: 0, theme: "light" }, first))
			.status,
	).toBe(409);
	const read = await (
		await request("/api/preferences", "GET", undefined, first)
	).json<{ data: { version: number; theme: string } }>();
	expect(read.data.version).toBe(2);
	expect(read.data.theme).toBe("dark");
});

it("shares real owner revisions between Web transport and Mobile controller without replaying stale or uncertain writes", async () => {
	const cookie = await login();
	const otherCookie = await login();
	const config = { ...bindings(), AUTH_TRUSTED_ORIGINS: "https://app.example.com,mobile://" };
	const webScope = new AccountDataScope();
	const nativeScope = new AccountDataScope();
	webScope.beginSession("fixture-account");
	nativeScope.beginSession("fixture-account");
	const transport =
		(native: boolean) =>
		async (path: string, init: RequestInit = {}) => {
			const headers = new Headers(init.headers);
			headers.set("Cookie", cookie);
			if (native) {
				headers.set("expo-origin", "mobile://");
			} else {
				headers.set("Origin", "https://app.example.com");
			}
			return app.request(`https://auth.example.com${path}`, { ...init, headers }, config);
		};
	const webTransport = transport(false);
	const nativeTransport = transport(true);
	const web = createScopedApiClient(webScope, webTransport);
	const readWeb = () => web("/api/preferences", (input) => preferencesSectionSchema.parse(input));
	const mobile = new SettingsPreferences(nativeScope, nativeTransport);
	await mobile.load();
	expect(mobile.read().section).toEqual(await readWeb());
	mobile.edit("timezone", "Asia/Ho_Chi_Minh");
	await mobile.save();
	expect(mobile.read().section).toEqual(await readWeb());
	const draftKey = {
		kind: "draft",
		resource: "preferences",
		date: null,
		timezone: "Asia/Ho_Chi_Minh",
		range: null,
		sourceRevision: "1",
	} as const;
	const webUpdate = createMutationAttempt(
		webScope,
		draftKey,
		{
			path: "/api/preferences",
			method: "PATCH",
			body: JSON.stringify({ expectedVersion: 1, theme: "light" }),
		},
		webTransport,
	);
	await webUpdate.execute((input) => preferencesSectionSchema.parse(input));
	mobile.edit("locale", "vi-VN");
	await mobile.save();
	expect(mobile.read().blockedSave).toBe(true);
	expect(mobile.read().form.locale).toBe("vi-VN");
	await mobile.save();
	const afterConflict = await readWeb();
	expect(afterConflict.status === "available" && afterConflict.data.version).toBe(2);
	await mobile.load(true);
	await mobile.save();
	expect(mobile.read().section).toEqual(await readWeb());
	const uncertain = createMutationAttempt(
		webScope,
		{ ...draftKey, sourceRevision: "3" },
		{
			path: "/api/preferences",
			method: "PATCH",
			body: JSON.stringify({ expectedVersion: 3, unitSystem: "imperial" }),
		},
		async (path, init) => {
			const persisted = await webTransport(path, init);
			expect(persisted.status).toBe(200);
			return Response.json({}); // Owner committed, but client cannot validate its ACK.
		},
	);
	await expect(
		uncertain.execute((input) => preferencesSectionSchema.parse(input)),
	).rejects.toMatchObject({ code: "INVALID_RESPONSE" });
	expect(uncertain.read()?.status).toBe("reconcile_required");
	await expect(uncertain.execute((input) => input)).rejects.toMatchObject({
		name: "MutationAlreadyAttemptedError",
	});
	await mobile.load();
	expect(mobile.read().section).toEqual(await readWeb());
	expect(mobile.read().form.unitSystem).toBe("imperial");
	const finalSection = await readWeb();
	expect(finalSection.status === "available" && finalSection.data.version).toBe(4);
	expect(
		preferencesSectionSchema.parse(
			await (await request("/api/preferences", "GET", undefined, otherCookie)).json(),
		).status,
	).toBe("no_data");
	webScope.clear();
	nativeScope.clear();
	await expect(readWeb()).rejects.toMatchObject({ name: "AccountScopeChangedError" });
	expect(() => mobile.read()).toThrow("account session changed");
});

it("rejects unsupported capabilities, ownership injection and invalid timezones without mutating", async () => {
	expect(migration).not.toBeNull();
	const cookie = await login();
	for (const input of [
		{ expectedVersion: 0, timezone: "+07:00" },
		{ expectedVersion: 0, notificationsEnabled: true },
		{ expectedVersion: 0, theme: "dark", userId: "other" },
		{ expectedVersion: 0 },
	]) {
		expect((await request("/api/preferences", "PATCH", input, cookie)).status).toBe(400);
	}
	expect(
		(await (await request("/api/preferences", "GET", undefined, cookie)).json<{ status: string }>())
			.status,
	).toBe("no_data");
});

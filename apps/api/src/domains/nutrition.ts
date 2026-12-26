import { Hono } from "hono";
import {
	deleteMealLogSchema,
	mealLogCreateSchema,
	mealListQuerySchema,
	mealLogUpdateSchema,
} from "../../../../packages/contracts/src/index";
import { preferenceValuesSchema } from "../../../../packages/contracts/src/preferences";
import type { AuthEnv } from "../auth/config";
import { createAuth } from "../auth/config";
import { ApplicationHttpError } from "../http/errors";
import { createNutritionRepository } from "./nutrition-repository";

type PreferenceRow = { values_json: string };

async function verifiedUser(c: { env: AuthEnv; req: { url: string; raw: Request } }) {
	const session = await createAuth(c.env, c.req.url).api.getSession({ headers: c.req.raw.headers });
	if (!session || !session.user.emailVerified) {
		throw new ApplicationHttpError("UNAUTHORIZED");
	}
	return session.user.id;
}

function reportingDate(consumedAt: string, timezone: string) {
	const parts = new Intl.DateTimeFormat("en-CA", {
		timeZone: timezone,
		year: "numeric",
		month: "2-digit",
		day: "2-digit",
	}).formatToParts(new Date(consumedAt));
	const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
	return `${values.year}-${values.month}-${values.day}`;
}

async function authoritativeTimezone(c: { env: AuthEnv }, userId: string) {
	const row = await c.env.DB.prepare("SELECT values_json FROM user_preferences WHERE user_id = ?")
		.bind(userId)
		.first<PreferenceRow>();
	if (!row) {
		throw new ApplicationHttpError("SERVICE_UNAVAILABLE");
	}
	try {
		const timezone = preferenceValuesSchema.parse(JSON.parse(row.values_json)).timezone;
		if (!timezone) {
			throw new Error("missing timezone");
		}
		new Intl.DateTimeFormat("en-CA", { timeZone: timezone }).format();
		return timezone;
	} catch {
		throw new ApplicationHttpError("SERVICE_UNAVAILABLE");
	}
}

export function createNutritionRoutes() {
	const app = new Hono<{ Bindings: AuthEnv }>();

	app.get("/meals/logs", async (c) => {
		const userId = await verifiedUser(c);
		if (c.req.query("timezone") !== undefined) {
			throw new ApplicationHttpError("INVALID_INPUT");
		}
		const query = mealListQuerySchema.safeParse({
			mealType: c.req.query("mealType") || undefined,
			from: c.req.query("from") || undefined,
			to: c.req.query("to") || undefined,
		});
		if (!query.success) {
			throw new ApplicationHttpError("VALIDATION_FAILED");
		}
		const timezone = await authoritativeTimezone(c, userId);
		const from = query.data.from ? Date.parse(query.data.from) : undefined;
		const to = query.data.to ? Date.parse(query.data.to) : undefined;
		const records = await createNutritionRepository(c.env.DB, userId).list();
		const filtered = records
			.filter((record) => !query.data.mealType || record.mealType === query.data.mealType)
			.filter((record) => from === undefined || Date.parse(record.consumedAt) >= from)
			.filter((record) => to === undefined || Date.parse(record.consumedAt) < to)
			.map((record) => ({ ...record, reportingDate: reportingDate(record.consumedAt, timezone) }))
			.sort(
				(a, b) => Date.parse(a.consumedAt) - Date.parse(b.consumedAt) || a.id.localeCompare(b.id),
			);
		return c.json({ records: filtered });
	});

	app.post("/meals/logs", async (c) => {
		const userId = await verifiedUser(c);
		const parsed = mealLogCreateSchema.safeParse(await c.req.json().catch(() => null));
		if (!parsed.success) {
			throw new ApplicationHttpError("VALIDATION_FAILED");
		}
		return c.json(await createNutritionRepository(c.env.DB, userId).create(parsed.data), 201);
	});

	app.patch("/meals/logs/:id", async (c) => {
		const userId = await verifiedUser(c);
		const body = await c.req.json().catch(() => null);
		const parsed = mealLogUpdateSchema.safeParse({
			...(body && typeof body === "object" ? body : null),
			id: c.req.param("id"),
		});
		if (!parsed.success) {
			throw new ApplicationHttpError("VALIDATION_FAILED");
		}
		return c.json(await createNutritionRepository(c.env.DB, userId).update(parsed.data));
	});

	app.delete("/meals/logs/:id", async (c) => {
		const userId = await verifiedUser(c);
		const parsed = deleteMealLogSchema.safeParse(await c.req.json().catch(() => null));
		if (!parsed.success) {
			throw new ApplicationHttpError("VALIDATION_FAILED");
		}
		await createNutritionRepository(c.env.DB, userId).delete(
			c.req.param("id"),
			parsed.data.expectedVersion,
		);
		return c.body(null, 204);
	});

	return app;
}

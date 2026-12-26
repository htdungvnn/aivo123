import { Hono } from "hono";
import {
	createTrackingRecordSchema,
	deleteTrackingRecordSchema,
	trackingListQuerySchema,
	updateTrackingRecordSchema,
} from "../../../../packages/contracts/src/index";
import { preferenceValuesSchema } from "../../../../packages/contracts/src/preferences";
import type { AuthEnv } from "../auth/config";
import { createAuth } from "../auth/config";
import { ApplicationHttpError } from "../http/errors";
import { createTrackingRepository } from "./tracking-repository";

type PreferenceRow = { values_json: string };

async function verifiedUser(c: { env: AuthEnv; req: { url: string; raw: Request } }) {
	const session = await createAuth(c.env, c.req.url).api.getSession({
		headers: c.req.raw.headers,
	});
	if (!session || !session.user.emailVerified) {
		throw new ApplicationHttpError("UNAUTHORIZED");
	}
	return session.user.id;
}

function parseBody(value: unknown) {
	const parsed = createTrackingRecordSchema.safeParse(value);
	if (!parsed.success) {
		throw new ApplicationHttpError("VALIDATION_FAILED");
	}
	return parsed.data;
}

function reportingDate(occurredAt: string, timezone: string): string {
	const parts = new Intl.DateTimeFormat("en-CA", {
		timeZone: timezone,
		year: "numeric",
		month: "2-digit",
		day: "2-digit",
	}).formatToParts(new Date(occurredAt));
	const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
	return `${values.year}-${values.month}-${values.day}`;
}

async function authoritativeTimezone(c: { env: AuthEnv }, userId: string): Promise<string> {
	const row = await c.env.DB.prepare("SELECT values_json FROM user_preferences WHERE user_id = ?")
		.bind(userId)
		.first<PreferenceRow>();
	if (!row) {
		throw new ApplicationHttpError("SERVICE_UNAVAILABLE");
	}
	try {
		const timezone = preferenceValuesSchema.parse(JSON.parse(row.values_json)).timezone;
		if (!timezone) {
			throw new Error("invalid timezone");
		}
		new Intl.DateTimeFormat("en-CA", { timeZone: timezone }).format();
		return timezone;
	} catch {
		throw new ApplicationHttpError("SERVICE_UNAVAILABLE");
	}
}

export function createTrackingRoutes() {
	const app = new Hono<{ Bindings: AuthEnv }>();

	app.get("/tracking", async (c) => {
		const userId = await verifiedUser(c);
		if (c.req.query("timezone") !== undefined) {
			throw new ApplicationHttpError("INVALID_INPUT");
		}
		const query = trackingListQuerySchema.safeParse({
			kind: c.req.query("kind") || undefined,
			from: c.req.query("from") || undefined,
			to: c.req.query("to") || undefined,
		});
		if (!query.success) {
			throw new ApplicationHttpError("VALIDATION_FAILED");
		}
		const timezone = await authoritativeTimezone(c, userId);
		const records = await createTrackingRepository(c.env.DB, userId).list();
		const from = query.data.from ? Date.parse(query.data.from) : undefined;
		const to = query.data.to ? Date.parse(query.data.to) : undefined;
		const filtered = records
			.filter((record) => !query.data.kind || record.kind === query.data.kind)
			.filter((record) => from === undefined || Date.parse(record.occurredAt) >= from)
			.filter((record) => to === undefined || Date.parse(record.occurredAt) < to)
			.map((record) => ({ ...record, reportingDate: reportingDate(record.occurredAt, timezone) }))
			.sort(
				(a, b) =>
					a.reportingDate.localeCompare(b.reportingDate) ||
					Date.parse(a.occurredAt) - Date.parse(b.occurredAt) ||
					a.id.localeCompare(b.id),
			);
		return c.json({ records: filtered });
	});

	const create = (path: string, kind: "water" | "sleep" | "check_in") => {
		app.post(path, async (c) => {
			const userId = await verifiedUser(c);
			const body = await c.req.json().catch(() => null);
			const input = parseBody({ ...(body && typeof body === "object" ? body : null), kind });
			const record = await createTrackingRepository(c.env.DB, userId).create(input);
			return c.json(record, 201);
		});
	};
	create("/tracking/water", "water");
	create("/tracking/sleep", "sleep");
	create("/tracking/check-ins", "check_in");

	app.patch("/tracking/:id", async (c) => {
		const userId = await verifiedUser(c);
		const body = await c.req.json().catch(() => null);
		const parsed = updateTrackingRecordSchema.safeParse({
			...(body && typeof body === "object" ? body : null),
			id: c.req.param("id"),
		});
		if (!parsed.success) {
			throw new ApplicationHttpError("VALIDATION_FAILED");
		}
		const record = await createTrackingRepository(c.env.DB, userId).update(parsed.data);
		return c.json(record);
	});

	app.delete("/tracking/:id", async (c) => {
		const userId = await verifiedUser(c);
		const body = await c.req.json().catch(() => null);
		const parsed = deleteTrackingRecordSchema.safeParse(body);
		if (!parsed.success) {
			throw new ApplicationHttpError("VALIDATION_FAILED");
		}
		await createTrackingRepository(c.env.DB, userId).delete(
			c.req.param("id"),
			parsed.data.expectedVersion,
		);
		return c.body(null, 204);
	});

	return app;
}

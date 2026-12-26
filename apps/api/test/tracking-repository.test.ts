import { env } from "cloudflare:workers";
import { beforeEach, expect, it } from "vite-plus/test";
import authMigration from "../migrations/0001_auth.sql?raw";
import trackingMigration from "../migrations/0005_tracking.sql?raw";
import { createTrackingRepository } from "../src/domains/tracking-repository";
import type { TrackingRepository } from "../src/domains/tracking-repository";

const userId = "tracking-user-1";
const otherUserId = "tracking-user-2";
const db = env.DB;

async function apply(migration: string) {
	for (const sql of migration
		.split(";")
		.map((value) => value.trim())
		.filter(Boolean)) {
		await db.prepare(sql).run();
	}
}

async function seedUsers() {
	for (const id of [userId, otherUserId]) {
		await db
			.prepare(
				'INSERT OR IGNORE INTO "user" (id, name, email, emailVerified, createdAt, updatedAt) VALUES (?, ?, ?, 1, ?, ?)',
			)
			.bind(id, id, `${id}@example.com`, Date.now(), Date.now())
			.run();
	}
}

function repository(owner = userId): TrackingRepository {
	return createTrackingRepository(db, owner);
}

beforeEach(async () => {
	await apply(authMigration);
	await apply(trackingMigration);
	await db.prepare("DELETE FROM tracking_record_revisions").run();
	await db.prepare("DELETE FROM tracking_records").run();
	await db.prepare("DELETE FROM tracking_mutation_locks").run();
	await seedUsers();
});

it("creates owner-scoped water, sleep and check-in records at version one", async () => {
	const owner = repository();
	const water = await owner.create({
		kind: "water",
		amountMl: 0,
		note: null,
		occurredAt: "2026-12-27T08:00:00Z",
	});
	const sleep = await owner.create({
		kind: "sleep",
		startAt: "2026-12-26T22:00:00Z",
		endAt: "2026-12-27T06:00:00Z",
		note: null,
	});
	const checkIn = await owner.create({
		kind: "check_in",
		checkInKey: "morning",
		note: null,
		occurredAt: "2026-12-27T09:00:00Z",
	});

	expect(water.version).toBe(1);
	expect(water.kind).toBe("water");
	if (water.kind === "water") {
		expect(water.amountMl).toBe(0);
	}
	expect(sleep.occurredAt).toBe("2026-12-27T06:00:00Z");
	expect(checkIn.version).toBe(1);
	expect((await owner.list()).map((record) => record.id)).toEqual(
		[water, sleep, checkIn]
			.sort((a, b) => a.occurredAt.localeCompare(b.occurredAt) || a.id.localeCompare(b.id))
			.map((record) => record.id),
	);
});

it("appends correction snapshots and preserves them through soft delete", async () => {
	const owner = repository();
	const created = await owner.create({
		kind: "water",
		amountMl: 100,
		note: null,
		occurredAt: "2026-12-27T08:00:00Z",
	});
	const updated = await owner.update({
		id: created.id,
		expectedVersion: 1,
		kind: "water",
		amountMl: 200,
		note: "corrected",
		occurredAt: created.occurredAt,
	});
	await owner.update({
		id: created.id,
		expectedVersion: 2,
		kind: "water",
		amountMl: 300,
		note: "corrected twice",
		occurredAt: created.occurredAt,
	});
	await owner.delete(created.id, 3);

	const revisions = await owner.listRevisions(created.id);
	expect(updated.version).toBe(2);
	expect(revisions.map((revision) => revision.sourceVersion)).toEqual([1, 2, 3]);
	expect(revisions.map((revision) => revision.snapshot.kind)).toEqual(["water", "water", "water"]);
	expect(revisions.every((revision) => revision.snapshot.kind === "water")).toBe(true);
	expect(
		revisions.map((revision) => {
			if (revision.snapshot.kind !== "water") {
				throw new Error("Expected water revision");
			}
			return revision.snapshot.amountMl;
		}),
	).toEqual([100, 200, 300]);
	expect(revisions.map((revision) => revision.operation)).toEqual(["update", "update", "delete"]);
	expect((await owner.list()).find((record) => record.id === created.id)).toBeUndefined();
	expect((await owner.get(created.id)).deletedAt).not.toBeNull();
});

it("rejects stale and tombstoned mutations without adding revisions", async () => {
	const owner = repository();
	const created = await owner.create({
		kind: "water",
		amountMl: 100,
		note: null,
		occurredAt: "2026-12-27T08:00:00Z",
	});
	await expect(
		owner.update({
			id: created.id,
			expectedVersion: 0,
			kind: "water",
			amountMl: 200,
			note: null,
			occurredAt: created.occurredAt,
		}),
	).rejects.toMatchObject({ code: "VERSION_CONFLICT" });
	expect((await owner.listRevisions(created.id)).length).toBe(0);
	await owner.delete(created.id, 1);
	await expect(owner.delete(created.id, 1)).rejects.toMatchObject({ code: "VERSION_CONFLICT" });
	expect((await owner.listRevisions(created.id)).length).toBe(1);
});

it("rejects true sleep overlap while allowing touching intervals", async () => {
	const owner = repository();
	const first = await owner.create({
		kind: "sleep",
		startAt: "2026-12-26T22:00:00Z",
		endAt: "2026-12-27T06:00:00Z",
		note: null,
	});
	const touching = await owner.create({
		kind: "sleep",
		startAt: "2026-12-27T06:00:00Z",
		endAt: "2026-12-27T07:00:00Z",
		note: null,
	});
	expect(touching.version).toBe(1);
	await expect(
		owner.create({
			kind: "sleep",
			startAt: "2026-12-27T05:00:00Z",
			endAt: "2026-12-27T08:00:00Z",
			note: null,
		}),
	).rejects.toMatchObject({ code: "TRACKING_INTERVAL_CONFLICT" });
	expect((await owner.list()).map((record) => record.id)).toContain(first.id);
	expect((await owner.list()).length).toBe(2);
	expect((await owner.listRevisions(first.id)).length).toBe(0);
});
it("rejects sleep update overlap without changing the record or revisions", async () => {
	const owner = repository();
	const first = await owner.create({
		kind: "sleep",
		startAt: "2026-12-26T22:00:00Z",
		endAt: "2026-12-27T06:00:00Z",
		note: null,
	});
	const second = await owner.create({
		kind: "sleep",
		startAt: "2026-12-27T07:00:00Z",
		endAt: "2026-12-27T08:00:00Z",
		note: null,
	});
	await expect(
		owner.update({
			id: second.id,
			expectedVersion: 1,
			kind: "sleep",
			startAt: "2026-12-27T05:00:00Z",
			endAt: "2026-12-27T08:00:00Z",
			note: null,
		}),
	).rejects.toMatchObject({ code: "TRACKING_INTERVAL_CONFLICT" });
	expect((await owner.get(second.id)).version).toBe(1);
	expect((await owner.listRevisions(second.id)).length).toBe(0);
	expect((await owner.get(first.id)).version).toBe(1);
});
it("rejects stale sleep updates as version conflicts", async () => {
	const owner = repository();
	const created = await owner.create({
		kind: "sleep",
		startAt: "2026-12-26T22:00:00Z",
		endAt: "2026-12-27T06:00:00Z",
		note: null,
	});
	await owner.update({
		id: created.id,
		expectedVersion: 1,
		kind: "sleep",
		startAt: "2026-12-26T22:00:00Z",
		endAt: "2026-12-27T06:30:00Z",
		note: null,
	});
	await expect(
		owner.update({
			id: created.id,
			expectedVersion: 1,
			kind: "sleep",
			startAt: "2026-12-26T22:00:00Z",
			endAt: "2026-12-27T07:00:00Z",
			note: null,
		}),
	).rejects.toMatchObject({ code: "VERSION_CONFLICT" });
});
it("does not expose or mutate another owner's records", async () => {
	const first = await repository().create({
		kind: "water",
		amountMl: 100,
		note: null,
		occurredAt: "2026-12-27T08:00:00Z",
	});
	expect((await repository(otherUserId).list()).length).toBe(0);
	await expect(
		repository(otherUserId).update({
			id: first.id,
			expectedVersion: 1,
			kind: "water",
			amountMl: 200,
			note: null,
			occurredAt: first.occurredAt,
		}),
	).rejects.toMatchObject({ code: "NOT_FOUND" });
	await expect(repository(otherUserId).listRevisions(first.id)).rejects.toMatchObject({
		code: "NOT_FOUND",
	});
});

import { env } from "cloudflare:workers";
import { beforeEach, expect, it } from "vite-plus/test";
import authMigration from "../migrations/0001_auth.sql?raw";
import nutritionMigration from "../migrations/0006_nutrition.sql?raw";
import { createNutritionRepository } from "../src/domains/nutrition-repository";
import type { NutritionRepository } from "../src/domains/nutrition-repository";

const userId = "nutrition-user-1";
const otherUserId = "nutrition-user-2";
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

function repository(owner = userId): NutritionRepository {
	return createNutritionRepository(db, owner);
}

const item = {
	name: "Rice",
	portionGrams: null,
	servingDescription: null,
	nutrients: { caloriesKcal: 0, proteinG: null, carbsG: 12, fatG: null },
	provenance: "user_entered" as const,
};

beforeEach(async () => {
	await apply(authMigration);
	await apply(nutritionMigration);
	await db.prepare("DELETE FROM meal_log_revisions").run();
	await db.prepare("DELETE FROM meal_food_items").run();
	await db.prepare("DELETE FROM meal_logs").run();
	await seedUsers();
});

it("creates version-one meals and preserves item order, nulls, and zero", async () => {
	const meal = await repository().create({
		consumedAt: "2026-12-27T08:00:00.10Z",
		mealType: "breakfast",
		items: [
			item,
			{
				...item,
				name: "Egg",
				portionGrams: 50,
				nutrients: { ...item.nutrients, caloriesKcal: null },
			},
		],
		source: "manual",
	});
	expect(meal.version).toBe(1);
	expect(meal.items.map((value) => value.name)).toEqual(["Rice", "Egg"]);
	expect(meal.items[0]?.nutrients.caloriesKcal).toBe(0);
	expect(meal.items[0]?.nutrients.proteinG).toBeNull();
	expect(meal.items[1]?.portionGrams).toBe(50);
});

it("isolates owners and rejects cross-owner mutations without revisions", async () => {
	const meal = await repository().create({
		consumedAt: "2026-12-27T08:00:00Z",
		mealType: "lunch",
		items: [item],
		source: "manual",
	});
	expect(await repository(otherUserId).list()).toEqual([]);
	await expect(
		repository(otherUserId).update({ ...meal, id: meal.id, expectedVersion: 1 }),
	).rejects.toMatchObject({ code: "NOT_FOUND" });
	await expect(repository(otherUserId).delete(meal.id, 1)).rejects.toMatchObject({
		code: "NOT_FOUND",
	});
	expect(await repository().listRevisions(meal.id)).toEqual([]);
});

it("atomically replaces items and appends a complete previous snapshot", async () => {
	const created = await repository().create({
		consumedAt: "2026-12-27T08:00:00Z",
		mealType: "breakfast",
		items: [item, { ...item, name: "Fruit" }],
		source: "manual",
	});
	const updated = await repository().update({
		id: created.id,
		expectedVersion: 1,
		consumedAt: "2026-12-27T09:00:00Z",
		mealType: "snack",
		items: [{ ...item, name: "Yogurt" }],
		source: "manual",
	});
	expect(updated.version).toBe(2);
	expect(updated.items.map((value) => value.name)).toEqual(["Yogurt"]);
	const revisions = await repository().listRevisions(created.id);
	expect(revisions).toHaveLength(1);
	expect(revisions[0]?.snapshot).toMatchObject({
		items: [{ name: "Rice" }, { name: "Fruit" }],
	});
});

it("serializes concurrent updates without duplicate revisions or item replacement", async () => {
	const owner = repository();
	const meal = await owner.create({
		consumedAt: "2026-12-27T08:00:00Z",
		mealType: "breakfast",
		items: [item],
		source: "manual",
	});
	const results = await Promise.allSettled([
		owner.update({
			id: meal.id,
			expectedVersion: 1,
			consumedAt: meal.consumedAt,
			mealType: "lunch",
			items: [{ ...item, name: "First" }],
			source: "manual",
		}),
		owner.update({
			id: meal.id,
			expectedVersion: 1,
			consumedAt: meal.consumedAt,
			mealType: "dinner",
			items: [{ ...item, name: "Second" }],
			source: "manual",
		}),
	]);
	expect(results.filter((result) => result.status === "fulfilled")).toHaveLength(1);
	expect(results.filter((result) => result.status === "rejected")).toHaveLength(1);
	expect(await owner.listRevisions(meal.id)).toHaveLength(1);
	expect((await owner.get(meal.id)).version).toBe(2);
});

it("serializes concurrent deletes without duplicate revisions", async () => {
	const owner = repository();
	const meal = await owner.create({
		consumedAt: "2026-12-27T08:00:00Z",
		mealType: "breakfast",
		items: [item],
		source: "manual",
	});
	const results = await Promise.allSettled([owner.delete(meal.id, 1), owner.delete(meal.id, 1)]);
	expect(results.filter((result) => result.status === "fulfilled")).toHaveLength(1);
	expect(results.filter((result) => result.status === "rejected")).toHaveLength(1);
	expect(await owner.listRevisions(meal.id)).toHaveLength(1);
	expect((await owner.get(meal.id)).version).toBe(2);
});

it("rejects stale and tombstoned mutations without changing revisions", async () => {
	const meal = await repository().create({
		consumedAt: "2026-12-27T08:00:00Z",
		mealType: "dinner",
		items: [item],
		source: "manual",
	});
	await expect(
		repository().update({ ...meal, id: meal.id, expectedVersion: 0 }),
	).rejects.toMatchObject({ code: "VERSION_CONFLICT" });
	expect(await repository().listRevisions(meal.id)).toEqual([]);
	await repository().delete(meal.id, 1);
	expect(await repository().list()).toEqual([]);
	expect((await repository().get(meal.id)).version).toBe(2);
	await expect(repository().delete(meal.id, 2)).rejects.toMatchObject({ code: "VERSION_CONFLICT" });
	expect(await repository().listRevisions(meal.id)).toHaveLength(1);
});

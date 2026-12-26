import {
	mealFoodItemResponseSchema,
	mealLogResponseSchema,
} from "../../../../packages/contracts/src/index";
import type {
	MealLogCreate,
	MealLogResponse,
	MealLogUpdate,
} from "../../../../packages/contracts/src/index";
import { ApplicationHttpError } from "../http/errors";

type MealRow = {
	id: string;
	user_id: string;
	consumed_at: string;
	recorded_at: string;
	created_at: string;
	updated_at: string;
	meal_type: MealLogResponse["mealType"];
	source: "manual";
	version: number;
	correction_json: string | null;
	deleted_at: string | null;
};

type ItemRow = {
	id: string;
	meal_id: string;
	user_id: string;
	item_order: number;
	name: string;
	portion_grams: number | null;
	serving_description: string | null;
	calories_kcal: number | null;
	protein_g: number | null;
	carbs_g: number | null;
	fat_g: number | null;
	provenance: "user_entered";
};

type RevisionRow = {
	id: string;
	meal_id: string;
	user_id: string;
	operation: "update" | "delete";
	source_version: number;
	resulting_version: number;
	snapshot_json: string;
	corrected_at: string;
	reason: string | null;
};

function now() {
	return new Date().toISOString();
}
function id() {
	return crypto.randomUUID();
}
function parseJson(value: string): MealLogResponse {
	const parsed: unknown = JSON.parse(value);
	return mealLogResponseSchema.parse(parsed);
}
function correction(value: string | null): MealLogResponse["correction"] {
	if (value === null) {
		return null;
	}
	const parsed: unknown = JSON.parse(value);
	return mealLogResponseSchema.shape.correction.parse(parsed);
}

export type NutritionRepository = ReturnType<typeof createNutritionRepository>;

export function createNutritionRepository(db: D1Database, userId: string) {
	async function readItems(mealId: string): Promise<MealLogResponse["items"]> {
		const result = await db
			.prepare(
				"SELECT * FROM meal_food_items WHERE user_id = ? AND meal_id = ? ORDER BY item_order ASC",
			)
			.bind(userId, mealId)
			.all<ItemRow>();
		return result.results.map((row) =>
			mealFoodItemResponseSchema.parse({
				id: row.id,
				name: row.name,
				portionGrams: row.portion_grams,
				servingDescription: row.serving_description,
				nutrients: {
					caloriesKcal: row.calories_kcal,
					proteinG: row.protein_g,
					carbsG: row.carbs_g,
					fatG: row.fat_g,
				},
				provenance: row.provenance,
			}),
		);
	}

	async function readMeal(row: MealRow): Promise<MealLogResponse> {
		return mealLogResponseSchema.parse({
			id: row.id,
			consumedAt: row.consumed_at,
			recordedAt: row.recorded_at,
			createdAt: row.created_at,
			updatedAt: row.updated_at,
			mealType: row.meal_type,
			source: row.source,
			items: await readItems(row.id),
			version: row.version,
			correction: correction(row.correction_json),
		});
	}

	async function get(idValue: string) {
		const row = await db
			.prepare("SELECT * FROM meal_logs WHERE user_id = ? AND id = ?")
			.bind(userId, idValue)
			.first<MealRow>();
		if (!row) {
			throw new ApplicationHttpError("NOT_FOUND");
		}
		return readMeal(row);
	}

	function itemStatements(mealId: string, input: MealLogCreate | MealLogUpdate, version?: number) {
		return input.items.map((item, itemOrder) =>
			db
				.prepare(
					version === undefined
						? `INSERT INTO meal_food_items
							(id, meal_id, user_id, item_order, name, portion_grams, serving_description,
							 calories_kcal, protein_g, carbs_g, fat_g, provenance)
							VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'user_entered')`
						: `INSERT INTO meal_food_items
							(id, meal_id, user_id, item_order, name, portion_grams, serving_description,
							 calories_kcal, protein_g, carbs_g, fat_g, provenance)
							SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'user_entered'
							WHERE EXISTS (SELECT 1 FROM meal_logs WHERE user_id = ? AND id = ? AND version = ? AND deleted_at IS NULL)`,
				)
				.bind(
					id(),
					mealId,
					userId,
					itemOrder,
					item.name,
					item.portionGrams,
					item.servingDescription ?? null,
					item.nutrients.caloriesKcal,
					item.nutrients.proteinG,
					item.nutrients.carbsG,
					item.nutrients.fatG,
					...(version === undefined ? [] : [userId, mealId, version]),
				),
		);
	}

	async function create(input: MealLogCreate) {
		const mealId = id();
		const timestamp = now();
		await db.batch([
			db
				.prepare(
					`INSERT INTO meal_logs
					(id, user_id, consumed_at, recorded_at, created_at, updated_at, meal_type, source, version, correction_json)
					VALUES (?, ?, ?, ?, ?, ?, ?, 'manual', 1, NULL)`,
				)
				.bind(mealId, userId, input.consumedAt, timestamp, timestamp, timestamp, input.mealType),
			...itemStatements(mealId, input),
		]);
		return get(mealId);
	}

	async function list() {
		const result = await db
			.prepare(
				"SELECT * FROM meal_logs WHERE user_id = ? AND deleted_at IS NULL ORDER BY consumed_at ASC, id ASC",
			)
			.bind(userId)
			.all<MealRow>();
		return Promise.all(result.results.map(readMeal));
	}

	async function update(input: MealLogUpdate) {
		const current = await db
			.prepare(
				"SELECT * FROM meal_logs WHERE user_id = ? AND id = ? AND deleted_at IS NULL AND version = ?",
			)
			.bind(userId, input.id, input.expectedVersion)
			.first<MealRow>();
		if (!current) {
			const exists = await db
				.prepare("SELECT id FROM meal_logs WHERE user_id = ? AND id = ?")
				.bind(userId, input.id)
				.first();
			throw new ApplicationHttpError(exists ? "VERSION_CONFLICT" : "NOT_FOUND");
		}
		const timestamp = now();
		const nextVersion = input.expectedVersion + 1;
		const revisionId = id();
		const previous = await readMeal(current);
		const results = await db.batch([
			db
				.prepare(
					"UPDATE meal_logs SET consumed_at = ?, updated_at = ?, meal_type = ?, version = ?, correction_json = ? WHERE user_id = ? AND id = ? AND version = ? AND deleted_at IS NULL",
				)
				.bind(
					input.consumedAt,
					timestamp,
					input.mealType,
					nextVersion,
					JSON.stringify({ correctedAt: timestamp, reason: null }),
					userId,
					input.id,
					input.expectedVersion,
				),
			db
				.prepare(
					`INSERT INTO meal_log_revisions
					(id, meal_id, user_id, operation, source_version, resulting_version, snapshot_json, corrected_at, reason)
					SELECT ?, ?, ?, 'update', ?, ?, ?, ?, NULL
					WHERE EXISTS (SELECT 1 FROM meal_logs WHERE user_id = ? AND id = ? AND version = ? AND deleted_at IS NULL)`,
				)
				.bind(
					revisionId,
					input.id,
					userId,
					input.expectedVersion,
					nextVersion,
					JSON.stringify(previous),
					timestamp,
					userId,
					input.id,
					nextVersion,
				),
			db
				.prepare(
					"DELETE FROM meal_food_items WHERE user_id = ? AND meal_id = ? AND EXISTS (SELECT 1 FROM meal_logs WHERE user_id = ? AND id = ? AND version = ? AND deleted_at IS NULL)",
				)
				.bind(userId, input.id, userId, input.id, nextVersion),
			...itemStatements(input.id, input, nextVersion),
		]);
		if (results[0]?.meta.changes !== 1) {
			throw new ApplicationHttpError("VERSION_CONFLICT");
		}
		return get(input.id);
	}

	async function deleteRecord(idValue: string, expectedVersion: number) {
		const current = await db
			.prepare(
				"SELECT * FROM meal_logs WHERE user_id = ? AND id = ? AND deleted_at IS NULL AND version = ?",
			)
			.bind(userId, idValue, expectedVersion)
			.first<MealRow>();
		if (!current) {
			const exists = await db
				.prepare("SELECT id FROM meal_logs WHERE user_id = ? AND id = ?")
				.bind(userId, idValue)
				.first();
			throw new ApplicationHttpError(exists ? "VERSION_CONFLICT" : "NOT_FOUND");
		}
		const timestamp = now();
		const previous = await readMeal(current);
		const results = await db.batch([
			db
				.prepare(
					"UPDATE meal_logs SET deleted_at = ?, updated_at = ?, version = ?, correction_json = ? WHERE user_id = ? AND id = ? AND version = ? AND deleted_at IS NULL",
				)
				.bind(
					timestamp,
					timestamp,
					expectedVersion + 1,
					JSON.stringify({ correctedAt: timestamp, reason: null }),
					userId,
					idValue,
					expectedVersion,
				),
			db
				.prepare(
					"INSERT INTO meal_log_revisions (id, meal_id, user_id, operation, source_version, resulting_version, snapshot_json, corrected_at, reason) SELECT ?, ?, ?, 'delete', ?, ?, ?, ?, NULL WHERE EXISTS (SELECT 1 FROM meal_logs WHERE user_id = ? AND id = ? AND version = ? AND deleted_at IS NOT NULL)",
				)
				.bind(
					id(),
					idValue,
					userId,
					expectedVersion,
					expectedVersion + 1,
					JSON.stringify(previous),
					timestamp,
					userId,
					idValue,
					expectedVersion + 1,
				),
		]);
		if (results[0]?.meta.changes !== 1) {
			throw new ApplicationHttpError("VERSION_CONFLICT");
		}
		return get(idValue);
	}

	async function listRevisions(mealId: string) {
		const result = await db
			.prepare(
				"SELECT * FROM meal_log_revisions WHERE user_id = ? AND meal_id = ? ORDER BY source_version ASC",
			)
			.bind(userId, mealId)
			.all<RevisionRow>();
		if (result.results.length === 0) {
			const exists = await db
				.prepare("SELECT id FROM meal_logs WHERE user_id = ? AND id = ?")
				.bind(userId, mealId)
				.first();
			if (!exists) {
				throw new ApplicationHttpError("NOT_FOUND");
			}
		}
		return result.results.map((row) => ({ ...row, snapshot: parseJson(row.snapshot_json) }));
	}

	return { create, get, list, update, delete: deleteRecord, listRevisions };
}

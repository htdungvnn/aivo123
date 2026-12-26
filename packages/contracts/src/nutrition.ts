import { z } from "zod";

const utcInstantSchema = z.iso.datetime().refine(
	(value) => value.endsWith("Z"),
	"Timestamp must be a UTC instant",
);

export const mealTypeSchema = z.enum(["breakfast", "lunch", "dinner", "snack", "other"]);
export const mealSourceSchema = z.literal("manual");
export const mealItemProvenanceSchema = z.literal("user_entered");

export const nutrientsSchema = z
	.object({
		caloriesKcal: z.number().finite().nullable(),
		proteinG: z.number().finite().nullable(),
		carbsG: z.number().finite().nullable(),
		fatG: z.number().finite().nullable(),
	})
	.strict();

export const mealFoodItemCreateSchema = z
	.object({
		name: z.string().min(1),
		portionGrams: z.number().finite().nullable(),
		servingDescription: z.string().nullable().optional(),
		nutrients: nutrientsSchema,
		provenance: mealItemProvenanceSchema,
	})
	.strict();

export const mealLogCreateSchema = z
	.object({
		consumedAt: utcInstantSchema,
		mealType: mealTypeSchema,
		items: z.array(mealFoodItemCreateSchema).min(1),
		source: mealSourceSchema,
	})
	.strict();

const mealServerFields = {
	id: z.string().min(1),
	consumedAt: utcInstantSchema,
	recordedAt: utcInstantSchema,
	createdAt: utcInstantSchema,
	updatedAt: utcInstantSchema,
	mealType: mealTypeSchema,
	source: mealSourceSchema,
	version: z.int().positive(),
	correction: z
		.object({ correctedAt: utcInstantSchema, reason: z.string().nullable() })
		.strict()
		.nullable(),
};

export const mealFoodItemResponseSchema = mealFoodItemCreateSchema.extend({
	id: z.string().min(1),
});

export const mealLogResponseSchema = z
	.object({
		...mealServerFields,
		items: z.array(mealFoodItemResponseSchema).min(1),
	})
	.strict();

export const mealLogUpdateSchema = mealLogCreateSchema
	.extend({
		id: z.string().min(1),
		expectedVersion: z.int().nonnegative(),
	})
	.strict();

export const mealListQuerySchema = z
	.object({
		mealType: mealTypeSchema.optional(),
		from: utcInstantSchema.optional(),
		to: utcInstantSchema.optional(),
	})
	.strict();

export const deleteMealLogSchema = z
	.object({ expectedVersion: z.int().nonnegative() })
	.strict();

export type MealType = z.infer<typeof mealTypeSchema>;
export type MealSource = z.infer<typeof mealSourceSchema>;
export type MealItemProvenance = z.infer<typeof mealItemProvenanceSchema>;
export type Nutrients = z.infer<typeof nutrientsSchema>;
export type MealFoodItemCreate = z.infer<typeof mealFoodItemCreateSchema>;
export type MealFoodItemResponse = z.infer<typeof mealFoodItemResponseSchema>;
export type MealLogCreate = z.infer<typeof mealLogCreateSchema>;
export type MealLogUpdate = z.infer<typeof mealLogUpdateSchema>;
export type MealLogResponse = z.infer<typeof mealLogResponseSchema>;
export type MealListQuery = z.infer<typeof mealListQuerySchema>;

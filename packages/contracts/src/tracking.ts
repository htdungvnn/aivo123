import { z } from "zod";

const trackingUtcInstantSchema = z.iso.datetime().refine(
  (value) => value.endsWith("Z"),
  "Tracking timestamps must be UTC instants",
);

const nullableNoteSchema = z.string().nullable().optional();

export const trackingRecordKindSchema = z.enum(["water", "sleep", "check_in"]);
export const trackingSourceSchema = z.enum(["manual"]);

export const trackingCorrectionSchema = z.object({
  correctedAt: trackingUtcInstantSchema,
  reason: z.string().nullable(),
}).strict();

export const waterActualSchema = z.object({
  kind: z.literal("water"),
  amountMl: z.number().gte(0),
  note: nullableNoteSchema,
  occurredAt: trackingUtcInstantSchema,
}).strict();

export const sleepActualSchema = z.object({
  kind: z.literal("sleep"),
  startAt: trackingUtcInstantSchema,
  endAt: trackingUtcInstantSchema,
  note: nullableNoteSchema,
}).strict().refine(
  (value) => Date.parse(value.startAt) < Date.parse(value.endAt),
  "Sleep startAt must be before endAt",
);

export const checkInActualSchema = z.object({
  kind: z.literal("check_in"),
  checkInKey: z.string().min(1),
  note: nullableNoteSchema,
  occurredAt: trackingUtcInstantSchema,
}).strict();

const trackingServerFields = {
  id: z.string().min(1),
  occurredAt: trackingUtcInstantSchema,
  recordedAt: trackingUtcInstantSchema,
  createdAt: trackingUtcInstantSchema,
  updatedAt: trackingUtcInstantSchema,
  source: trackingSourceSchema,
  version: z.int().positive(),
  correction: trackingCorrectionSchema.nullable(),
};

export const trackingRecordSchema = z.discriminatedUnion("kind", [
  waterActualSchema.extend(trackingServerFields),
  sleepActualSchema.extend(trackingServerFields),
  checkInActualSchema.extend(trackingServerFields),
]);

export const trackingRecordResponseSchema = trackingRecordSchema;

export const trackingRevisionSnapshotSchema = z.object({
  id: z.string().min(1),
  kind: trackingRecordKindSchema,
  occurredAt: trackingUtcInstantSchema,
  recordedAt: trackingUtcInstantSchema,
  createdAt: trackingUtcInstantSchema,
  updatedAt: trackingUtcInstantSchema,
  source: trackingSourceSchema,
  version: z.int().positive(),
  correction: z.string().nullable(),
  data: z.string(),
}).strict();

export const trackingListQuerySchema = z.object({
  kind: trackingRecordKindSchema.optional(),
  from: trackingUtcInstantSchema.optional(),
  to: trackingUtcInstantSchema.optional(),
}).strict();

export const createTrackingRecordSchema = z.discriminatedUnion("kind", [
  waterActualSchema,
  sleepActualSchema,
  checkInActualSchema,
]);

const updateBaseSchema = z.object({
  id: z.string().min(1),
  expectedVersion: z.int().nonnegative(),
});

export const deleteTrackingRecordSchema = z.object({
	expectedVersion: z.int().nonnegative(),
}).strict();

export const updateTrackingRecordSchema = z.discriminatedUnion("kind", [
  updateBaseSchema.extend({
    kind: z.literal("water"),
    amountMl: z.number().gte(0),
    note: nullableNoteSchema,
    occurredAt: trackingUtcInstantSchema,
  }).strict(),
  updateBaseSchema.extend({
    kind: z.literal("sleep"),
    startAt: trackingUtcInstantSchema,
    endAt: trackingUtcInstantSchema,
    note: nullableNoteSchema,
  }).strict(),
  updateBaseSchema.extend({
    kind: z.literal("check_in"),
    checkInKey: z.string().min(1),
    note: nullableNoteSchema,
    occurredAt: trackingUtcInstantSchema,
  }).strict(),
]);

export type TrackingRecordKind = z.infer<typeof trackingRecordKindSchema>;
export type TrackingSource = z.infer<typeof trackingSourceSchema>;
export type TrackingCorrection = z.infer<typeof trackingCorrectionSchema>;
export type WaterActual = z.infer<typeof waterActualSchema>;
export type SleepActual = z.infer<typeof sleepActualSchema>;
export type CheckInActual = z.infer<typeof checkInActualSchema>;
export type TrackingRecord = z.infer<typeof trackingRecordSchema>;
export type TrackingRecordResponse = z.infer<typeof trackingRecordResponseSchema>;
export type TrackingListQuery = z.infer<typeof trackingListQuerySchema>;
export type CreateTrackingRecord = z.infer<typeof createTrackingRecordSchema>;
export type UpdateTrackingRecord = z.infer<typeof updateTrackingRecordSchema>;

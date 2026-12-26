import {
	checkInActualSchema,
	sleepActualSchema,
	trackingCorrectionSchema,
	trackingRecordResponseSchema,
	trackingRevisionSnapshotSchema,
	waterActualSchema,
} from "../../../../packages/contracts/src/index";
import type {
	CreateTrackingRecord,
	TrackingRecordResponse,
	UpdateTrackingRecord,
} from "../../../../packages/contracts/src/index";
import { ApplicationHttpError } from "../http/errors";

export type TrackingRevision = {
	id: string;
	recordId: string;
	userId: string;
	operation: "update" | "delete";
	sourceVersion: number;
	resultingVersion: number;
	snapshot: TrackingRecordResponse;
	correctedAt: string;
	reason: string | null;
};

type TrackingRow = {
	id: string;
	user_id: string;
	kind: TrackingRecordResponse["kind"];
	occurred_at: string;
	recorded_at: string;
	created_at: string;
	updated_at: string;
	source: "manual";
	version: number;
	correction_json: string | null;
	data_json: string;
	deleted_at: string | null;
};

type RevisionRow = {
	id: string;
	record_id: string;
	user_id: string;
	operation: "update" | "delete";
	source_version: number;
	resulting_version: number;
	snapshot_json: string;
	corrected_at: string;
	reason: string | null;
};

function now(): string {
	return new Date().toISOString();
}

function id(): string {
	return crypto.randomUUID();
}

function serializeData(record: CreateTrackingRecord | UpdateTrackingRecord): string {
	const { kind, ...data } = record;
	if ("id" in data && "expectedVersion" in data) {
		const { id: _id, expectedVersion: _expectedVersion, ...actual } = data;
		return JSON.stringify({ kind, ...actual });
	}
	return JSON.stringify({ kind, ...data });
}

function parseJson(value: string): object {
	const parsed: unknown = JSON.parse(value);
	if (!parsed || typeof parsed !== "object") {
		throw new Error("Expected a JSON object");
	}
	return parsed;
}

function parseRecordData(row: TrackingRow): TrackingRecordResponse {
	const data = parseJson(row.data_json);
	const correction = row.correction_json ? parseJson(row.correction_json) : null;
	const metadata = {
		id: row.id,
		occurredAt: row.occurred_at,
		recordedAt: row.recorded_at,
		createdAt: row.created_at,
		updatedAt: row.updated_at,
		source: row.source,
		version: row.version,
		correction: correction ? trackingCorrectionSchema.parse(correction) : null,
	};
	if (row.kind === "water") {
		return trackingRecordResponseSchema.parse({
			...waterActualSchema.parse(data),
			...metadata,
			kind: row.kind,
		});
	}
	if (row.kind === "sleep") {
		return trackingRecordResponseSchema.parse({
			...sleepActualSchema.parse(data),
			...metadata,
			kind: row.kind,
		});
	}
	return trackingRecordResponseSchema.parse({
		...checkInActualSchema.parse(data),
		...metadata,
		kind: row.kind,
	});
}

function toResponse(row: TrackingRow): TrackingRecordResponse {
	return parseRecordData(row);
}

function isMissing(meta: D1Meta | undefined): boolean {
	return !meta || meta.changes === 0;
}

export type TrackingRepository = ReturnType<typeof createTrackingRepository>;

export function createTrackingRepository(db: D1Database, userId: string) {
	async function get(idValue: string) {
		const row = await db
			.prepare("SELECT * FROM tracking_records WHERE user_id = ? AND id = ?")
			.bind(userId, idValue)
			.first<TrackingRow>();
		if (!row) {
			throw new ApplicationHttpError("NOT_FOUND");
		}
		return toResponse(row);
	}

	async function create(input: CreateTrackingRecord): Promise<TrackingRecordResponse> {
		const idValue = id();
		const timestamp = now();
		const occurredAt = input.kind === "sleep" ? input.endAt : input.occurredAt;
		const data = serializeData(input);
		const statement = db
			.prepare(
				`INSERT INTO tracking_records
       (id, user_id, kind, occurred_at, recorded_at, created_at, updated_at, source, version, correction_json, data_json)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'manual', 1, NULL, ?)`,
			)
			.bind(idValue, userId, input.kind, occurredAt, timestamp, timestamp, timestamp, data);

		if (input.kind === "sleep") {
			const batch = await db.batch([
				db
					.prepare(
						"INSERT OR IGNORE INTO tracking_mutation_locks (user_id, acquired_at) VALUES (?, ?)",
					)
					.bind(userId, timestamp),
				db
					.prepare(
						`INSERT INTO tracking_records
           (id, user_id, kind, occurred_at, recorded_at, created_at, updated_at, source, version, correction_json, data_json)
           SELECT ?, ?, ?, ?, ?, ?, ?, 'manual', 1, NULL, ?
           WHERE NOT EXISTS (
             SELECT 1 FROM tracking_records
             WHERE user_id = ? AND kind = 'sleep' AND deleted_at IS NULL
               AND json_extract(data_json, '$.startAt') < ?
               AND ? < json_extract(data_json, '$.endAt')
           )`,
					)
					.bind(
						idValue,
						userId,
						input.kind,
						occurredAt,
						timestamp,
						timestamp,
						timestamp,
						data,
						userId,
						input.endAt,
						input.startAt,
					),
			]);
			if (isMissing(batch[1]?.meta)) {
				throw new ApplicationHttpError("TRACKING_INTERVAL_CONFLICT");
			}
		} else {
			await statement.run();
		}
		return get(idValue);
	}

	async function list(): Promise<Array<TrackingRecordResponse>> {
		const result = await db
			.prepare(
				`SELECT * FROM tracking_records
       WHERE user_id = ? AND deleted_at IS NULL
       ORDER BY occurred_at ASC, id ASC`,
			)
			.bind(userId)
			.all<TrackingRow>();
		return result.results.map(toResponse);
	}

	async function update(input: UpdateTrackingRecord): Promise<TrackingRecordResponse> {
		const current = await db
			.prepare(
				"SELECT * FROM tracking_records WHERE user_id = ? AND id = ? AND deleted_at IS NULL AND version = ?",
			)
			.bind(userId, input.id, input.expectedVersion)
			.first<TrackingRow>();
		if (!current) {
			const existing = await db
				.prepare("SELECT id FROM tracking_records WHERE user_id = ? AND id = ?")
				.bind(userId, input.id)
				.first();
			throw new ApplicationHttpError(existing ? "VERSION_CONFLICT" : "NOT_FOUND");
		}
		if (current.kind !== input.kind) {
			throw new ApplicationHttpError("INVALID_INPUT");
		}

		const timestamp = now();
		const nextVersion = input.expectedVersion + 1;
		const occurredAt = input.kind === "sleep" ? input.endAt : input.occurredAt;
		const data = serializeData(input);
		const revisionId = id();
		const sleepStartAt = input.kind === "sleep" ? input.startAt : null;
		const sleepEndAt = input.kind === "sleep" ? input.endAt : null;
		const batch = await db.batch([
			...(input.kind === "sleep"
				? [
						db
							.prepare(
								"INSERT OR IGNORE INTO tracking_mutation_locks (user_id, acquired_at) VALUES (?, ?)",
							)
							.bind(userId, timestamp),
					]
				: []),
			db
				.prepare(
					`INSERT INTO tracking_record_revisions
         (id, record_id, user_id, operation, source_version, resulting_version, snapshot_json, corrected_at, reason)
         SELECT ?, id, user_id, 'update', version, ?,
                json_object('id', id, 'kind', kind, 'occurredAt', occurred_at,
                  'recordedAt', recorded_at, 'createdAt', created_at, 'updatedAt', updated_at,
                  'source', source, 'version', version, 'correction', correction_json,
                  'data', data_json), ?, NULL
         FROM tracking_records
         WHERE user_id = ? AND id = ? AND deleted_at IS NULL AND version = ?
           AND (kind <> 'sleep' OR NOT EXISTS (
             SELECT 1 FROM tracking_records AS other
             WHERE other.user_id = tracking_records.user_id AND other.kind = 'sleep'
               AND other.deleted_at IS NULL AND other.id <> tracking_records.id
               AND json_extract(other.data_json, '$.startAt') < ?
               AND ? < json_extract(other.data_json, '$.endAt')
           ))`,
				)
				.bind(
					revisionId,
					nextVersion,
					timestamp,
					userId,
					input.id,
					input.expectedVersion,
					sleepEndAt,
					sleepStartAt,
				),
			db
				.prepare(
					`UPDATE tracking_records
         SET occurred_at = ?, updated_at = ?, version = ?, correction_json = ?, data_json = ?
         WHERE user_id = ? AND id = ? AND deleted_at IS NULL AND version = ?
           AND (kind <> 'sleep' OR NOT EXISTS (
             SELECT 1 FROM tracking_records AS other
             WHERE other.user_id = tracking_records.user_id AND other.kind = 'sleep'
               AND other.deleted_at IS NULL AND other.id <> tracking_records.id
               AND json_extract(other.data_json, '$.startAt') < ?
               AND ? < json_extract(other.data_json, '$.endAt')
           ))`,
				)
				.bind(
					occurredAt,
					timestamp,
					nextVersion,
					JSON.stringify({ correctedAt: timestamp, reason: null }),
					data,
					userId,
					input.id,
					input.expectedVersion,
					sleepEndAt,
					sleepStartAt,
				),
		]);
		const updateResult = batch.at(-1);
		if (isMissing(updateResult?.meta)) {
			const currentVersion = await db
				.prepare(
					"SELECT version FROM tracking_records WHERE user_id = ? AND id = ? AND deleted_at IS NULL",
				)
				.bind(userId, input.id)
				.first<{ version: number }>();
			if (!currentVersion || currentVersion.version !== input.expectedVersion) {
				throw new ApplicationHttpError("VERSION_CONFLICT");
			}
			throw new ApplicationHttpError("TRACKING_INTERVAL_CONFLICT");
		}
		return get(input.id);
	}

	async function deleteRecord(
		idValue: string,
		expectedVersion: number,
	): Promise<TrackingRecordResponse> {
		const timestamp = now();
		const nextVersion = expectedVersion + 1;
		const revisionId = id();
		const batch = await db.batch([
			db
				.prepare(
					`INSERT INTO tracking_record_revisions
         (id, record_id, user_id, operation, source_version, resulting_version, snapshot_json, corrected_at, reason)
         SELECT ?, id, user_id, 'delete', version, ?,
                json_object('id', id, 'kind', kind, 'occurredAt', occurred_at,
                  'recordedAt', recorded_at, 'createdAt', created_at, 'updatedAt', updated_at,
                  'source', source, 'version', version, 'correction', correction_json,
                  'data', data_json), ?, NULL
         FROM tracking_records
         WHERE user_id = ? AND id = ? AND deleted_at IS NULL AND version = ?`,
				)
				.bind(revisionId, nextVersion, timestamp, userId, idValue, expectedVersion),
			db
				.prepare(
					`UPDATE tracking_records
         SET deleted_at = ?, updated_at = ?, version = ?, correction_json = ?
         WHERE user_id = ? AND id = ? AND deleted_at IS NULL AND version = ?`,
				)
				.bind(
					timestamp,
					timestamp,
					nextVersion,
					JSON.stringify({ correctedAt: timestamp, reason: null }),
					userId,
					idValue,
					expectedVersion,
				),
		]);
		if (isMissing(batch[1]?.meta)) {
			throw new ApplicationHttpError("VERSION_CONFLICT");
		}
		return get(idValue);
	}

	async function listRevisions(recordId: string): Promise<Array<TrackingRevision>> {
		const result = await db
			.prepare(
				`SELECT * FROM tracking_record_revisions
       WHERE user_id = ? AND record_id = ? ORDER BY source_version ASC`,
			)
			.bind(userId, recordId)
			.all<RevisionRow>();
		if (result.results.length === 0) {
			const record = await db
				.prepare("SELECT id FROM tracking_records WHERE user_id = ? AND id = ?")
				.bind(userId, recordId)
				.first();
			if (!record) {
				throw new ApplicationHttpError("NOT_FOUND");
			}
		}
		return result.results.map((row) => ({
			id: row.id,
			recordId: row.record_id,
			userId: row.user_id,
			operation: row.operation,
			sourceVersion: row.source_version,
			resultingVersion: row.resulting_version,
			snapshot: (() => {
				const raw = trackingRevisionSnapshotSchema.parse(parseJson(row.snapshot_json));
				const data = parseJson(raw.data);
				const snapshot = {
					...(data && typeof data === "object" ? data : null),
					id: raw.id,
					kind: raw.kind,
					occurredAt: raw.occurredAt,
					recordedAt: raw.recordedAt,
					createdAt: raw.createdAt,
					updatedAt: raw.updatedAt,
					source: raw.source,
					version: raw.version,
					correction: raw.correction
						? trackingCorrectionSchema.parse(parseJson(raw.correction))
						: null,
				};
				return trackingRecordResponseSchema.parse(snapshot);
			})(),
			correctedAt: row.corrected_at,
			reason: row.reason,
		}));
	}

	return { create, list, get, update, delete: deleteRecord, listRevisions };
}

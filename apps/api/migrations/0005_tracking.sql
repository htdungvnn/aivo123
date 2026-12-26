CREATE TABLE IF NOT EXISTS tracking_records (
  id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('water', 'sleep', 'check_in')),
  occurred_at TEXT NOT NULL,
  recorded_at TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  source TEXT NOT NULL CHECK (source = 'manual'),
  version INTEGER NOT NULL CHECK (version >= 1),
  correction_json TEXT,
  data_json TEXT NOT NULL,
  deleted_at TEXT
);

CREATE TABLE IF NOT EXISTS tracking_record_revisions (
  id TEXT PRIMARY KEY NOT NULL,
  record_id TEXT NOT NULL REFERENCES tracking_records(id) ON DELETE RESTRICT,
  user_id TEXT NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  operation TEXT NOT NULL CHECK (operation IN ('update', 'delete')),
  source_version INTEGER NOT NULL CHECK (source_version >= 1),
  resulting_version INTEGER NOT NULL CHECK (resulting_version > source_version),
  snapshot_json TEXT NOT NULL,
  corrected_at TEXT NOT NULL,
  reason TEXT
);

CREATE TABLE IF NOT EXISTS tracking_mutation_locks (
  user_id TEXT PRIMARY KEY NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  acquired_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS tracking_records_owner_kind_time_idx
  ON tracking_records(user_id, kind, occurred_at, id);
CREATE INDEX IF NOT EXISTS tracking_records_live_owner_idx
  ON tracking_records(user_id, deleted_at, occurred_at, id);
CREATE INDEX IF NOT EXISTS tracking_records_sleep_overlap_idx
  ON tracking_records(user_id, kind, deleted_at);
CREATE INDEX IF NOT EXISTS tracking_revisions_owner_record_idx
  ON tracking_record_revisions(user_id, record_id, source_version);

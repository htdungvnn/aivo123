CREATE TABLE IF NOT EXISTS meal_logs (
  id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  consumed_at TEXT NOT NULL,
  recorded_at TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  meal_type TEXT NOT NULL CHECK (meal_type IN ('breakfast', 'lunch', 'dinner', 'snack', 'other')),
  source TEXT NOT NULL CHECK (source = 'manual'),
  version INTEGER NOT NULL CHECK (version >= 1),
  correction_json TEXT,
  deleted_at TEXT
);

CREATE TABLE IF NOT EXISTS meal_food_items (
  id TEXT PRIMARY KEY NOT NULL,
  meal_id TEXT NOT NULL REFERENCES meal_logs(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  item_order INTEGER NOT NULL CHECK (item_order >= 0),
  name TEXT NOT NULL,
  portion_grams REAL,
  serving_description TEXT,
  calories_kcal REAL,
  protein_g REAL,
  carbs_g REAL,
  fat_g REAL,
  provenance TEXT NOT NULL CHECK (provenance = 'user_entered'),
  UNIQUE (meal_id, item_order)
);

CREATE TABLE IF NOT EXISTS meal_log_revisions (
  id TEXT PRIMARY KEY NOT NULL,
  meal_id TEXT NOT NULL REFERENCES meal_logs(id) ON DELETE RESTRICT,
  user_id TEXT NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  operation TEXT NOT NULL CHECK (operation IN ('update', 'delete')),
  source_version INTEGER NOT NULL CHECK (source_version >= 1),
  resulting_version INTEGER NOT NULL CHECK (resulting_version > source_version),
  snapshot_json TEXT NOT NULL,
  corrected_at TEXT NOT NULL,
  reason TEXT
);

CREATE INDEX IF NOT EXISTS meal_logs_owner_time_idx ON meal_logs(user_id, consumed_at, id);
CREATE INDEX IF NOT EXISTS meal_logs_live_owner_idx ON meal_logs(user_id, deleted_at, consumed_at, id);
CREATE INDEX IF NOT EXISTS meal_items_meal_order_idx ON meal_food_items(meal_id, item_order);
CREATE INDEX IF NOT EXISTS meal_revisions_owner_meal_idx ON meal_log_revisions(user_id, meal_id, source_version);
CREATE UNIQUE INDEX IF NOT EXISTS meal_revisions_version_operation_uq ON meal_log_revisions(user_id, meal_id, source_version, operation);

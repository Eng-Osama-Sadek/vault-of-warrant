-- 0001_init.sql — schema core
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
  id            TEXT PRIMARY KEY,
  username      TEXT NOT NULL UNIQUE COLLATE NOCASE,
  display_name  TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  role          TEXT NOT NULL CHECK(role IN ('admin','employee','viewer')),
  failed_logins INTEGER NOT NULL DEFAULT 0,
  locked_until  INTEGER,
  is_active     INTEGER NOT NULL DEFAULT 1,
  created_at    INTEGER NOT NULL,
  updated_at    INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS cases (
  id               TEXT PRIMARY KEY,
  accused_name     TEXT NOT NULL,
  accused_name_norm TEXT,
  national_id      TEXT NOT NULL,
  incident_date    TEXT NOT NULL,
  police_report    TEXT,
  police_report_norm TEXT,
  location         TEXT,
  notes            TEXT,
  upload_status    TEXT NOT NULL DEFAULT 'not_uploaded'
                   CHECK(upload_status IN ('not_uploaded','uploaded')),
  uploaded_at      INTEGER,
  upload_ref       TEXT,
  deleted_at       INTEGER,
  created_at       INTEGER NOT NULL,
  updated_at       INTEGER NOT NULL,
  created_by       TEXT NOT NULL REFERENCES users(id)
);

CREATE INDEX IF NOT EXISTS idx_cases_nid        ON cases(national_id) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_cases_incident   ON cases(incident_date);
CREATE INDEX IF NOT EXISTS idx_cases_status     ON cases(upload_status);
CREATE INDEX IF NOT EXISTS idx_cases_created    ON cases(created_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS uq_cases_nid_date_exact
  ON cases(national_id, incident_date, created_at);

CREATE TABLE IF NOT EXISTS files (
  id            TEXT PRIMARY KEY,
  case_id       TEXT NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
  kind          TEXT NOT NULL CHECK(kind IN
                  ('report_image','id_front','id_back','incident_video')),
  original_name TEXT NOT NULL,
  sha256        TEXT NOT NULL,
  size_bytes    INTEGER NOT NULL,
  mime          TEXT NOT NULL,
  width         INTEGER,
  height        INTEGER,
  duration_ms   INTEGER,
  dhash         TEXT,
  thumbnail     TEXT,
  created_at    INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_files_case  ON files(case_id);
CREATE INDEX IF NOT EXISTS idx_files_sha   ON files(sha256);
CREATE INDEX IF NOT EXISTS idx_files_dhash ON files(dhash) WHERE dhash IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS uq_files_sha_per_case
  ON files(sha256, case_id, kind);

CREATE TABLE IF NOT EXISTS dedup_overrides (
  id             TEXT PRIMARY KEY,
  new_sha256     TEXT NOT NULL,
  existing_file  TEXT NOT NULL REFERENCES files(id),
  reason         TEXT NOT NULL,
  approved_by    TEXT NOT NULL REFERENCES users(id),
  created_at     INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS audit_log (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  actor_id   TEXT,
  action     TEXT NOT NULL,
  entity     TEXT NOT NULL,
  entity_id  TEXT,
  details    TEXT,
  ip         TEXT,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_audit_created ON audit_log(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_actor   ON audit_log(actor_id);
CREATE INDEX IF NOT EXISTS idx_audit_entity  ON audit_log(entity, entity_id);

CREATE TRIGGER IF NOT EXISTS audit_no_update BEFORE UPDATE ON audit_log
  BEGIN SELECT RAISE(ABORT,'audit_log is append-only'); END;
CREATE TRIGGER IF NOT EXISTS audit_no_delete BEFORE DELETE ON audit_log
  BEGIN SELECT RAISE(ABORT,'audit_log is append-only'); END;

CREATE TABLE IF NOT EXISTS settings (
  key        TEXT PRIMARY KEY,
  value      TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);
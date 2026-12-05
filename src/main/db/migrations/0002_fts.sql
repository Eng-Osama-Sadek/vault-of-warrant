-- 0002_fts.sql — full text search (Arabic normalized)
CREATE VIRTUAL TABLE IF NOT EXISTS cases_fts USING fts5(
  accused_name_norm,
  national_id,
  police_report_norm,
  content='cases',
  content_rowid='rowid',
  tokenize='unicode61 remove_diacritics 2'
);

-- Populate initial data (may be empty)
INSERT INTO cases_fts(rowid, accused_name_norm, national_id, police_report_norm)
SELECT rowid, accused_name_norm, national_id, police_report_norm FROM cases;

CREATE TRIGGER IF NOT EXISTS cases_ai AFTER INSERT ON cases BEGIN
  INSERT INTO cases_fts(rowid, accused_name_norm, national_id, police_report_norm)
  VALUES (new.rowid, new.accused_name_norm, new.national_id, new.police_report_norm);
END;

CREATE TRIGGER IF NOT EXISTS cases_ad AFTER DELETE ON cases BEGIN
  INSERT INTO cases_fts(cases_fts, rowid, accused_name_norm, national_id, police_report_norm)
  VALUES ('delete', old.rowid, old.accused_name_norm, old.national_id, old.police_report_norm);
END;

CREATE TRIGGER IF NOT EXISTS cases_au AFTER UPDATE ON cases BEGIN
  INSERT INTO cases_fts(cases_fts, rowid, accused_name_norm, national_id, police_report_norm)
  VALUES ('delete', old.rowid, old.accused_name_norm, old.national_id, old.police_report_norm);
  INSERT INTO cases_fts(rowid, accused_name_norm, national_id, police_report_norm)
  VALUES (new.rowid, new.accused_name_norm, new.national_id, new.police_report_norm);
END;
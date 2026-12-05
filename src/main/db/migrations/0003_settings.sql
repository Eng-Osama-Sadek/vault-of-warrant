-- 0003_settings.sql — default settings
INSERT OR IGNORE INTO settings(key, value, updated_at) VALUES
  ('storage.path', '', strftime('%s','now')*1000),
  ('max.file.size.bytes', '2147483648', strftime('%s','now')*1000),
  ('auth.lockout.attempts', '5', strftime('%s','now')*1000),
  ('auth.lockout.minutes', '15', strftime('%s','now')*1000),
  ('auth.idle.lock.minutes', '15', strftime('%s','now')*1000),
  ('ui.lang', 'ar', strftime('%s','now')*1000),
  ('ui.theme', 'dark', strftime('%s','now')*1000),
  ('dedup.near.duplicate.threshold', '8', strftime('%s','now')*1000);
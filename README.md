# خزنة الضبطية — Vault-of-Warrant

تطبيق سطح مكتب (Windows 10/11) يعمل **بدون إنترنت تمامًا** لإدارة حالات سرقة التيار الكهربائي المرفوعة على منصة الضبطية القضائية.
يحل مشكلتين حقيقيتين: **رفع فيديو خاطئ** و**تسجيل نفس الحالة مرتين**.

## ✨ أبرز الميزات

- **منع تكرار على 4 طبقات**: SHA-256 + dHash (صور/إطارات فيديو) + نفس الرقم القومي/التاريخ + تحذير المتكررين.
- **تشفير كامل**: SQLCipher لقاعدة البيانات + AES-256-GCM على شكل Chunks لكل ملف + Master Key عبر `safeStorage`.
- **بث آمن عبر `vault://`** يدعم Range Requests لتقديم/تأخير الفيديو دون فك تشفير كامل.
- **تخزين Content-Addressed**: `storage/ab/cd/<sha256>.enc` — لا تكرار بايتات، نسخ احتياطي idempotent.
- **بحث عربي فوري** بـ FTS5 مع تطبيع (أ/إ/آ→ا، ى→ي، ة→ه، إزالة تشكيل، أرقام هندية↔إنجليزية).
- **Audit Log append-only** (Triggers تمنع التعديل/الحذف).
- **أدوار**: Admin / Employee / Viewer + قفل بعد محاولات فاشلة + قفل خمول تلقائي.
- **واجهة RTL/LTR** + Dark/Light + Command Palette (Ctrl+K) + حركات Framer Motion.
- **نسخ احتياطي `.vaultbak`** مع تحقق سلامة HMAC + SHA-256 لكل ملف.
- **تصدير Excel/CSV + طباعة PDF** لأي قائمة نتائج.

## 🧱 المعمارية
renderer (React 18) ──IPC (Zod)──▶ main (Node/Electron)
├─ services (domain)
├─ repositories (SQLCipher)
├─ workers (ffmpeg/dHash)
└─ protocol vault://
│
└─ storage/ab/cd/<sha256>.enc (AES-256-GCM chunks)

text

## 🚀 التشغيل السريع

```bash
npm install
npm run dev
```

`npm run dev` opens the desktop app. Do not sign in through the `localhost:5173` page in a web browser; authentication requires the app's Electron runtime. In a packaged install, launch **خزنة الضبطية.exe**.

أول تشغيل: ينشئ التطبيق تلقائيًا حساب Admin افتراضيًا:
- اسم المستخدم: `osama`
- كلمة المرور: `osama2027`

يتم تغيير الحساب وتعريفاته في `src/shared/constants.ts`. يُفضل تغيير كلمة المرور فور أول تسجيل دخول من إعدادات المستخدم.

🔐 بيانات اعتماد ومسارات
قاعدة البيانات: %APPDATA%/vault-of-warrant/vault.db

الملفات: %APPDATA%/vault-of-warrant/storage/

المفتاح: %APPDATA%/vault-of-warrant/keys/master.key.enc (محمي بـ DPAPI)

تحذير: إذا فُقد مجلد keys/ لا يمكن استرجاع البيانات — اعمل نسخًا احتياطية دورية.

📦 التوزيع
bash
npm run dist              # installer NSIS في release/
🧪 الاختبارات
bash
npm test
🗺️ TODO (خارج نطاق v1)
Playwright E2E

مزامنة شبكية اختيارية عبر Postgres

OCR لبطاقات الرقم القومي

Auto-update عبر خدمة داخلية

📄 الترخيص
MIT

text

---

## 2.15 Migrations

### `src/main/db/migrations/0001_init.sql`

```sql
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

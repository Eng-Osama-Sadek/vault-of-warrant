export const IPC = {
  AUTH: {
    BOOTSTRAP: 'auth:bootstrap', // returns { needsSetup: boolean }
    SETUP_ADMIN: 'auth:setupAdmin',
    LOGIN: 'auth:login',
    LOGOUT: 'auth:logout',
    ME: 'auth:me',
    LOCK: 'auth:lock',
    UNLOCK: 'auth:unlock',
    CHANGE_PASSWORD: 'auth:changePassword',
    LIST_USERS: 'auth:listUsers',
    CREATE_USER: 'auth:createUser',
    SET_USER_ACTIVE: 'auth:setUserActive'
  },
  CASES: {
    CREATE: 'cases:create',
    UPDATE: 'cases:update',
    GET: 'cases:get',
    LIST: 'cases:list',
    SOFT_DELETE: 'cases:softDelete',
    PURGE: 'cases:purge',
    STATS: 'cases:stats',
    REPEAT_OFFENDERS: 'cases:repeatOffenders',
    SET_UPLOAD_STATUS: 'cases:setUploadStatus',
    RETURN_HISTORY: 'cases:returnHistory'
  },
  FILES: {
    PICK_FILES: 'files:pick',
    PROBE_TEMP: 'files:probeTemp', // return metadata + hash + dhash (no persistence)
    OPEN_FILE: 'files:openExternal',
    EXPORT_CASE_ZIP: 'files:exportCaseZip',
    EXPORT_FILE: 'files:exportFile'
  },
  DEDUP: {
    CHECK: 'dedup:check',
    RECORD_OVERRIDE: 'dedup:recordOverride'
  },
  BACKUP: {
    CREATE: 'backup:create',
    RESTORE: 'backup:restore',
    VERIFY: 'backup:verify'
  },
  EXPORT: {
    CASES: 'export:cases'
  },
  AUDIT: {
    LIST: 'audit:list'
  },
  SETTINGS: {
    GET: 'settings:get',
    UPDATE: 'settings:update',
    PICK_STORAGE_DIR: 'settings:pickStorageDir',
    APPLY_STORAGE_DIR: 'settings:applyStorageDir'
  },
  APP: {
    VERSION: 'app:version',
    LOCK_NOW: 'app:lockNow'
  }
} as const
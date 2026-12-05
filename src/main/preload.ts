import { contextBridge, ipcRenderer } from 'electron'
import { IPC } from '@shared/ipc-channels'

type WireError = { code: string; message: string; details?: unknown }
type WireOk<T> = { __ok: T }
type WireErr = { __error: WireError }

async function invoke<T>(channel: string, payload: unknown): Promise<T> {
  const raw = (await ipcRenderer.invoke(channel, payload)) as WireOk<T> | WireErr
  if (raw && typeof raw === 'object' && '__error' in raw) {
    const err = new Error(raw.__error.message) as Error & { code: string; details?: unknown }
    err.code = raw.__error.code
    err.details = raw.__error.details
    throw err
  }
  if (raw && typeof raw === 'object' && '__ok' in raw) return raw.__ok
  return raw as T
}

const api = {
  auth: {
    bootstrap: () => invoke(IPC.AUTH.BOOTSTRAP, null),
    setupAdmin: (input: unknown) => invoke(IPC.AUTH.SETUP_ADMIN, input),
    login: (input: unknown) => invoke(IPC.AUTH.LOGIN, input),
    logout: (token: string) => invoke(IPC.AUTH.LOGOUT, { token }),
    me: (token: string) => invoke(IPC.AUTH.ME, { token }),
    lock: (token: string) => invoke(IPC.AUTH.LOCK, { token }),
    unlock: (token: string, password: string) => invoke(IPC.AUTH.UNLOCK, { token, password }),
    changePassword: (token: string, input: unknown) =>
      invoke(IPC.AUTH.CHANGE_PASSWORD, { token, input }),
    listUsers: (token: string) => invoke(IPC.AUTH.LIST_USERS, { token }),
    createUser: (token: string, input: unknown) => invoke(IPC.AUTH.CREATE_USER, { token, input }),
    setUserActive: (token: string, input: unknown) =>
      invoke(IPC.AUTH.SET_USER_ACTIVE, { token, input })
  },
  cases: {
    create: (token: string, payload: unknown) => invoke(IPC.CASES.CREATE, { token, payload }),
    update: (token: string, patch: unknown) => invoke(IPC.CASES.UPDATE, { token, patch }),
    get: (token: string, id: string) => invoke(IPC.CASES.GET, { token, id }),
    list: (token: string, filter: unknown) => invoke(IPC.CASES.LIST, { token, filter }),
    softDelete: (token: string, id: string) => invoke(IPC.CASES.SOFT_DELETE, { token, id }),
    purge: (token: string, id: string) => invoke(IPC.CASES.PURGE, { token, id }),
    stats: (token: string) => invoke(IPC.CASES.STATS, { token }),
    repeatOffenders: (token: string) => invoke(IPC.CASES.REPEAT_OFFENDERS, { token }),
    setUploadStatus: (token: string, input: unknown) =>
      invoke(IPC.CASES.SET_UPLOAD_STATUS, { token, input }),
    returnHistory: (token: string, id: string) => invoke(IPC.CASES.RETURN_HISTORY, { token, id })
  },
  files: {
    pickFiles: (token: string, kind: string) => invoke(IPC.FILES.PICK_FILES, { token, kind }),
    probeTemp: (token: string, input: unknown) => invoke(IPC.FILES.PROBE_TEMP, { token, input }),
    openFile: (token: string, fileId: string) => invoke(IPC.FILES.OPEN_FILE, { token, fileId }),
    exportCaseZip: (token: string, input: unknown) =>
      invoke(IPC.FILES.EXPORT_CASE_ZIP, { token, input }),
    exportFile: (token: string, input: unknown) => invoke(IPC.FILES.EXPORT_FILE, { token, input })
  },
  dedup: {
    check: (token: string, input: unknown) => invoke(IPC.DEDUP.CHECK, { token, input }),
    recordOverride: (token: string, input: unknown) =>
      invoke(IPC.DEDUP.RECORD_OVERRIDE, { token, input })
  },
  backup: {
    create: (token: string, input: unknown) => invoke(IPC.BACKUP.CREATE, { token, input }),
    restore: (token: string, input: unknown) => invoke(IPC.BACKUP.RESTORE, { token, input }),
    verify: (token: string, input: unknown) => invoke(IPC.BACKUP.VERIFY, { token, input })
  },
  export: {
    cases: (token: string, filter: unknown, format: string, targetPath: string) =>
      invoke(IPC.EXPORT.CASES, { token, filter, format, targetPath })
  },
  audit: {
    list: (token: string, input: unknown) => invoke(IPC.AUDIT.LIST, { token, input })
  },
  settings: {
    get: (token: string) => invoke(IPC.SETTINGS.GET, { token }),
    update: (token: string, patch: unknown) => invoke(IPC.SETTINGS.UPDATE, { token, patch }),
    pickStorageDir: (token: string) => invoke(IPC.SETTINGS.PICK_STORAGE_DIR, { token }),
    applyStorageDir: (token: string, input: unknown) =>
      invoke(IPC.SETTINGS.APPLY_STORAGE_DIR, { token, input })
  },
  app: {
    version: () => invoke(IPC.APP.VERSION, null),
    lockNow: (token: string) => invoke(IPC.APP.LOCK_NOW, { token })
  }
} as const

export type VaultApi = typeof api

contextBridge.exposeInMainWorld('vault', api)
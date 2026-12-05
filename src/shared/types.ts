import type { FileKind, Role, UploadStatus } from './constants'

export interface CaseRecord {
  id: string
  accusedName: string
  nationalId: string
  incidentDate: string // YYYY-MM-DD
  policeReport: string | null
  location: string | null
  notes: string | null
  uploadStatus: UploadStatus
  uploadedAt: number | null
  uploadRef: string | null
  deletedAt: number | null
  createdAt: number
  updatedAt: number
  createdBy: string
}

export interface FileRecord {
  id: string
  caseId: string
  kind: FileKind
  originalName: string
  sha256: string
  sizeBytes: number
  mime: string
  width: number | null
  height: number | null
  durationMs: number | null
  dhash: string | null
  thumbnail: string | null
  createdAt: number
}

export interface CaseDetail extends CaseRecord {
  files: FileRecord[]
  returnHistoryCount: number
}

export interface UserRecord {
  id: string
  username: string
  displayName: string
  role: Role
  isActive: boolean
  createdAt: number
  updatedAt: number
}

export interface AuditEntry {
  id: number
  actorId: string | null
  action: string
  entity: string
  entityId: string | null
  details: Record<string, unknown> | null
  createdAt: number
}

export interface DashboardStats {
  totalCases: number
  notUploaded: number
  uploaded: number
  repeatOffenders: number
  newThisWeek: number
}

export interface RepeatOffenderRow {
  nationalId: string
  accusedName: string
  caseCount: number
  lastIncidentDate: string
}

export type DedupSeverity = 'exact' | 'near' | 'logical' | 'returning'

export interface DedupHit {
  severity: DedupSeverity
  caseId: string
  caseSummary: {
    accusedName: string
    nationalId: string
    incidentDate: string
  }
  fileId?: string
  fileName?: string
  sha256?: string
  hammingDistance?: number
  reason?: string
}

export interface DedupReport {
  ok: boolean
  hits: DedupHit[]
  returnHistoryCount: number
}

export interface FileToIngest {
  kind: FileKind
  originalName: string
  tempPath: string
  sizeBytes: number
  mime: string
}

export interface IngestOptions {
  allowExactDuplicate: boolean
  overrideReason?: string
}

export interface IngestedFileMeta {
  kind: FileKind
  originalName: string
  sha256: string
  sizeBytes: number
  mime: string
  width: number | null
  height: number | null
  durationMs: number | null
  dhash: string | null
  thumbnail: string | null
}

export interface CreateCasePayload {
  accusedName: string
  nationalId: string
  incidentDate: string
  policeReport?: string
  location?: string
  notes?: string
  uploadStatus: UploadStatus
  uploadedAt?: number | null
  uploadRef?: string | null
  files: IngestedFileMeta[]
  ingestOptions: IngestOptions
}

export interface CaseListFilter {
  q?: string
  fromDate?: string
  toDate?: string
  uploadStatus?: UploadStatus | 'any'
  repeatOnly?: boolean
  limit?: number
  offset?: number
  sortBy?: 'created' | 'incident' | 'name'
  sortDir?: 'asc' | 'desc'
}

export interface CaseListResult {
  total: number
  items: CaseRecord[]
}

export interface LoginInput {
  username: string
  password: string
}

export interface LoginResult {
  token: string
  user: UserRecord
}

export interface AuthContext {
  userId: string
  role: Role
}

export interface BackupManifest {
  version: 1
  createdAt: number
  dbSha256: string
  files: Array<{ sha256: string; sizeBytes: number }>
  hmac: string
}

export interface BackupResult {
  filePath: string
  totalFiles: number
  totalBytes: number
}

export interface RestoreResult {
  restored: number
  skipped: number
  errors: string[]
}

export interface IntegrityReport {
  ok: boolean
  missingFiles: string[]
  corruptedFiles: string[]
  dbOk: boolean
  message: string
}

export interface ExportParams {
  filter: CaseListFilter
  format: 'csv' | 'xlsx'
  targetPath: string
}

export interface AppSettings {
  storagePath: string
  maxFileSizeBytes: number
  authLockoutAttempts: number
  authLockoutMinutes: number
  authIdleLockMinutes: number
  uiLang: 'ar' | 'en'
  uiTheme: 'dark' | 'light' | 'system'
  nearDuplicateThreshold: number
}

export interface SessionState {
  user: UserRecord | null
  token: string | null
  idleLockMinutes: number
}
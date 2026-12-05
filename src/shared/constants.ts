export const APP_NAME = 'خزنة الضبطية'
export const APP_ID = 'com.vault.warrant'

export const FILE_KINDS = ['report_image', 'id_front', 'id_back', 'incident_video'] as const
export type FileKind = (typeof FILE_KINDS)[number]

export const FILE_KIND_LABELS_AR: Record<FileKind, string> = {
  report_image: 'صورة المحضر',
  id_front: 'البطاقة (وجه)',
  id_back: 'البطاقة (ظهر)',
  incident_video: 'فيديو الواقعة'
}

export const ALLOWED_IMAGE_EXT = ['jpg', 'jpeg', 'png', 'webp', 'bmp'] as const
export const ALLOWED_VIDEO_EXT = ['mp4', 'mov', 'mkv', 'webm', 'avi'] as const
export const ALLOWED_MIMES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/bmp',
  'video/mp4',
  'video/quicktime',
  'video/x-matroska',
  'video/webm',
  'video/x-msvideo'
] as const

export const ROLES = ['admin', 'employee', 'viewer'] as const
export type Role = (typeof ROLES)[number]

export const UPLOAD_STATUS = ['not_uploaded', 'uploaded'] as const
export type UploadStatus = (typeof UPLOAD_STATUS)[number]

export const DEFAULT_MAX_FILE_SIZE = 2 * 1024 * 1024 * 1024 // 2 GiB
export const DEFAULT_NEAR_DUP_THRESHOLD = 8 // hamming distance
export const DEDUP_OVERRIDE_MIN_REASON_LEN = 10
export const PASSWORD_MIN_LEN = 10
export const DEFAULT_ADMIN_USERNAME = 'osama'
export const DEFAULT_ADMIN_PASSWORD = 'osama2027'

export const IDLE_LOCK_DEFAULT_MIN = 15
export const AUTH_LOCKOUT_DEFAULT_ATTEMPTS = 5
export const AUTH_LOCKOUT_DEFAULT_MIN = 15

export const FTS_DEBOUNCE_MS = 150
export const SEARCH_MIN_CHARS = 2
export const PAGE_SIZE = 60

export const PROTOCOL_SCHEME = 'vault'

export const IPC_TIMEOUT_MS = 30_000
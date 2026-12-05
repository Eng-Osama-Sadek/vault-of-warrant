export type AppErrorCode =
  | 'UNAUTHENTICATED'
  | 'UNAUTHORIZED'
  | 'VALIDATION'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'RATE_LIMIT'
  | 'INTERNAL'
  | 'DEDUP_REQUIRES_OVERRIDE'
  | 'INTEGRITY'
  | 'IO'

export class AppError extends Error {
  readonly code: AppErrorCode
  readonly details?: unknown
  constructor(code: AppErrorCode, message: string, details?: unknown) {
    super(message)
    this.name = 'AppError'
    this.code = code
    this.details = details
  }
}

export function isAppError(e: unknown): e is AppError {
  return e instanceof AppError
}

export function toWireError(e: unknown): { code: AppErrorCode; message: string; details?: unknown } {
  if (isAppError(e)) return { code: e.code, message: e.message, details: e.details }
  const message = e instanceof Error ? e.message : String(e)
  return { code: 'INTERNAL', message }
}
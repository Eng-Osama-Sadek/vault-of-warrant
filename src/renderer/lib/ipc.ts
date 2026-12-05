import { useAuthStore } from '../store/auth.store'

export async function withToken<T>(
  call: (token: string) => Promise<T>
): Promise<T> {
  const token = useAuthStore.getState().token
  if (!token) throw new Error('UNAUTHENTICATED')
  try {
    return await call(token)
  } catch (e) {
    const err = e as { code?: string; message?: string }
    if (err?.code === 'UNAUTHENTICATED') {
      useAuthStore.getState().setLocked(true)
    }
    throw e
  }
}

export function toMsg(e: unknown): string {
  if (e && typeof e === 'object' && 'message' in e) {
    return String((e as { message?: unknown }).message ?? e)
  }
  return String(e)
}
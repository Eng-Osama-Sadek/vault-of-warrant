export type Ok<T> = { ok: true; value: T }
export type Err<E = string> = { ok: false; error: E; code?: string }
export type Result<T, E = string> = Ok<T> | Err<E>

export const ok = <T>(value: T): Ok<T> => ({ ok: true, value })
export const err = <E = string>(error: E, code?: string): Err<E> => ({ ok: false, error, code })

export function unwrap<T>(r: Result<T>): T {
  if (!r.ok) throw new Error(typeof r.error === 'string' ? r.error : 'Unknown error')
  return r.value
}
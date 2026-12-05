import { useEffect, useCallback } from 'react'
import { toast } from 'sonner'
import { useAuthStore } from '../../store/auth.store'
import { toMsg } from '../../lib/ipc'

export function useAuthBootstrap() {
  const { setNeedsSetup, setInitialized, token, setUser } = useAuthStore()

  useEffect(() => {
    let cancelled = false
    void (async () => {
      try {
        if (typeof window.vault === 'undefined') return
        const res = (await window.vault.auth.bootstrap()) as { needsSetup: boolean }
        if (cancelled) return
        setNeedsSetup(res.needsSetup)
        if (token && !res.needsSetup) {
          try {
            const me = (await window.vault.auth.me(token)) as { user: typeof useAuthStore.getState extends never ? never : never }
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const u = (me as any).user
            if (u) setUser(u)
          } catch {
            // invalid token
          }
        }
      } catch (error) {
        toast.error(toMsg(error))
      } finally {
        if (!cancelled) setInitialized(true)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [token, setNeedsSetup, setInitialized, setUser])
}

export function useIdleLock() {
  const { token, locked, setLocked } = useAuthStore()
  const lock = useCallback(async () => {
    if (!token) return
    try {
      await window.vault.app.lockNow(token)
    } catch {
      // ignore
    }
    setLocked(true)
  }, [token, setLocked])

  useEffect(() => {
    if (!token || locked) return
    let timer: number | undefined
    const reset = () => {
      if (timer) window.clearTimeout(timer)
      timer = window.setTimeout(lock, 15 * 60 * 1000)
    }
    const events: Array<keyof WindowEventMap> = ['mousemove', 'keydown', 'mousedown', 'wheel', 'touchstart']
    events.forEach((e) => window.addEventListener(e, reset))
    reset()
    return () => {
      if (timer) window.clearTimeout(timer)
      events.forEach((e) => window.removeEventListener(e, reset))
    }
  }, [token, locked, lock])
}
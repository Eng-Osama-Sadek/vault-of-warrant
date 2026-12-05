import { create } from 'zustand'
import type { UserRecord } from '@shared/types'

interface AuthState {
  token: string | null
  user: UserRecord | null
  needsSetup: boolean
  locked: boolean
  initialized: boolean
  setSession: (token: string, user: UserRecord) => void
  setUser: (user: UserRecord) => void
  clear: () => void
  setNeedsSetup: (v: boolean) => void
  setLocked: (v: boolean) => void
  setInitialized: (v: boolean) => void
}

export const useAuthStore = create<AuthState>((set) => ({
  token: sessionStorage.getItem('vault.token'),
  user: null,
  needsSetup: false,
  locked: false,
  initialized: false,
  setSession: (token, user) => {
    sessionStorage.setItem('vault.token', token)
    set({ token, user, locked: false })
  },
  setUser: (user) => set({ user }),
  clear: () => {
    sessionStorage.removeItem('vault.token')
    set({ token: null, user: null, locked: false })
  },
  setNeedsSetup: (v) => set({ needsSetup: v }),
  setLocked: (v) => set({ locked: v }),
  setInitialized: (v) => set({ initialized: v })
}))
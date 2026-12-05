import { create } from 'zustand'

type Theme = 'dark' | 'light' | 'system'

interface UiState {
  theme: Theme
  commandOpen: boolean
  caseViewMode: 'grid' | 'table'
  setTheme: (t: Theme) => void
  setCommandOpen: (open: boolean) => void
  setCaseViewMode: (m: 'grid' | 'table') => void
  applyTheme: () => void
}

function effectiveDark(theme: Theme): boolean {
  if (theme === 'dark') return true
  if (theme === 'light') return false
  return window.matchMedia('(prefers-color-scheme: dark)').matches
}

export const useUiStore = create<UiState>((set, get) => ({
  theme: (localStorage.getItem('vault.theme') as Theme) ?? 'dark',
  commandOpen: false,
  caseViewMode: (localStorage.getItem('vault.caseView') as 'grid' | 'table') ?? 'grid',
  setTheme: (t) => {
    localStorage.setItem('vault.theme', t)
    set({ theme: t })
    get().applyTheme()
  },
  setCommandOpen: (open) => set({ commandOpen: open }),
  setCaseViewMode: (m) => {
    localStorage.setItem('vault.caseView', m)
    set({ caseViewMode: m })
  },
  applyTheme: () => {
    const dark = effectiveDark(get().theme)
    document.documentElement.classList.toggle('light', !dark)
  }
}))

export function initTheme(): void {
  useUiStore.getState().applyTheme()
  window
    .matchMedia('(prefers-color-scheme: dark)')
    .addEventListener('change', () => useUiStore.getState().applyTheme())
}
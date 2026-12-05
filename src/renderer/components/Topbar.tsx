import { Search, Lock, LogOut, Moon, Sun } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import { withToken } from '../lib/ipc'
import { useAuthStore } from '../store/auth.store'
import { useUiStore } from '../store/ui.store'
import { Button } from './ui/button'
import { setLanguage } from '../i18n'

export function Topbar() {
  const { t, i18n } = useTranslation()
  const nav = useNavigate()
  const { user, token, clear, setLocked } = useAuthStore()
  const { setCommandOpen, theme, setTheme } = useUiStore()

  const lock = async () => {
    if (!token) return
    try {
      await withToken((tk) => window.vault.app.lockNow(tk))
    } catch {
      // ignore
    }
    setLocked(true)
  }

  const logout = async () => {
    if (!token) return
    try {
      await withToken((tk) => window.vault.auth.logout(tk))
    } catch {
      // ignore
    }
    clear()
    nav('/login')
  }

  return (
    <header className="no-print h-14 px-4 flex items-center gap-3 border-b border-[hsl(var(--border))]/50">
      <button
        onClick={() => setCommandOpen(true)}
        className="flex flex-1 max-w-lg items-center gap-2 rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--panel-2))]/70 px-3 py-2 text-sm text-[hsl(var(--muted))] hover:bg-[hsl(var(--panel-2))]"
      >
        <Search size={16} />
        <span>{t('common.searchPlaceholder')}</span>
        <kbd className="ms-auto rounded bg-[hsl(var(--panel))] border border-[hsl(var(--border))] px-1.5 py-0.5 text-[10px]">
          Ctrl K
        </kbd>
      </button>
      <div className="text-sm">{user?.displayName}</div>
      <Button
        variant="ghost"
        size="icon"
        title={theme === 'dark' ? t('settings.light') : t('settings.dark')}
        onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
      >
        {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
      </Button>
      <Button
        variant="ghost"
        size="icon"
        title={t('common.search')}
        onClick={() => setLanguage(i18n.language === 'ar' ? 'en' : 'ar')}
      >
        {i18n.language === 'ar' ? 'EN' : 'AR'}
      </Button>
      <Button variant="ghost" size="icon" title={t('auth.locked')} onClick={lock}>
        <Lock size={16} />
      </Button>
      <Button variant="ghost" size="icon" title={t('nav.logout')} onClick={logout}>
        <LogOut size={16} />
      </Button>
    </header>
  )
}
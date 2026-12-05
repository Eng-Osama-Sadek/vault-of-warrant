import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuthStore } from '../store/auth.store'
import { useUiStore } from '../store/ui.store'
import { withToken } from '../lib/ipc'
import { Dialog, DialogContent } from './ui/dialog'
import { Input } from './ui/input'
import { setLanguage } from '../i18n'

export function CommandPalette() {
  const { t, i18n } = useTranslation()
  const nav = useNavigate()
  const { commandOpen, setCommandOpen, theme, setTheme } = useUiStore()
  const { token, setLocked } = useAuthStore()
  const [q, setQ] = useState('')

  useEffect(() => {
    if (!commandOpen) setQ('')
  }, [commandOpen])

  const commands = useMemo(
    () => [
      { id: 'dash', label: t('command.openDashboard'), run: () => nav('/') },
      { id: 'add', label: t('command.addCase'), run: () => nav('/add') },
      { id: 'cases', label: t('command.openCases'), run: () => nav('/cases') },
      { id: 'search', label: t('command.openSearch'), run: () => nav('/search') },
      { id: 'backup', label: t('command.openBackup'), run: () => nav('/backup') },
      { id: 'settings', label: t('command.openSettings'), run: () => nav('/settings') },
      {
        id: 'theme',
        label: t('command.switchTheme'),
        run: () => setTheme(theme === 'dark' ? 'light' : 'dark')
      },
      {
        id: 'lang',
        label: t('command.switchLang'),
        run: () => setLanguage(i18n.language === 'ar' ? 'en' : 'ar')
      },
      {
        id: 'lock',
        label: t('command.lockNow'),
        run: async () => {
          if (!token) return
          try {
            await withToken((tk) => window.vault.app.lockNow(tk))
          } catch {
            // ignore
          }
          setLocked(true)
        }
      }
    ],
    [t, nav, setTheme, theme, i18n.language, token, setLocked]
  )

  const filtered = commands.filter((c) => c.label.toLowerCase().includes(q.toLowerCase()))

  return (
    <Dialog open={commandOpen} onOpenChange={setCommandOpen}>
      <DialogContent className="max-w-xl p-0 overflow-hidden" hideClose>
        <div className="p-3 border-b border-[hsl(var(--border))]/60">
          <Input
            autoFocus
            placeholder={t('command.placeholder')}
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
        <div className="max-h-80 overflow-auto p-2">
          {filtered.length === 0 && (
            <div className="p-4 text-sm text-[hsl(var(--muted))]">{t('common.empty')}</div>
          )}
          {filtered.map((c) => (
            <button
              key={c.id}
              onClick={() => {
                void c.run()
                setCommandOpen(false)
              }}
              className="w-full text-start rounded-lg px-3 py-2 text-sm hover:bg-[hsl(var(--panel-2))]"
            >
              {c.label}
            </button>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  )
}
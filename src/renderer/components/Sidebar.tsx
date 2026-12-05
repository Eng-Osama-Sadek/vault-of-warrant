import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard,
  PlusCircle,
  FolderSearch,
  Search,
  Save,
  ListChecks,
  Settings
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { cn } from '../lib/cn'

const items = [
  { to: '/', labelKey: 'nav.dashboard', icon: LayoutDashboard },
  { to: '/add', labelKey: 'nav.addCase', icon: PlusCircle },
  { to: '/cases', labelKey: 'nav.cases', icon: FolderSearch },
  { to: '/search', labelKey: 'nav.search', icon: Search },
  { to: '/backup', labelKey: 'nav.backup', icon: Save },
  { to: '/audit', labelKey: 'nav.audit', icon: ListChecks },
  { to: '/settings', labelKey: 'nav.settings', icon: Settings }
] as const

export function Sidebar() {
  const { t } = useTranslation()
  return (
    <aside className="no-print w-[240px] shrink-0 h-full p-3">
      <div className="glass h-full p-3 flex flex-col">
        <div className="px-2 py-3 mb-2">
          <div className="text-lg font-bold gradient-text">{t('app.name')}</div>
          <div className="text-[11px] text-[hsl(var(--muted))]">{t('app.tagline')}</div>
        </div>
        <nav className="flex flex-col gap-1">
          {items.map(({ to, labelKey, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition-colors',
                  isActive
                    ? 'bg-[hsl(var(--panel-2))] text-[hsl(var(--primary))]'
                    : 'text-[hsl(var(--text))]/80 hover:bg-[hsl(var(--panel-2))]/70'
                )
              }
            >
              <Icon size={18} />
              <span>{t(labelKey)}</span>
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto px-2 text-[11px] text-[hsl(var(--muted))]">
          © 2025 Vault-of-Warrant
        </div>
      </div>
    </aside>
  )
}
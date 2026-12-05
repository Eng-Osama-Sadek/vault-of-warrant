import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { AlertTriangle } from 'lucide-react'
import type { CaseRecord } from '@shared/types'
import { formatDate } from '../../lib/format'

export function ReturnHistoryBanner({ items }: { items: CaseRecord[] }) {
  const { t } = useTranslation()
  if (items.length === 0) return null
  return (
    <div className="glass border-amber-500/40 p-3">
      <div className="flex items-center gap-2 text-amber-300 font-semibold text-sm mb-2">
        <AlertTriangle size={16} /> {t('cases.returnHistory')} ({items.length})
      </div>
      <div className="flex gap-2 overflow-auto">
        {items.slice(0, 6).map((c) => (
          <Link
            key={c.id}
            to={`/cases/${c.id}`}
            className="min-w-[220px] rounded-xl border border-[hsl(var(--border))] p-2 text-xs hover:bg-[hsl(var(--panel-2))]/60"
          >
            <div className="font-semibold truncate">{c.accusedName}</div>
            <div>{formatDate(new Date(c.incidentDate).getTime())}</div>
            <div className="text-[hsl(var(--muted))] truncate">{c.policeReport ?? '—'}</div>
          </Link>
        ))}
      </div>
    </div>
  )
}
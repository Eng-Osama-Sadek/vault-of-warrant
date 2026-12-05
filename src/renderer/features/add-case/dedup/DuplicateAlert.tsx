import { useTranslation } from 'react-i18next'
import { AlertTriangle } from 'lucide-react'
import { Badge } from '../../../components/ui/badge'
import type { DedupHit } from '@shared/types'
import { Link } from 'react-router-dom'

const severityVariant: Record<DedupHit['severity'], 'danger' | 'warning' | 'info'> = {
  exact: 'danger',
  near: 'warning',
  logical: 'danger',
  returning: 'info'
}

export function DuplicateAlert({ hits }: { hits: DedupHit[] }) {
  const { t } = useTranslation()
  if (hits.length === 0) return null
  return (
    <div className="space-y-2">
      {hits.map((h, i) => (
        <div
          key={`${h.severity}-${h.caseId}-${i}`}
          className="glass border-amber-500/40 p-3 text-sm"
        >
          <div className="flex items-center gap-2 mb-1">
            <AlertTriangle size={14} className="text-amber-300" />
            <Badge variant={severityVariant[h.severity]}>{t(`dedup.${h.severity}`)}</Badge>
          </div>
          <div className="text-xs text-[hsl(var(--muted))]">
            {h.reason ?? ''} — <Link to={`/cases/${h.caseId}`} className="underline">{h.caseSummary.accusedName}</Link>
            {' '}({h.caseSummary.incidentDate})
          </div>
        </div>
      ))}
    </div>
  )
}
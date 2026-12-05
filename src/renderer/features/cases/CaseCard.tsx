import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Badge } from '../../components/ui/badge'
import { formatDate } from '../../lib/format'
import type { CaseRecord } from '@shared/types'

export function CaseCard({ c }: { c: CaseRecord }) {
  const { t } = useTranslation()
  return (
    <Link
      to={`/cases/${c.id}`}
      className="glass p-4 hover:ring-2 hover:ring-[hsl(var(--primary))]/40 transition"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="font-bold truncate">{c.accusedName}</div>
          <div className="text-xs text-[hsl(var(--muted))] truncate">{c.nationalId}</div>
        </div>
        <Badge variant={c.uploadStatus === 'uploaded' ? 'success' : 'warning'}>
          {c.uploadStatus === 'uploaded' ? t('cases.uploaded') : t('cases.notUploaded')}
        </Badge>
      </div>
      <div className="mt-3 text-xs text-[hsl(var(--muted))]">
        <div>الواقعة: {formatDate(new Date(c.incidentDate).getTime())}</div>
        {c.policeReport && <div>محضر: {c.policeReport}</div>}
        {c.location && <div className="truncate">{c.location}</div>}
      </div>
    </Link>
  )
}
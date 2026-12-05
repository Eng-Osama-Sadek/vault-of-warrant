import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Badge } from '../../components/ui/badge'
import { formatDate, formatDateTime } from '../../lib/format'
import type { CaseRecord } from '@shared/types'

export function CaseTable({ items }: { items: CaseRecord[] }) {
  const { t } = useTranslation()
  return (
    <div className="glass overflow-hidden">
      <table className="w-full text-sm">
        <thead className="bg-[hsl(var(--panel-2))]/70">
          <tr>
            <th className="text-start p-3">{t('addCase.accusedName')}</th>
            <th className="text-start p-3">{t('addCase.nationalId')}</th>
            <th className="text-start p-3">{t('addCase.incidentDate')}</th>
            <th className="text-start p-3">{t('addCase.policeReport')}</th>
            <th className="text-start p-3">{t('addCase.uploadStatus')}</th>
            <th className="text-start p-3">{t('audit.when')}</th>
          </tr>
        </thead>
        <tbody>
          {items.map((c) => (
            <tr key={c.id} className="border-t border-[hsl(var(--border))]/40 hover:bg-[hsl(var(--panel-2))]/40">
              <td className="p-3">
                <Link to={`/cases/${c.id}`} className="font-semibold hover:underline">
                  {c.accusedName}
                </Link>
              </td>
              <td className="p-3 font-mono text-xs">{c.nationalId}</td>
              <td className="p-3">{formatDate(new Date(c.incidentDate).getTime())}</td>
              <td className="p-3">{c.policeReport ?? '—'}</td>
              <td className="p-3">
                <Badge variant={c.uploadStatus === 'uploaded' ? 'success' : 'warning'}>
                  {c.uploadStatus === 'uploaded' ? t('cases.uploaded') : t('cases.notUploaded')}
                </Badge>
              </td>
              <td className="p-3 text-xs text-[hsl(var(--muted))]">{formatDateTime(c.createdAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
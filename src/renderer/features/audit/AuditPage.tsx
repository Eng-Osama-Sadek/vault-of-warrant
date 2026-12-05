import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { withToken } from '../../lib/ipc'
import { formatDateTime } from '../../lib/format'
import { Skeleton } from '../../components/ui/skeleton'
import type { AuditEntry } from '@shared/types'

export function AuditPage() {
  const { t } = useTranslation()
  const q = useQuery({
    queryKey: ['audit'],
    queryFn: () =>
      withToken<{ total: number; items: AuditEntry[] }>(
        (tk) => window.vault.audit.list(tk, { limit: 200 }) as Promise<{ total: number; items: AuditEntry[] }>
      )
  })
  return (
    <div className="space-y-3">
      <h1 className="text-2xl font-bold">{t('audit.title')}</h1>
      {q.isLoading ? (
        <Skeleton className="h-96" />
      ) : q.data ? (
        <div className="glass overflow-auto">
          <table className="w-full text-sm">
            <thead className="bg-[hsl(var(--panel-2))]/70 sticky top-0">
              <tr>
                <th className="p-2 text-start">{t('audit.action')}</th>
                <th className="p-2 text-start">{t('audit.actor')}</th>
                <th className="p-2 text-start">{t('audit.entity')}</th>
                <th className="p-2 text-start">{t('audit.when')}</th>
              </tr>
            </thead>
            <tbody>
              {q.data.items.map((r) => (
                <tr key={r.id} className="border-t border-[hsl(var(--border))]/40">
                  <td className="p-2 font-mono text-xs">{r.action}</td>
                  <td className="p-2 text-xs">{r.actorId ?? '—'}</td>
                  <td className="p-2 text-xs">
                    {r.entity}
                    {r.entityId ? ` (${r.entityId.slice(0, 8)}…)` : ''}
                  </td>
                  <td className="p-2 text-xs">{formatDateTime(r.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </div>
  )
}
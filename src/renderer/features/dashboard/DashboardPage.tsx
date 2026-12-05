import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { Card } from '../../components/ui/card'
import { Skeleton } from '../../components/ui/skeleton'
import { Badge } from '../../components/ui/badge'
import { withToken } from '../../lib/ipc'
import { formatDate } from '../../lib/format'
import type { DashboardStats, RepeatOffenderRow } from '@shared/types'

export function DashboardPage() {
  const { t } = useTranslation()

  const statsQ = useQuery({
    queryKey: ['stats'],
    queryFn: () => withToken<DashboardStats>((tk) => window.vault.cases.stats(tk) as Promise<DashboardStats>)
  })
  const repeatQ = useQuery({
    queryKey: ['repeat'],
    queryFn: () =>
      withToken<{ items: RepeatOffenderRow[] }>(
        (tk) => window.vault.cases.repeatOffenders(tk) as Promise<{ items: RepeatOffenderRow[] }>
      )
  })

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">{t('nav.dashboard')}</h1>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
        {statsQ.isLoading
          ? Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24" />)
          : statsQ.data && (
              <>
                <Stat label={t('dashboard.total')} value={statsQ.data.totalCases} />
                <Stat label={t('dashboard.notUploaded')} value={statsQ.data.notUploaded} variant="warning" />
                <Stat label={t('dashboard.uploaded')} value={statsQ.data.uploaded} variant="success" />
                <Stat label={t('dashboard.repeat')} value={statsQ.data.repeatOffenders} variant="danger" />
              </>
            )}
      </div>
      <Card>
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-bold">{t('dashboard.repeatList')}</h2>
          <Badge variant="info">{statsQ.data?.newThisWeek ?? 0} {t('dashboard.newThisWeek')}</Badge>
        </div>
        {repeatQ.isLoading ? (
          <Skeleton className="h-32" />
        ) : repeatQ.data && repeatQ.data.items.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
            {repeatQ.data.items.map((r) => (
              <Link
                key={r.nationalId}
                to={`/search?q=${encodeURIComponent(r.nationalId)}`}
                className="rounded-xl border border-[hsl(var(--border))] p-3 hover:bg-[hsl(var(--panel-2))]/60"
              >
                <div className="font-semibold">{r.accusedName}</div>
                <div className="text-xs text-[hsl(var(--muted))]">{r.nationalId}</div>
                <div className="text-xs mt-1">
                  {r.caseCount} {t('dashboard.cases')} — آخر واقعة {formatDate(new Date(r.lastIncidentDate).getTime())}
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="text-sm text-[hsl(var(--muted))]">{t('common.empty')}</div>
        )}
      </Card>
    </div>
  )
}

function Stat({
  label,
  value,
  variant = 'default'
}: {
  label: string
  value: number
  variant?: 'default' | 'success' | 'warning' | 'danger'
}) {
  const color =
    variant === 'success'
      ? 'text-emerald-400'
      : variant === 'warning'
        ? 'text-amber-300'
        : variant === 'danger'
          ? 'text-red-300'
          : 'text-[hsl(var(--primary))]'
  return (
    <Card>
      <div className="text-xs text-[hsl(var(--muted))]">{label}</div>
      <div className={`text-3xl font-extrabold ${color}`}>{value}</div>
    </Card>
  )
}
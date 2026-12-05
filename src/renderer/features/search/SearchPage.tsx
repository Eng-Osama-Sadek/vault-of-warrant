import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { Search } from 'lucide-react'
import { Input } from '../../components/ui/input'
import { Button } from '../../components/ui/button'
import { Skeleton } from '../../components/ui/skeleton'
import { EmptyState } from '../../components/EmptyState'
import { withToken } from '../../lib/ipc'
import type { CaseListFilter, CaseListResult } from '@shared/types'
import { CaseCard } from '../cases/CaseCard'

export function SearchPage() {
  const { t } = useTranslation()
  const [q, setQ] = useState('')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [status, setStatus] = useState<'any' | 'not_uploaded' | 'uploaded'>('any')
  const [repeatOnly, setRepeatOnly] = useState(false)

  const filter: CaseListFilter = useMemo(
    () => ({
      q: q.trim() || undefined,
      fromDate: fromDate || undefined,
      toDate: toDate || undefined,
      uploadStatus: status,
      repeatOnly,
      limit: 60,
      offset: 0
    }),
    [q, fromDate, toDate, status, repeatOnly]
  )

  const listQ = useQuery({
    queryKey: ['search', filter],
    queryFn: () => withToken<CaseListResult>((tk) => window.vault.cases.list(tk, filter) as Promise<CaseListResult>)
  })

  const exportAs = async (format: 'csv' | 'xlsx') => {
    const target = window.prompt('مسار الحفظ')
    if (!target) return
    try {
      await withToken((tk) => window.vault.export.cases(tk, filter, format, target))
    } catch {
      // ignore
    }
  }

  return (
    <div className="space-y-3">
      <h1 className="text-2xl font-bold">{t('nav.search')}</h1>
      <div className="glass p-3 space-y-2">
        <div className="flex items-center gap-2">
          <Search size={16} />
          <Input
            placeholder={t('common.searchPlaceholder')}
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
          <Input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
          <Input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} />
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as 'any' | 'not_uploaded' | 'uploaded')}
            className="h-10 rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--panel-2))]/70 px-3 text-sm"
          >
            <option value="any">{t('common.all')}</option>
            <option value="not_uploaded">{t('cases.notUploaded')}</option>
            <option value="uploaded">{t('cases.uploaded')}</option>
          </select>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={repeatOnly} onChange={(e) => setRepeatOnly(e.target.checked)} />
            {t('dashboard.repeat')}
          </label>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => exportAs('csv')}>
            {t('common.export')} CSV
          </Button>
          <Button variant="secondary" onClick={() => exportAs('xlsx')}>
            {t('common.export')} Excel
          </Button>
        </div>
      </div>

      {listQ.isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-32" />
          ))}
        </div>
      ) : listQ.data && listQ.data.items.length > 0 ? (
        <>
          <div className="text-sm text-[hsl(var(--muted))]">{listQ.data.total} نتيجة</div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {listQ.data.items.map((c) => (
              <CaseCard key={c.id} c={c} />
            ))}
          </div>
        </>
      ) : (
        <EmptyState title={t('common.empty')} />
      )}
    </div>
  )
}
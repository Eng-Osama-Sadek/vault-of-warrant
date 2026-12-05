import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { LayoutGrid, Rows3 } from 'lucide-react'
import { Input } from '../../components/ui/input'
import { Button } from '../../components/ui/button'
import { Skeleton } from '../../components/ui/skeleton'
import { EmptyState } from '../../components/EmptyState'
import { withToken } from '../../lib/ipc'
import { useUiStore } from '../../store/ui.store'
import type { CaseListResult } from '@shared/types'
import { CaseCard } from './CaseCard'
import { CaseTable } from './CaseTable'

export function CasesListPage() {
  const { t } = useTranslation()
  const { caseViewMode, setCaseViewMode } = useUiStore()
  const [q, setQ] = useState('')
  const [page, setPage] = useState(0)
  const limit = 60

  const filter = useMemo(
    () => ({ q: q.trim() || undefined, limit, offset: page * limit }),
    [q, page]
  )

  const listQ = useQuery({
    queryKey: ['cases', filter],
    queryFn: () => withToken<CaseListResult>((tk) => window.vault.cases.list(tk, filter) as Promise<CaseListResult>)
  })

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <h1 className="text-2xl font-bold flex-1">{t('cases.title')}</h1>
        <div className="flex rounded-xl border border-[hsl(var(--border))] overflow-hidden">
          <Button
            variant={caseViewMode === 'grid' ? 'default' : 'ghost'}
            size="icon"
            onClick={() => setCaseViewMode('grid')}
          >
            <LayoutGrid size={16} />
          </Button>
          <Button
            variant={caseViewMode === 'table' ? 'default' : 'ghost'}
            size="icon"
            onClick={() => setCaseViewMode('table')}
          >
            <Rows3 size={16} />
          </Button>
        </div>
      </div>
      <Input
        placeholder={t('common.searchPlaceholder')}
        value={q}
        onChange={(e) => {
          setQ(e.target.value)
          setPage(0)
        }}
      />
      {listQ.isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-32" />
          ))}
        </div>
      ) : listQ.data && listQ.data.items.length > 0 ? (
        <>
          {caseViewMode === 'grid' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {listQ.data.items.map((c) => (
                <CaseCard key={c.id} c={c} />
              ))}
            </div>
          ) : (
            <CaseTable items={listQ.data.items} />
          )}
          <div className="flex items-center justify-between text-sm text-[hsl(var(--muted))]">
            <div>
              {page * limit + 1}–{Math.min((page + 1) * limit, listQ.data.total)} {t('common.of')} {listQ.data.total}
            </div>
            <div className="flex gap-2">
              <Button variant="secondary" disabled={page === 0} onClick={() => setPage((p) => Math.max(0, p - 1))}>
                {t('common.back')}
              </Button>
              <Button
                variant="secondary"
                disabled={(page + 1) * limit >= listQ.data.total}
                onClick={() => setPage((p) => p + 1)}
              >
                {t('common.next')}
              </Button>
            </div>
          </div>
        </>
      ) : (
        <EmptyState title={t('cases.noCases')} hint={t('addCase.hint')} />
      )}
    </div>
  )
}
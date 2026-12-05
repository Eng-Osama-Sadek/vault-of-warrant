import { useTranslation } from 'react-i18next'
import { useEffect, useState } from 'react'
import { AlertTriangle } from 'lucide-react'
import { withToken, toMsg } from '../../lib/ipc'
import { toast } from 'sonner'
import type { DedupReport } from '@shared/types'
import { DuplicateAlert } from './dedup/DuplicateAlert'
import { Badge } from '../../components/ui/badge'
import { formatBytes } from '../../lib/format'
import type { BasicState } from './StepBasic'
import type { IngestedFileMeta } from '@shared/types'

export function StepReview({
  basic,
  files,
  onOverrideChange
}: {
  basic: BasicState
  files: IngestedFileMeta[]
  onOverrideChange: (allow: boolean, reason: string) => void
}) {
  const { t } = useTranslation()
  const [report, setReport] = useState<DedupReport | null>(null)
  const [allowOverride, setAllowOverride] = useState(false)
  const [overrideReason, setOverrideReason] = useState('')

  useEffect(() => {
    let cancelled = false
    void (async () => {
      try {
        const res = (await withToken((tk) =>
          window.vault.dedup.check(tk, {
            nationalId: basic.nationalId,
            incidentDate: basic.incidentDate,
            files: files.map((f) => ({
              sha256: f.sha256,
              dhash: f.dhash,
              kind: f.kind,
              originalName: f.originalName
            }))
          })
        )) as { report: DedupReport }
        if (!cancelled) setReport(res.report)
      } catch (e) {
        toast.error(toMsg(e))
      }
    })()
    return () => {
      cancelled = true
    }
  }, [basic.nationalId, basic.incidentDate, files])

  useEffect(() => {
    onOverrideChange(allowOverride, overrideReason)
  }, [allowOverride, overrideReason, onOverrideChange])

  return (
    <div className="space-y-3">
      <div className="glass p-4 text-sm">
        <div className="font-bold mb-2">{t('addCase.step3')}</div>
        <div className="grid grid-cols-2 gap-2">
          <div><span className="text-[hsl(var(--muted))]">{t('addCase.accusedName')}:</span> {basic.accusedName}</div>
          <div><span className="text-[hsl(var(--muted))]">{t('addCase.nationalId')}:</span> {basic.nationalId}</div>
          <div><span className="text-[hsl(var(--muted))]">{t('addCase.incidentDate')}:</span> {basic.incidentDate}</div>
          <div><span className="text-[hsl(var(--muted))]">{t('addCase.policeReport')}:</span> {basic.policeReport || '—'}</div>
        </div>
        <div className="mt-3">
          <div className="text-[hsl(var(--muted))] mb-1">الملفات ({files.length})</div>
          {files.map((f, i) => (
            <div key={i} className="text-xs flex justify-between border-b border-[hsl(var(--border))]/30 py-1">
              <span>{f.originalName}</span>
              <span>{formatBytes(f.sizeBytes)}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="glass p-4">
        <div className="font-bold mb-2">{t('addCase.dedupTitle')}</div>
        {!report ? (
          <div className="text-sm text-[hsl(var(--muted))]">{t('common.loading')}</div>
        ) : report.ok ? (
          <Badge variant="success">{t('addCase.dedupClean')}</Badge>
        ) : (
          <>
            <div className="flex items-center gap-2 mb-2 text-amber-300 text-sm">
              <AlertTriangle size={16} /> {t('addCase.dedupWarn')}
            </div>
            <DuplicateAlert hits={report.hits.filter((h) => h.severity !== 'returning')} />
            <label className="flex items-center gap-2 mt-3 text-sm">
              <input
                type="checkbox"
                checked={allowOverride}
                onChange={(e) => setAllowOverride(e.target.checked)}
              />
              {t('addCase.allowOverride')}
            </label>
            {allowOverride && (
              <input
                className="mt-2 w-full rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--panel-2))]/70 p-2 text-sm"
                placeholder={t('addCase.overrideReason')}
                value={overrideReason}
                onChange={(e) => setOverrideReason(e.target.value)}
              />
            )}
            <div className="mt-2 text-xs text-[hsl(var(--muted))]">
              {t('addCase.confirmQuestion', { date: basic.incidentDate })}
            </div>
          </>
        )}
      </div>
    </div>
  )
}
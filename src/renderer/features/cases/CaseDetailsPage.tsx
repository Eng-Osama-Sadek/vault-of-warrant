import { useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { ArrowRight, Download, Printer, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '../../components/ui/button'
import { Badge } from '../../components/ui/badge'
import { Skeleton } from '../../components/ui/skeleton'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { Lightbox } from './Lightbox'
import { VideoPlayer } from './VideoPlayer'
import { ReturnHistoryBanner } from './ReturnHistoryBanner'
import { withToken, toMsg } from '../../lib/ipc'
import { formatBytes, formatDate, formatDateTime } from '../../lib/format'
import type { CaseDetail, FileRecord } from '@shared/types'

export function CaseDetailsPage() {
  const { id } = useParams<{ id: string }>()
  const { t } = useTranslation()
  const qc = useQueryClient()
  const [lightbox, setLightbox] = useState<string | null>(null)
  const [confirmPurge, setConfirmPurge] = useState(false)
  const [zipBusy, setZipBusy] = useState(false)

  const detailQ = useQuery({
    queryKey: ['case', id],
    queryFn: () =>
      withToken<{ case: CaseDetail }>((tk) => window.vault.cases.get(tk, id!) as Promise<{ case: CaseDetail }>),
    enabled: !!id
  })

  const historyQ = useQuery({
    queryKey: ['case-history', id],
    queryFn: () =>
      withToken<{ items: CaseDetail[] }>(
        (tk) => window.vault.cases.returnHistory(tk, id!) as Promise<{ items: CaseDetail[] }>
      ),
    enabled: !!id
  })

  const setUpload = useMutation({
    mutationFn: (payload: { uploadStatus: 'not_uploaded' | 'uploaded'; uploadRef?: string }) =>
      withToken((tk) =>
        window.vault.cases.setUploadStatus(tk, { id: id!, uploadStatus: payload.uploadStatus, uploadRef: payload.uploadRef ?? null })
      ),
    onSuccess: () => {
      toast.success(t('settings.saved'))
      void qc.invalidateQueries({ queryKey: ['case', id] })
    },
    onError: (e) => toast.error(toMsg(e))
  })

  const purge = useMutation({
    mutationFn: () => withToken((tk) => window.vault.cases.purge(tk, id!)),
    onSuccess: () => {
      toast.success(t('common.delete'))
      window.history.back()
    },
    onError: (e) => toast.error(toMsg(e))
  })

  const printSummary = () => {
    window.print()
  }

  if (detailQ.isLoading || !detailQ.data) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-40" />
        <Skeleton className="h-64" />
      </div>
    )
  }

  const c = detailQ.data.case
  const images = c.files.filter((f) => f.kind !== 'incident_video')
  const videos = c.files.filter((f) => f.kind === 'incident_video')

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 no-print">
        <Link to="/cases" className="text-[hsl(var(--muted))] hover:text-[hsl(var(--text))]">
          <ArrowRight className="flip-x" size={18} />
        </Link>
        <h1 className="text-xl font-bold flex-1">{c.accusedName}</h1>
        <Badge variant={c.uploadStatus === 'uploaded' ? 'success' : 'warning'}>
          {c.uploadStatus === 'uploaded' ? t('cases.uploaded') : t('cases.notUploaded')}
        </Badge>
        {c.uploadStatus === 'not_uploaded' && (
          <Button size="sm" onClick={() => setUpload.mutate({ uploadStatus: 'uploaded' })}>
            {t('cases.markUploaded')}
          </Button>
        )}
        <Button variant="secondary" size="sm" onClick={printSummary}>
          <Printer size={14} className="me-1" /> {t('cases.printSummary')}
        </Button>
        <Button variant="danger" size="sm" onClick={() => setConfirmPurge(true)}>
          <Trash2 size={14} className="me-1" /> {t('common.delete')}
        </Button>
      </div>

      <ReturnHistoryBanner items={(historyQ.data?.items ?? []) as CaseDetail[]} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
        <div className="glass p-4 lg:col-span-2 space-y-3">
          <div className="grid grid-cols-2 gap-3 text-sm">
            <Info label={t('addCase.nationalId')} value={c.nationalId} />
            <Info label={t('addCase.incidentDate')} value={formatDate(new Date(c.incidentDate).getTime())} />
            <Info label={t('addCase.policeReport')} value={c.policeReport ?? '—'} />
            <Info label={t('addCase.location')} value={c.location ?? '—'} />
            <Info label="created_at" value={formatDateTime(c.createdAt)} />
            <Info label="updated_at" value={formatDateTime(c.updatedAt)} />
            {c.uploadedAt && <Info label="uploaded_at" value={formatDateTime(c.uploadedAt)} />}
            {c.uploadRef && <Info label={t('addCase.uploadRef')} value={c.uploadRef} />}
          </div>
          {c.notes && (
            <div>
              <div className="text-xs text-[hsl(var(--muted))] mb-1">{t('addCase.notes')}</div>
              <div className="rounded-xl bg-[hsl(var(--panel-2))]/50 p-3 text-sm whitespace-pre-wrap">{c.notes}</div>
            </div>
          )}
        </div>
        <div className="glass p-4">
          <div className="text-xs text-[hsl(var(--muted))] mb-2">{t('addCase.step2')}</div>
          <div className="text-2xl font-extrabold">{c.files.length}</div>
          <div className="text-xs text-[hsl(var(--muted))]">{formatBytes(c.files.reduce((s, f) => s + f.sizeBytes, 0))}</div>
        </div>
      </div>

      {videos.length > 0 && (
        <div className="space-y-3">
          <h2 className="font-bold">{t('addCase.step2')} — فيديو</h2>
          {videos.map((v) => (
            <div key={v.id} className="space-y-1">
              <VideoPlayer
                src={`vault://file/${v.id}`}
                poster={v.thumbnail ? `vault://thumb/${v.sha256}` : null}
                durationMs={v.durationMs}
              />
              <FileMeta f={v} />
            </div>
          ))}
        </div>
      )}

      {images.length > 0 && (
        <div className="space-y-2">
          <h2 className="font-bold">صور</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
            {images.map((img) => (
              <button
                key={img.id}
                className="group relative overflow-hidden rounded-xl border border-[hsl(var(--border))]"
                onClick={() => setLightbox(`vault://file/${img.id}`)}
              >
                <img
                  src={img.thumbnail ? `vault://thumb/${img.sha256}` : `vault://file/${img.id}`}
                  className="aspect-square w-full object-cover group-hover:scale-105 transition"
                  alt={img.originalName}
                />
                <div className="absolute bottom-1 right-1 text-[10px] bg-black/50 rounded px-1.5 py-0.5">
                  {img.originalName}
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      <Lightbox src={lightbox} open={!!lightbox} onClose={() => setLightbox(null)} />

      <ConfirmDialog
        open={confirmPurge}
        title={t('common.delete')}
        description="سيتم حذف الحالة نهائيًا مع جميع ملفاتها. لا يمكن التراجع."
        variant="danger"
        confirmText={t('common.delete')}
        onConfirm={() => purge.mutate()}
        onOpenChange={setConfirmPurge}
      />

      <div className="no-print flex gap-2 justify-end">
        <Button
          variant="secondary"
          disabled={zipBusy}
          onClick={async () => {
            setZipBusy(true)
            try {
              const res = (await withToken((tk) =>
                window.vault.files.exportCaseZip(tk, { caseId: c.id, targetPath: '' })
              )) as { canceled?: boolean; files?: number }
              if (res.canceled) return
              toast.success(`تم تحميل الحالة ZIP بنجاح (${res.files ?? 0} ملفات)`)
            } catch (e) {
              toast.error(toMsg(e))
            } finally {
              setZipBusy(false)
            }
          }}
        >
          <Download size={14} className="me-1" /> تحميل الحالة ZIP
        </Button>
      </div>
    </div>
  )
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-xs text-[hsl(var(--muted))]">{label}</div>
      <div className="font-semibold break-all">{value}</div>
    </div>
  )
}

function FileMeta({ f }: { f: FileRecord }) {
  return (
    <div className="text-xs text-[hsl(var(--muted))] px-2">
      {f.originalName} · {formatBytes(f.sizeBytes)} · {formatDateTime(f.createdAt)}
    </div>
  )
}
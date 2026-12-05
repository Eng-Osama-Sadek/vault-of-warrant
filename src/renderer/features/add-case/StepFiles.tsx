import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { DropZone } from './DropZone'
import { FILE_KINDS, FILE_KIND_LABELS_AR, type FileKind } from '@shared/constants'
import { withToken, toMsg } from '../../lib/ipc'
import { Button } from '../../components/ui/button'
import { formatBytes } from '../../lib/format'
import type { IngestedFileMeta } from '@shared/types'

export function StepFiles({
  files,
  setFiles
}: {
  files: IngestedFileMeta[]
  setFiles: (f: IngestedFileMeta[]) => void
}) {
  const { t } = useTranslation()
  const [kind, setKind] = useState<FileKind>('report_image')
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState<Record<string, 'checking' | 'success' | 'error'>>({})

  const handlePaths = async (paths: string[]) => {
    if (paths.length === 0) {
      toast.info('لم يتم اختيار أي ملف')
      return
    }
    setBusy(true)
    const added: IngestedFileMeta[] = []
    for (const p of paths) {
      const name = p.split(/[\\/]/).pop() ?? p
      setStatus((current) => ({ ...current, [p]: 'checking' }))
      try {
        const res = (await withToken((tk) =>
          window.vault.files.probeTemp(tk, { kind, tempPath: p, originalName: name })
        )) as {
          meta: {
            sha256: string
            sizeBytes: number
            mime: string
            width: number | null
            height: number | null
            durationMs: number | null
            dhash: string | null
            thumbnailRel: string | null
          }
        }
        added.push({
          kind,
          originalName: name,
          sha256: res.meta.sha256,
          sizeBytes: res.meta.sizeBytes,
          mime: res.meta.mime,
          width: res.meta.width,
          height: res.meta.height,
          durationMs: res.meta.durationMs,
          dhash: res.meta.dhash,
          thumbnail: res.meta.thumbnailRel
        })
        setStatus((current) => ({ ...current, [p]: 'success' }))
        toast.success(`تم فحص الملف بنجاح: ${name}`)
      } catch (e) {
        setStatus((current) => ({ ...current, [p]: 'error' }))
        toast.error(`${p}: ${toMsg(e)}`)
      }
    }
    setFiles([...files, ...added])
    setBusy(false)
  }

  const requiredKinds: FileKind[] = [
    'report_image',
    'id_front',
    'id_back',
    'incident_video'
  ]

  return (
    <div className="space-y-3">
      <div>
        <label className="text-xs font-semibold text-[hsl(var(--muted))] block mb-1">
          {t('addCase.fileKind')}
        </label>
        <select
          value={kind}
          onChange={(e) => setKind(e.target.value as FileKind)}
          className="h-10 w-full rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--panel-2))]/70 px-3 text-sm"
        >
          {FILE_KINDS.map((k) => (
            <option key={k} value={k}>
              {FILE_KIND_LABELS_AR[k]}
            </option>
          ))}
        </select>
      </div>
      <DropZone
        onFiles={(p) => void handlePaths(p)}
        kind={kind}
        accept={
          kind === 'incident_video'
            ? 'video/*,.mp4,.mov,.mkv,.webm,.avi'
            : 'image/*,.jpg,.jpeg,.png,.webp,.bmp'
        }
        label={busy ? t('addCase.progress') : undefined}
      />
      <div className="grid grid-cols-2 gap-2 text-xs">
        {requiredKinds.map((requiredKind) => {
          const count = files.filter((file) => file.kind === requiredKind).length
          return (
            <div
              key={requiredKind}
              className={`rounded-xl border p-2 ${
                count > 0
                  ? 'border-emerald-500/40 bg-emerald-500/10'
                  : 'border-[hsl(var(--border))] text-[hsl(var(--muted))]'
              }`}
            >
              {count > 0 ? '✓ ' : '○ '}
              {FILE_KIND_LABELS_AR[requiredKind]} {count > 0 ? `(${count})` : ''}
            </div>
          )
        })}
      </div>
      {Object.keys(status).length > 0 && (
        <div className="space-y-1 text-xs">
          {Object.entries(status).map(([path, result]) => (
            <div
              key={path}
              className={`rounded-lg border p-2 ${
                result === 'success'
                  ? 'border-emerald-500/40 bg-emerald-500/10'
                  : result === 'error'
                    ? 'border-red-500/40 bg-red-500/10'
                    : 'border-[hsl(var(--border))]'
              }`}
            >
              {result === 'checking' && 'جارٍ فحص ورفع الملف: '}
              {result === 'success' && 'تم الرفع والفحص بنجاح: '}
              {result === 'error' && 'فشل رفع الملف: '}
              {path.split(/[\\/]/).pop()}
            </div>
          ))}
        </div>
      )}
      <div className="space-y-2">
        {files.map((f, i) => (
          <div
            key={`${f.sha256}-${i}`}
            className="flex items-center gap-2 rounded-xl border border-[hsl(var(--border))] p-2 text-xs"
          >
            <span className="font-mono text-[10px] text-[hsl(var(--muted))]">{f.sha256.slice(0, 10)}…</span>
            <span className="flex-1 truncate">{f.originalName}</span>
            <span>{FILE_KIND_LABELS_AR[f.kind]}</span>
            <span>{formatBytes(f.sizeBytes)}</span>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setFiles(files.filter((_, idx) => idx !== i))}
            >
              {t('common.delete')}
            </Button>
          </div>
        ))}
      </div>
    </div>
  )
}
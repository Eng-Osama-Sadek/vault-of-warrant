import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { Button } from '../../components/ui/button'
import { Input } from '../../components/ui/input'
import { Card } from '../../components/ui/card'
import { withToken, toMsg } from '../../lib/ipc'
import type { BackupResult, IntegrityReport } from '@shared/types'

export function BackupPage() {
  const { t } = useTranslation()
  const [createPath, setCreatePath] = useState('')
  const [verifyPath, setVerifyPath] = useState('')
  const [report, setReport] = useState<IntegrityReport | null>(null)

  const create = useMutation({
    mutationFn: () =>
      withToken<BackupResult>((tk) => window.vault.backup.create(tk, { targetPath: createPath }) as Promise<BackupResult>),
    onSuccess: (r) => toast.success(`${t('backup.done')} → ${r.filePath}`),
    onError: (e) => toast.error(toMsg(e))
  })

  const verify = useMutation({
    mutationFn: () =>
      withToken<IntegrityReport>((tk) =>
        window.vault.backup.verify(tk, { sourcePath: verifyPath }) as Promise<IntegrityReport>
      ),
    onSuccess: (r) => setReport(r),
    onError: (e) => toast.error(toMsg(e))
  })

  const restore = useMutation({
    mutationFn: () =>
      withToken((tk) => window.vault.backup.restore(tk, { sourcePath: verifyPath, confirm: true })),
    onSuccess: () => toast.success(t('backup.done')),
    onError: (e) => toast.error(toMsg(e))
  })

  return (
    <div className="space-y-3">
      <h1 className="text-2xl font-bold">{t('backup.title')}</h1>

      <Card className="space-y-2">
        <div className="font-bold">{t('backup.create')}</div>
        <Input value={createPath} onChange={(e) => setCreatePath(e.target.value)} placeholder="C:\backups\vault-2025.vaultbak" />
        <Button disabled={!createPath || create.isPending} onClick={() => create.mutate()}>
          {t('backup.create')}
        </Button>
      </Card>

      <Card className="space-y-2">
        <div className="font-bold">{t('backup.verify')} / {t('backup.restore')}</div>
        <Input value={verifyPath} onChange={(e) => setVerifyPath(e.target.value)} placeholder="C:\backups\vault-2025.vaultbak" />
        <div className="flex gap-2">
          <Button variant="secondary" disabled={!verifyPath} onClick={() => verify.mutate()}>
            {t('backup.verify')}
          </Button>
          <Button variant="danger" disabled={!verifyPath} onClick={() => restore.mutate()}>
            {t('backup.restore')}
          </Button>
        </div>
        {report && (
          <div className="text-sm rounded-xl border border-[hsl(var(--border))] p-3">
            <div>حالة DB: {report.dbOk ? '✔' : '✘'}</div>
            <div>ملفات مفقودة: {report.missingFiles.length}</div>
            <div>ملفات تالفة: {report.corruptedFiles.length}</div>
            <div className="text-xs text-[hsl(var(--muted))] mt-1">{report.message}</div>
          </div>
        )}
        <div className="text-xs text-[hsl(var(--muted))]">{t('backup.warning')}</div>
      </Card>
    </div>
  )
}
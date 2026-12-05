import { IPC } from '@shared/ipc-channels'
import { z } from 'zod'
import { dialog } from 'electron'
import { probeTempSchema, exportCaseZipSchema, exportFileSchema } from '@shared/schemas/file.schema'
import { authService as auth } from '../services/auth.service'
import { StorageService } from '../services/storage.service'
import { ZipService } from '../services/zip.service'
import { AuditService } from '../services/audit.service'
import { registerHandler, wrapResult } from './register'
import { basename } from 'node:path'

const storage = new StorageService()
const zips = new ZipService()
const audit = new AuditService()

export function registerFilesIpc(): void {
  registerHandler(
    IPC.FILES.PICK_FILES,
    z.object({ token: z.string().min(1), kind: z.string() }),
    async ({ token, kind }) => {
      auth.authenticate(token)
      const filters =
        kind === 'incident_video'
          ? [{ name: 'ملفات الفيديو', extensions: ['mp4', 'mov', 'mkv', 'webm', 'avi'] }]
          : [{ name: 'صور البطاقات والمحضر', extensions: ['jpg', 'jpeg', 'png', 'webp', 'bmp'] }]
      const res = await dialog.showOpenDialog({
        title: 'اختر الملفات',
        properties: ['openFile', 'multiSelections'],
        filters
      })
      if (res.canceled) return wrapResult({ files: [] })
      const files = res.filePaths.map((p) => ({ path: p, name: basename(p) }))
      return wrapResult({ files })
    }
  )

  registerHandler(
    IPC.FILES.PROBE_TEMP,
    z.object({ token: z.string().min(1), input: probeTempSchema }),
    async ({ token, input }) => {
      auth.authenticate(token)
      const meta = await storage.probeTempFile(input.kind, input.tempPath, input.originalName)
      return wrapResult({ meta })
    }
  )

  registerHandler(
    IPC.FILES.OPEN_FILE,
    z.object({ token: z.string().min(1), fileId: z.string().min(1) }),
    async ({ token, fileId }) => {
      auth.authenticate(token)
      // In-vault preview goes through vault://, so this is a no-op stub
      return wrapResult({ url: `vault://file/${fileId}` })
    }
  )

  registerHandler(
    IPC.FILES.EXPORT_CASE_ZIP,
    z.object({ token: z.string().min(1), input: exportCaseZipSchema }),
    async ({ token, input }) => {
      const ctx = auth.requireRole(token, ['admin', 'employee'])
      let targetPath = input.targetPath
      if (!targetPath) {
        const selected = await dialog.showSaveDialog({
          title: 'حفظ ملف ZIP للحالة',
          defaultPath: `case-${input.caseId}.zip`,
          filters: [{ name: 'ZIP Archive', extensions: ['zip'] }]
        })
        if (selected.canceled || !selected.filePath) return wrapResult({ canceled: true })
        targetPath = selected.filePath.toLowerCase().endsWith('.zip')
          ? selected.filePath
          : `${selected.filePath}.zip`
      }
      const res = await zips.exportCaseZip(input.caseId, targetPath, ctx.userId)
      return wrapResult(res)
    }
  )

  registerHandler(
    IPC.FILES.EXPORT_FILE,
    z.object({ token: z.string().min(1), input: exportFileSchema }),
    async ({ token, input }) => {
      const ctx = auth.requireRole(token, ['admin', 'employee'])
      const res = await zips.exportSingleFile(input.fileId, input.targetPath, ctx.userId)
      return wrapResult(res)
    }
  )

  // Silence unused
  void audit
}
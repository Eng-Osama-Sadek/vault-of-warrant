import { IPC } from '@shared/ipc-channels'
import { z } from 'zod'
import { listFilterSchema } from '@shared/schemas/case.schema'
import { authService as auth } from '../services/auth.service'
import { ExportService } from '../services/export.service'
import { registerHandler, wrapResult } from './register'

const exporter = new ExportService()

export function registerExportIpc(): void {
  registerHandler(
    IPC.EXPORT.CASES,
    z.object({
      token: z.string().min(1),
      filter: listFilterSchema,
      format: z.enum(['csv', 'xlsx']),
      targetPath: z.string().min(1)
    }),
    async ({ token, filter, format, targetPath }) => {
      const ctx = auth.requireRole(token, ['admin', 'employee'])
      const res = await exporter.export({ filter, format, targetPath }, ctx.userId)
      return wrapResult(res)
    }
  )
}
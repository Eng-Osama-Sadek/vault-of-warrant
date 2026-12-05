import { IPC } from '@shared/ipc-channels'
import { z } from 'zod'
import { backupCreateSchema, backupRestoreSchema, backupVerifySchema } from '@shared/schemas/backup.schema'
import { authService as auth } from '../services/auth.service'
import { BackupService } from '../services/backup.service'
import { registerHandler, wrapResult } from './register'

const backup = new BackupService()

export function registerBackupIpc(): void {
  registerHandler(
    IPC.BACKUP.CREATE,
    z.object({ token: z.string().min(1), input: backupCreateSchema }),
    async ({ token, input }) => {
      const ctx = auth.requireRole(token, ['admin'])
      const res = await backup.create(input.targetPath, ctx.userId)
      return wrapResult(res)
    }
  )

  registerHandler(
    IPC.BACKUP.VERIFY,
    z.object({ token: z.string().min(1), input: backupVerifySchema }),
    async ({ token, input }) => {
      auth.requireRole(token, ['admin'])
      const res = await backup.verify(input.sourcePath)
      return wrapResult(res)
    }
  )

  registerHandler(
    IPC.BACKUP.RESTORE,
    z.object({ token: z.string().min(1), input: backupRestoreSchema }),
    async ({ token, input }) => {
      const ctx = auth.requireRole(token, ['admin'])
      const res = await backup.restore(input.sourcePath, ctx.userId)
      return wrapResult(res)
    }
  )
}
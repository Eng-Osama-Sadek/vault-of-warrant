import { IPC } from '@shared/ipc-channels'
import { z } from 'zod'
import { dedupCheckSchema, recordOverrideSchema } from '@shared/schemas/dedup.schema'
import { authService as auth } from '../services/auth.service'
import { DedupService } from '../services/dedup.service'
import { registerHandler, wrapResult } from './register'

const dedup = new DedupService()

export function registerDedupIpc(): void {
  registerHandler(
    IPC.DEDUP.CHECK,
    z.object({ token: z.string().min(1), input: dedupCheckSchema }),
    async ({ token, input }) => {
      auth.authenticate(token)
      const report = dedup.check({
        nationalId: input.nationalId,
        incidentDate: input.incidentDate,
        files: input.files
      })
      return wrapResult({ report })
    }
  )

  registerHandler(
    IPC.DEDUP.RECORD_OVERRIDE,
    z.object({ token: z.string().min(1), input: recordOverrideSchema }),
    async ({ token, input }) => {
      const ctx = auth.requireRole(token, ['admin', 'employee'])
      dedup.recordOverride({
        actorId: ctx.userId,
        newSha256: input.newSha256,
        existingFileId: input.existingFileId,
        reason: input.reason
      })
      return wrapResult({ ok: true })
    }
  )
}
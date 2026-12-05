import { IPC } from '@shared/ipc-channels'
import { z } from 'zod'
import { auditListSchema } from '@shared/schemas/audit.schema'
import { authService as auth } from '../services/auth.service'
import { AuditService } from '../services/audit.service'
import { registerHandler, wrapResult } from './register'

const audit = new AuditService()

export function registerAuditIpc(): void {
  registerHandler(
    IPC.AUDIT.LIST,
    z.object({ token: z.string().min(1), input: auditListSchema }),
    async ({ token, input }) => {
      auth.requireRole(token, ['admin', 'employee'])
      return wrapResult(audit.list(input))
    }
  )
}
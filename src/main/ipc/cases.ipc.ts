import { IPC } from '@shared/ipc-channels'
import { z } from 'zod'
import { createCaseSchema, updateCaseSchema, listFilterSchema } from '@shared/schemas/case.schema'
import { authService as auth } from '../services/auth.service'
import { CasesService } from '../services/cases.service'
import { registerHandler, wrapResult } from './register'

const cases = new CasesService()

const tokenOnly = z.object({ token: z.string().min(1) })
const tokenId = z.object({ token: z.string().min(1), id: z.string().min(1) })

export function registerCasesIpc(): void {
  registerHandler(
    IPC.CASES.CREATE,
    z.object({ token: z.string().min(1), payload: createCaseSchema }),
    async ({ token, payload }) => {
      const ctx = auth.requireRole(token, ['admin', 'employee'])
      const c = await cases.create(payload, ctx.userId)
      return wrapResult({ case: c })
    }
  )

  registerHandler(
    IPC.CASES.UPDATE,
    z.object({ token: z.string().min(1), patch: updateCaseSchema }),
    async ({ token, patch }) => {
      const ctx = auth.requireRole(token, ['admin', 'employee'])
      const c = cases.update(patch, ctx.userId)
      return wrapResult({ case: c })
    }
  )

  registerHandler(
    IPC.CASES.GET,
    z.object({ token: z.string().min(1), id: z.string().min(1) }),
    async ({ token, id }) => {
      auth.authenticate(token)
      const detail = cases.get(id)
      return wrapResult({ case: detail })
    }
  )

  registerHandler(
    IPC.CASES.LIST,
    z.object({ token: z.string().min(1), filter: listFilterSchema }),
    async ({ token, filter }) => {
      auth.authenticate(token)
      return wrapResult(cases.list(filter))
    }
  )

  registerHandler(IPC.CASES.SOFT_DELETE, tokenId, async ({ token, id }) => {
    const ctx = auth.requireRole(token, ['admin', 'employee'])
    cases.softDelete(id, ctx.userId)
    return wrapResult({ ok: true })
  })

  registerHandler(IPC.CASES.PURGE, tokenId, async ({ token, id }) => {
    const ctx = auth.requireRole(token, ['admin'])
    cases.purge(id, ctx.userId)
    return wrapResult({ ok: true })
  })

  registerHandler(IPC.CASES.STATS, tokenOnly, async ({ token }) => {
    auth.authenticate(token)
    return wrapResult(cases.stats())
  })

  registerHandler(IPC.CASES.REPEAT_OFFENDERS, tokenOnly, async ({ token }) => {
    auth.authenticate(token)
    return wrapResult({ items: cases.repeatOffenders() })
  })

  registerHandler(
    IPC.CASES.SET_UPLOAD_STATUS,
    z.object({
      token: z.string().min(1),
      input: z.object({
        id: z.string().min(1),
        uploadStatus: z.enum(['not_uploaded', 'uploaded']),
        uploadedAt: z.number().int().nullable().optional(),
        uploadRef: z.string().max(120).nullable().optional()
      })
    }),
    async ({ token, input }) => {
      const ctx = auth.requireRole(token, ['admin', 'employee'])
      return wrapResult({ case: cases.setUploadStatus(input, ctx.userId) })
    }
  )

  registerHandler(IPC.CASES.RETURN_HISTORY, tokenId, async ({ token, id }) => {
    auth.authenticate(token)
    return wrapResult({ items: cases.returnHistory(id) })
  })
}
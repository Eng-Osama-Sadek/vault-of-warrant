import { z } from 'zod'

export const auditListSchema = z.object({
  limit: z.number().int().positive().max(1000).optional(),
  offset: z.number().int().nonnegative().optional(),
  action: z.string().max(64).optional(),
  actorId: z.string().optional(),
  entityId: z.string().optional()
})

export type AuditListInput = z.infer<typeof auditListSchema>
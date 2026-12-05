import { z } from 'zod'

export const updateSettingsSchema = z.object({
  storagePath: z.string().min(1).optional(),
  maxFileSizeBytes: z.number().int().positive().optional(),
  authLockoutAttempts: z.number().int().positive().max(50).optional(),
  authLockoutMinutes: z.number().int().positive().max(1440).optional(),
  authIdleLockMinutes: z.number().int().positive().max(720).optional(),
  uiLang: z.enum(['ar', 'en']).optional(),
  uiTheme: z.enum(['dark', 'light', 'system']).optional(),
  nearDuplicateThreshold: z.number().int().min(0).max(20).optional()
})

export const applyStorageDirSchema = z.object({
  newPath: z.string().min(1),
  moveFiles: z.boolean()
})
import { z } from 'zod'

export const backupCreateSchema = z.object({
  targetPath: z.string().min(1)
})

export const backupRestoreSchema = z.object({
  sourcePath: z.string().min(1),
  confirm: z.literal(true)
})

export const backupVerifySchema = z.object({
  sourcePath: z.string().min(1)
})
import { z } from 'zod'

export const fileKindSchema = z.enum(['report_image', 'id_front', 'id_back', 'incident_video'])

export const pickFilesSchema = z.object({
  kind: fileKindSchema
})

export const probeTempSchema = z.object({
  kind: fileKindSchema,
  tempPath: z.string().min(1),
  originalName: z.string().min(1).max(512)
})

export const exportCaseZipSchema = z.object({
  caseId: z.string().min(1),
  targetPath: z.string()
})

export const exportFileSchema = z.object({
  fileId: z.string().min(1),
  targetPath: z.string().min(1)
})
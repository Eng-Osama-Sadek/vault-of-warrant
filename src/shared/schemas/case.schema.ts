import { z } from 'zod'
import { UPLOAD_STATUS } from '../constants'
import { parseNationalId } from '../national-id'

export const nationalIdSchema = z
  .string()
  .min(1, 'الرقم القومي مطلوب')
  .transform((v) => v.replace(/\s|-/g, ''))
  .refine((v) => parseNationalId(v).ok, {
    message: 'الرقم القومي غير صحيح (14 رقمًا مع تاريخ ميلاد وكود محافظة صحيحين)'
  })

export const isoDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'صيغة التاريخ يجب أن تكون YYYY-MM-DD')
  .refine((s) => {
    const [y, m, d] = s.split('-').map(Number)
    if (!y || !m || !d) return false
    const dt = new Date(Date.UTC(y, m - 1, d))
    return dt.getUTCFullYear() === y && dt.getUTCMonth() + 1 === m && dt.getUTCDate() === d
  }, 'تاريخ غير صالح')

export const ingestOptionsSchema = z.object({
  allowExactDuplicate: z.boolean(),
  overrideReason: z.string().optional()
})

export const ingestedFileMetaSchema = z.object({
  kind: z.enum(['report_image', 'id_front', 'id_back', 'incident_video']),
  originalName: z.string().min(1).max(512),
  sha256: z.string().regex(/^[a-f0-9]{64}$/i),
  sizeBytes: z.number().int().nonnegative(),
  mime: z.string().min(1).max(128),
  width: z.number().int().positive().nullable(),
  height: z.number().int().positive().nullable(),
  durationMs: z.number().int().nonnegative().nullable(),
  dhash: z.string().regex(/^[a-f0-9]{1,16}$/i).nullable(),
  thumbnail: z.string().max(256).nullable()
})

export const createCaseSchema = z.object({
  accusedName: z.string().min(2, 'الاسم مطلوب').max(200),
  nationalId: nationalIdSchema,
  incidentDate: isoDateSchema,
  policeReport: z.string().max(120).optional(),
  location: z.string().max(400).optional(),
  notes: z.string().max(4000).optional(),
  uploadStatus: z.enum(UPLOAD_STATUS),
  uploadedAt: z.number().int().nonnegative().nullable().optional(),
  uploadRef: z.string().max(120).nullable().optional(),
  files: z.array(ingestedFileMetaSchema).min(1, 'يجب إضافة ملف واحد على الأقل'),
  ingestOptions: ingestOptionsSchema
})

export type CreateCaseInput = z.infer<typeof createCaseSchema>

export const updateCaseSchema = createCaseSchema
  .omit({ files: true, ingestOptions: true })
  .partial()
  .extend({ id: z.string().min(1) })

export type UpdateCaseInput = z.infer<typeof updateCaseSchema>

export const listFilterSchema = z.object({
  q: z.string().max(200).optional(),
  fromDate: isoDateSchema.optional(),
  toDate: isoDateSchema.optional(),
  uploadStatus: z.union([z.enum(UPLOAD_STATUS), z.literal('any')]).optional(),
  repeatOnly: z.boolean().optional(),
  limit: z.number().int().positive().max(500).optional(),
  offset: z.number().int().nonnegative().optional(),
  sortBy: z.enum(['created', 'incident', 'name']).optional(),
  sortDir: z.enum(['asc', 'desc']).optional()
})

export type ListFilterInput = z.infer<typeof listFilterSchema>

export const idSchema = z.string().min(1)
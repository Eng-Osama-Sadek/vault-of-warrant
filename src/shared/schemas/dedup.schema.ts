import { z } from 'zod'
import { DEDUP_OVERRIDE_MIN_REASON_LEN } from '../constants'

export const dedupCheckSchema = z.object({
  nationalId: z.string().min(1),
  incidentDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  files: z.array(
    z.object({
      sha256: z.string().regex(/^[a-f0-9]{64}$/i),
      dhash: z.string().regex(/^[a-f0-9]{1,16}$/i).nullable(),
      kind: z.enum(['report_image', 'id_front', 'id_back', 'incident_video']),
      originalName: z.string().min(1).max(512)
    })
  )
})

export const recordOverrideSchema = z.object({
  newSha256: z.string().regex(/^[a-f0-9]{64}$/i),
  existingFileId: z.string().min(1),
  reason: z.string().min(DEDUP_OVERRIDE_MIN_REASON_LEN, 'السبب قصير جدًا')
})

export type DedupCheckInput = z.infer<typeof dedupCheckSchema>
import { describe, expect, it } from 'vitest'
import { createCaseSchema, listFilterSchema, nationalIdSchema } from '../src/shared/schemas/case.schema'

describe('nationalIdSchema', () => {
  it('accepts valid id', () => {
    const r = nationalIdSchema.safeParse('29005120112345')
    expect(r.success).toBe(true)
  })
  it('rejects invalid id', () => {
    const r = nationalIdSchema.safeParse('123')
    expect(r.success).toBe(false)
  })
  it('strips spaces and dashes', () => {
    const r = nationalIdSchema.safeParse('2900-5120-1123 45')
    expect(r.success).toBe(true)
  })
})

describe('createCaseSchema', () => {
  const validFile = {
    kind: 'incident_video' as const,
    originalName: 'video.mp4',
    sha256: 'a'.repeat(64),
    sizeBytes: 1024,
    mime: 'video/mp4',
    width: 1920,
    height: 1080,
    durationMs: 120000,
    dhash: 'abc123',
    thumbnail: null
  }

  it('accepts a valid payload', () => {
    const r = createCaseSchema.safeParse({
      accusedName: 'أحمد علي',
      nationalId: '29005120112345',
      incidentDate: '2024-05-01',
      uploadStatus: 'not_uploaded',
      files: [validFile],
      ingestOptions: { allowExactDuplicate: false }
    })
    expect(r.success).toBe(true)
  })

  it('rejects an empty files array', () => {
    const r = createCaseSchema.safeParse({
      accusedName: 'أحمد',
      nationalId: '29005120112345',
      incidentDate: '2024-05-01',
      uploadStatus: 'not_uploaded',
      files: [],
      ingestOptions: { allowExactDuplicate: false }
    })
    expect(r.success).toBe(false)
  })

  it('rejects invalid incident date', () => {
    const r = createCaseSchema.safeParse({
      accusedName: 'أحمد',
      nationalId: '29005120112345',
      incidentDate: '2024-13-01',
      uploadStatus: 'not_uploaded',
      files: [validFile],
      ingestOptions: { allowExactDuplicate: false }
    })
    expect(r.success).toBe(false)
  })
})

describe('listFilterSchema', () => {
  it('accepts empty filter', () => {
    expect(listFilterSchema.safeParse({}).success).toBe(true)
  })
  it('accepts uploadStatus any', () => {
    expect(listFilterSchema.safeParse({ uploadStatus: 'any' }).success).toBe(true)
  })
  it('rejects invalid limit', () => {
    expect(listFilterSchema.safeParse({ limit: 9999 }).success).toBe(false)
  })
})
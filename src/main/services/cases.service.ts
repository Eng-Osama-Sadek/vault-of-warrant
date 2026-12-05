import { CasesRepo } from '../repositories/cases.repo'
import { FilesRepo } from '../repositories/files.repo'
import { AuditService } from './audit.service'
import { DedupService } from './dedup.service'
import { StorageService } from './storage.service'
import { uuidv7 } from '../util/ids'
import { AppError } from '../util/errors'
import type {
  CaseDetail,
  CaseListFilter,
  CaseListResult,
  CaseRecord,
  CreateCasePayload,
  DashboardStats,
  RepeatOffenderRow
} from '@shared/types'

export class CasesService {
  private cases = new CasesRepo()
  private files = new FilesRepo()
  private audit = new AuditService()
  private dedup = new DedupService()
  private storage = new StorageService()

  async create(payload: CreateCasePayload, actorId: string): Promise<CaseRecord> {
    // Re-run dedup once more (defense in depth) but only block on exact hits
    // unless the operator has explicitly acknowledged via ingestOptions.
    const report = this.dedup.check({
      nationalId: payload.nationalId,
      incidentDate: payload.incidentDate,
      files: payload.files.map((f) => ({
        sha256: f.sha256,
        dhash: f.dhash,
        kind: f.kind,
        originalName: f.originalName
      }))
    })

    const blocking = report.hits.filter(
      (h) => h.severity === 'exact' || h.severity === 'near' || h.severity === 'logical'
    )
    if (blocking.length > 0) {
      if (!payload.ingestOptions.allowExactDuplicate) {
        throw new AppError(
          'DEDUP_REQUIRES_OVERRIDE',
          'تم رصد تكرار محتمل. يجب تأكيد صريح مع سبب قبل الحفظ.',
          { hits: report.hits }
        )
      }
      const reason = (payload.ingestOptions.overrideReason ?? '').trim()
      if (reason.length < 10) {
        throw new AppError('VALIDATION', 'سبب السماح بالتكرار مطلوب (10 أحرف على الأقل)')
      }
      // Record override per existing file (exact/near hits with fileId)
      for (const h of blocking) {
        if (h.fileId) {
          this.dedup.recordOverride({
            actorId,
            newSha256: payload.files.find((f) => f.sha256 === h.sha256)?.sha256 ?? h.sha256!,
            existingFileId: h.fileId,
            reason
          })
        }
      }
    }

    const caseId = uuidv7()
    const created = this.cases.insert({
      id: caseId,
      accusedName: payload.accusedName,
      nationalId: payload.nationalId,
      incidentDate: payload.incidentDate,
      policeReport: payload.policeReport ?? null,
      location: payload.location ?? null,
      notes: payload.notes ?? null,
      uploadStatus: payload.uploadStatus,
      uploadedAt: payload.uploadedAt ?? null,
      uploadRef: payload.uploadRef ?? null,
      createdBy: actorId
    })

    for (const f of payload.files) {
      this.files.insert({
        id: uuidv7(),
        caseId,
        kind: f.kind,
        originalName: f.originalName,
        sha256: f.sha256,
        sizeBytes: f.sizeBytes,
        mime: f.mime,
        width: f.width,
        height: f.height,
        durationMs: f.durationMs,
        dhash: f.dhash,
        thumbnail: f.thumbnail
      })
    }

    this.audit.record({
      actorId,
      action: 'case.create',
      entity: 'case',
      entityId: caseId,
      details: {
        nationalId: payload.nationalId,
        incidentDate: payload.incidentDate,
        files: payload.files.length,
        override: payload.ingestOptions.allowExactDuplicate
      }
    })

    return created
  }

  get(caseId: string): CaseDetail {
    const c = this.cases.get(caseId)
    if (!c) throw new AppError('NOT_FOUND', 'الحالة غير موجودة')
    const files = this.files.listByCase(caseId)
    const returnHistoryCount = this.cases.countByNationalId(c.nationalId, caseId)
    return { ...c, files, returnHistoryCount }
  }

  list(filter: CaseListFilter): CaseListResult {
    const r = this.cases.list(filter)
    return { total: r.total, items: r.items }
  }

  update(
    patch: Partial<{
      accusedName: string
      nationalId: string
      incidentDate: string
      policeReport: string | null
      location: string | null
      notes: string | null
      uploadStatus: 'not_uploaded' | 'uploaded'
      uploadedAt: number | null
      uploadRef: string | null
    }> & { id: string },
    actorId: string
  ): CaseRecord {
    const { id, ...rest } = patch
    const updated = this.cases.update(id, rest)
    this.audit.record({
      actorId,
      action: 'case.update',
      entity: 'case',
      entityId: id,
      details: rest
    })
    return updated
  }

  setUploadStatus(
    input: { id: string; uploadStatus: 'not_uploaded' | 'uploaded'; uploadedAt?: number | null; uploadRef?: string | null },
    actorId: string
  ): CaseRecord {
    const updated = this.cases.update(input.id, {
      uploadStatus: input.uploadStatus,
      uploadedAt: input.uploadStatus === 'uploaded' ? input.uploadedAt ?? Date.now() : null,
      uploadRef: input.uploadStatus === 'uploaded' ? input.uploadRef ?? null : null
    })
    this.audit.record({
      actorId,
      action: 'case.setUploadStatus',
      entity: 'case',
      entityId: input.id,
      details: { uploadStatus: input.uploadStatus }
    })
    return updated
  }

  softDelete(caseId: string, actorId: string): void {
    this.cases.softDelete(caseId)
    this.audit.record({
      actorId,
      action: 'case.softDelete',
      entity: 'case',
      entityId: caseId
    })
  }

  purge(caseId: string, actorId: string): void {
    const files = this.files.listByCase(caseId)
    for (const f of files) {
      try {
        this.storage.deleteStorageFile(f.sha256)
      } catch {
        // ignore storage deletion error
      }
    }
    this.files.deleteByCase(caseId)
    this.cases.purge(caseId)
    this.audit.record({
      actorId,
      action: 'case.purge',
      entity: 'case',
      entityId: caseId,
      details: { filesRemoved: files.length }
    })
  }

  stats(): DashboardStats {
    return this.cases.stats()
  }

  repeatOffenders(limit = 20): RepeatOffenderRow[] {
    return this.cases.repeatOffenders(limit)
  }

  returnHistory(caseId: string): CaseRecord[] {
    const c = this.cases.get(caseId)
    if (!c) throw new AppError('NOT_FOUND', 'الحالة غير موجودة')
    return this.cases.listByNationalId(c.nationalId).filter((x) => x.id !== caseId)
  }
}

export const casesService = new CasesService()
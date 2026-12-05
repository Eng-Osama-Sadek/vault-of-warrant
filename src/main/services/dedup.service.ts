import { FilesRepo } from '../repositories/files.repo'
import { CasesRepo } from '../repositories/cases.repo'
import { DedupRepo } from '../repositories/dedup.repo'
import { SettingsService } from './settings.service'
import { AuditService } from './audit.service'
import { uuidv7 } from '../util/ids'
import { AppError } from '../util/errors'
import type { DedupHit, DedupReport } from '@shared/types'
import type { FileKind } from '@shared/constants'

function hammingHex(a: string, b: string): number {
  try {
    const len = Math.max(a.length, b.length)
    const av = BigInt('0x' + a.padStart(len, '0'))
    const bv = BigInt('0x' + b.padStart(len, '0'))
    let x = av ^ bv
    let count = 0
    while (x > 0n) {
      count += Number(x & 1n)
      x >>= 1n
    }
    return count + Math.abs(a.length - b.length) * 4
  } catch {
    return 64
  }
}

export interface DedupCheckArgs {
  nationalId: string
  incidentDate: string
  files: Array<{
    sha256: string
    dhash: string | null
    kind: FileKind
    originalName: string
  }>
  excludeCaseId?: string
}

export class DedupService {
  private files = new FilesRepo()
  private cases = new CasesRepo()
  private overrides = new DedupRepo()
  private settings = new SettingsService()
  private audit = new AuditService()

  check(args: DedupCheckArgs): DedupReport {
    const hits: DedupHit[] = []
    const threshold = this.settings.get().nearDuplicateThreshold

    // 1) exact SHA hits
    const allDhashes = this.files.listAllDhashes()
    for (const f of args.files) {
      const exact = this.files.findBySha(f.sha256)
      for (const ex of exact) {
        if (args.excludeCaseId && ex.caseId === args.excludeCaseId) continue
        const c = this.cases.get(ex.caseId)
        if (!c) continue
        hits.push({
          severity: 'exact',
          caseId: c.id,
          caseSummary: {
            accusedName: c.accusedName,
            nationalId: c.nationalId,
            incidentDate: c.incidentDate
          },
          fileId: ex.id,
          fileName: ex.originalName,
          sha256: ex.sha256,
          reason: `مطابقة بايت-لبايت لملف سابق (${ex.originalName})`
        })
      }

      // 2) near-duplicate via dhash
      if (f.dhash) {
        for (const cand of allDhashes) {
          if (cand.sha256 === f.sha256) continue
          if (args.excludeCaseId && cand.caseId === args.excludeCaseId) continue
          const dist = hammingHex(f.dhash, cand.dhash)
          if (dist <= threshold) {
            const c = this.cases.get(cand.caseId)
            if (!c) continue
            hits.push({
              severity: 'near',
              caseId: c.id,
              caseSummary: {
                accusedName: c.accusedName,
                nationalId: c.nationalId,
                incidentDate: c.incidentDate
              },
              fileId: cand.id,
              fileName: undefined,
              sha256: cand.sha256,
              hammingDistance: dist,
              reason: `تشابه بصري عالٍ (مسافة هامنغ ${dist})`
            })
          }
        }
      }
    }

    // 3) logical duplicate: same NID + same date
    const sameNidDate = this.cases.findDuplicateByNationalIdAndDate(
      args.nationalId,
      args.incidentDate,
      args.excludeCaseId
    )
    for (const c of sameNidDate) {
      hits.push({
        severity: 'logical',
        caseId: c.id,
        caseSummary: {
          accusedName: c.accusedName,
          nationalId: c.nationalId,
          incidentDate: c.incidentDate
        },
        reason: 'نفس الرقم القومي ونفس تاريخ الواقعة'
      })
    }

    // 4) returning offender: same NID, different date
    const returnHistoryCount = this.cases.countByNationalId(args.nationalId, args.excludeCaseId)
    if (returnHistoryCount > 0) {
      const priorCases = this.cases
        .listByNationalId(args.nationalId)
        .filter((c) => !args.excludeCaseId || c.id !== args.excludeCaseId)
      for (const c of priorCases) {
        if (c.incidentDate === args.incidentDate) continue // covered by logical
        hits.push({
          severity: 'returning',
          caseId: c.id,
          caseSummary: {
            accusedName: c.accusedName,
            nationalId: c.nationalId,
            incidentDate: c.incidentDate
          },
          reason: `سجل سابق بتاريخ ${c.incidentDate}`
        })
      }
    }

    const ok = !hits.some((h) => h.severity === 'exact' || h.severity === 'near' || h.severity === 'logical')
    return { ok, hits, returnHistoryCount }
  }

  recordOverride(input: {
    actorId: string
    newSha256: string
    existingFileId: string
    reason: string
  }): void {
    if (!this.files.get(input.existingFileId)) {
      throw new AppError('NOT_FOUND', 'الملف المرجعي غير موجود')
    }
    this.overrides.insertOverride({
      id: uuidv7(),
      newSha256: input.newSha256,
      existingFileId: input.existingFileId,
      reason: input.reason,
      approvedBy: input.actorId
    })
    this.audit.record({
      actorId: input.actorId,
      action: 'dedup.override',
      entity: 'file',
      entityId: input.existingFileId,
      details: { newSha256: input.newSha256, reason: input.reason }
    })
  }

  isOverridden(newSha256: string, existingFileId: string): boolean {
    return this.overrides.hasOverride(newSha256, existingFileId)
  }
}

export const dedupService = new DedupService()

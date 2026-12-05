import { BaseRepo } from './base.repo'
import type { CaseListFilter, CaseRecord } from '@shared/types'
import type { UploadStatus } from '@shared/constants'
import { normalizeArabic } from '@shared/arabic'

interface CaseRow {
  id: string
  accused_name: string
  accused_name_norm: string | null
  national_id: string
  incident_date: string
  police_report: string | null
  police_report_norm: string | null
  location: string | null
  notes: string | null
  upload_status: UploadStatus
  uploaded_at: number | null
  upload_ref: string | null
  deleted_at: number | null
  created_at: number
  updated_at: number
  created_by: string
}

function toRecord(r: CaseRow): CaseRecord {
  return {
    id: r.id,
    accusedName: r.accused_name,
    nationalId: r.national_id,
    incidentDate: r.incident_date,
    policeReport: r.police_report,
    location: r.location,
    notes: r.notes,
    uploadStatus: r.upload_status,
    uploadedAt: r.uploaded_at,
    uploadRef: r.upload_ref,
    deletedAt: r.deleted_at,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
    createdBy: r.created_by
  }
}

export class CasesRepo extends BaseRepo {
  insert(input: {
    id: string
    accusedName: string
    nationalId: string
    incidentDate: string
    policeReport: string | null
    location: string | null
    notes: string | null
    uploadStatus: UploadStatus
    uploadedAt: number | null
    uploadRef: string | null
    createdBy: string
  }): CaseRecord {
    const now = Date.now()
    const accusedNorm = normalizeArabic(input.accusedName)
    const reportNorm = input.policeReport ? normalizeArabic(input.policeReport) : null
    this.db
      .prepare(
        `INSERT INTO cases(id, accused_name, accused_name_norm, national_id, incident_date,
          police_report, police_report_norm, location, notes, upload_status, uploaded_at,
          upload_ref, deleted_at, created_at, updated_at, created_by)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,?,NULL,?,?,?)`
      )
      .run(
        input.id,
        input.accusedName,
        accusedNorm,
        input.nationalId,
        input.incidentDate,
        input.policeReport,
        reportNorm,
        input.location,
        input.notes,
        input.uploadStatus,
        input.uploadedAt,
        input.uploadRef,
        now,
        now,
        input.createdBy
      )
    return this.getOrThrow(input.id)
  }

  get(id: string): CaseRecord | undefined {
    const row = this.db
      .prepare('SELECT * FROM cases WHERE id = ? AND deleted_at IS NULL')
      .get(id) as CaseRow | undefined
    return row ? toRecord(row) : undefined
  }

  getOrThrow(id: string): CaseRecord {
    const c = this.get(id)
    if (!c) throw new Error(`Case ${id} not found`)
    return c
  }

  update(
    id: string,
    patch: Partial<{
      accusedName: string
      nationalId: string
      incidentDate: string
      policeReport: string | null
      location: string | null
      notes: string | null
      uploadStatus: UploadStatus
      uploadedAt: number | null
      uploadRef: string | null
    }>
  ): CaseRecord {
    const cur = this.getOrThrow(id)
    const next = { ...cur, ...patch }
    const accusedNorm = normalizeArabic(next.accusedName)
    const reportNorm = next.policeReport ? normalizeArabic(next.policeReport) : null
    this.db
      .prepare(
        `UPDATE cases SET accused_name=?, accused_name_norm=?, national_id=?, incident_date=?,
           police_report=?, police_report_norm=?, location=?, notes=?, upload_status=?,
           uploaded_at=?, upload_ref=?, updated_at=?
         WHERE id = ?`
      )
      .run(
        next.accusedName,
        accusedNorm,
        next.nationalId,
        next.incidentDate,
        next.policeReport,
        reportNorm,
        next.location,
        next.notes,
        next.uploadStatus,
        next.uploadedAt,
        next.uploadRef,
        Date.now(),
        id
      )
    return this.getOrThrow(id)
  }

  softDelete(id: string): void {
    this.db.prepare('UPDATE cases SET deleted_at = ?, updated_at = ? WHERE id = ?').run(
      Date.now(),
      Date.now(),
      id
    )
  }

  purge(id: string): void {
    this.db.prepare('DELETE FROM cases WHERE id = ?').run(id)
  }

  countByNationalId(nationalId: string, excludeCaseId?: string): number {
    const row = this.db
      .prepare(
        `SELECT count(*) as n FROM cases
         WHERE national_id = ? AND deleted_at IS NULL
           AND (? IS NULL OR id != ?)`
      )
      .get(nationalId, excludeCaseId ?? null, excludeCaseId ?? null) as { n: number }
    return row.n
  }

  listByNationalId(nationalId: string): CaseRecord[] {
    const rows = this.db
      .prepare(
        `SELECT * FROM cases WHERE national_id = ? AND deleted_at IS NULL
         ORDER BY incident_date DESC, created_at DESC`
      )
      .all(nationalId) as CaseRow[]
    return rows.map(toRecord)
  }

  findDuplicateByNationalIdAndDate(
    nationalId: string,
    incidentDate: string,
    excludeId?: string
  ): CaseRecord[] {
    const rows = this.db
      .prepare(
        `SELECT * FROM cases
         WHERE national_id = ? AND incident_date = ? AND deleted_at IS NULL
           AND (? IS NULL OR id != ?)`
      )
      .all(nationalId, incidentDate, excludeId ?? null, excludeId ?? null) as CaseRow[]
    return rows.map(toRecord)
  }

  list(filter: CaseListFilter): { total: number; items: CaseRecord[] } {
    const clauses: string[] = ['deleted_at IS NULL']
    const params: unknown[] = []

    if (filter.uploadStatus && filter.uploadStatus !== 'any') {
      clauses.push('upload_status = ?')
      params.push(filter.uploadStatus)
    }
    if (filter.fromDate) {
      clauses.push('incident_date >= ?')
      params.push(filter.fromDate)
    }
    if (filter.toDate) {
      clauses.push('incident_date <= ?')
      params.push(filter.toDate)
    }

    let ftsJoin = ''
    if (filter.q && filter.q.trim().length > 0) {
      const q = normalizeArabic(filter.q).replace(/[^\p{L}\p{N} ]/gu, ' ').trim()
      if (q.length > 0) {
        ftsJoin = 'JOIN cases_fts ON cases_fts.rowid = cases.rowid'
        clauses.push('cases_fts MATCH ?')
        params.push(`${q}*`)
      }
    }

    let repeatJoin = ''
    if (filter.repeatOnly) {
      repeatJoin =
        'JOIN (SELECT national_id FROM cases WHERE deleted_at IS NULL GROUP BY national_id HAVING count(*) > 1) rep ON rep.national_id = cases.national_id'
    }

    const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : ''
    const order = (() => {
      const dir = filter.sortDir === 'asc' ? 'ASC' : 'DESC'
      switch (filter.sortBy) {
        case 'incident':
          return `ORDER BY incident_date ${dir}, created_at DESC`
        case 'name':
          return `ORDER BY accused_name_norm ${dir}`
        default:
          return `ORDER BY created_at ${dir}`
      }
    })()

    const limit = Math.min(filter.limit ?? 60, 500)
    const offset = filter.offset ?? 0

    const countRow = this.db
      .prepare(`SELECT count(*) as n FROM cases ${ftsJoin} ${repeatJoin} ${where}`)
      .get(...params) as { n: number }

    const rows = this.db
      .prepare(
        `SELECT cases.* FROM cases ${ftsJoin} ${repeatJoin} ${where} ${order} LIMIT ? OFFSET ?`
      )
      .all(...params, limit, offset) as CaseRow[]

    return { total: countRow.n, items: rows.map(toRecord) }
  }

  stats(): {
    totalCases: number
    notUploaded: number
    uploaded: number
    repeatOffenders: number
    newThisWeek: number
  } {
    const total = (
      this.db.prepare('SELECT count(*) as n FROM cases WHERE deleted_at IS NULL').get() as {
        n: number
      }
    ).n
    const notUploaded = (
      this.db
        .prepare(
          "SELECT count(*) as n FROM cases WHERE deleted_at IS NULL AND upload_status='not_uploaded'"
        )
        .get() as { n: number }
    ).n
    const uploaded = (
      this.db
        .prepare(
          "SELECT count(*) as n FROM cases WHERE deleted_at IS NULL AND upload_status='uploaded'"
        )
        .get() as { n: number }
    ).n
    const repeat = (
      this.db
        .prepare(
          `SELECT count(*) as n FROM (
             SELECT national_id FROM cases WHERE deleted_at IS NULL
             GROUP BY national_id HAVING count(*) > 1
           )`
        )
        .get() as { n: number }
    ).n
    const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000
    const newThisWeek = (
      this.db
        .prepare('SELECT count(*) as n FROM cases WHERE deleted_at IS NULL AND created_at >= ?')
        .get(weekAgo) as { n: number }
    ).n
    return { totalCases: total, notUploaded, uploaded, repeatOffenders: repeat, newThisWeek }
  }

  repeatOffenders(limit = 50): Array<{
    nationalId: string
    accusedName: string
    caseCount: number
    lastIncidentDate: string
  }> {
    const rows = this.db
      .prepare(
        `SELECT national_id as nationalId,
                max(accused_name) as accusedName,
                count(*) as caseCount,
                max(incident_date) as lastIncidentDate
         FROM cases WHERE deleted_at IS NULL
         GROUP BY national_id
         HAVING count(*) > 1
         ORDER BY caseCount DESC, lastIncidentDate DESC
         LIMIT ?`
      )
      .all(limit) as Array<{
      nationalId: string
      accusedName: string
      caseCount: number
      lastIncidentDate: string
    }>
    return rows
  }
  }

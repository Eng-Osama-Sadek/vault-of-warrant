import { BaseRepo } from './base.repo'
import type { FileRecord } from '@shared/types'
import type { FileKind } from '@shared/constants'

interface FileRow {
  id: string
  case_id: string
  kind: FileKind
  original_name: string
  sha256: string
  size_bytes: number
  mime: string
  width: number | null
  height: number | null
  duration_ms: number | null
  dhash: string | null
  thumbnail: string | null
  created_at: number
}

function toRecord(r: FileRow): FileRecord {
  return {
    id: r.id,
    caseId: r.case_id,
    kind: r.kind,
    originalName: r.original_name,
    sha256: r.sha256,
    sizeBytes: r.size_bytes,
    mime: r.mime,
    width: r.width,
    height: r.height,
    durationMs: r.duration_ms,
    dhash: r.dhash,
    thumbnail: r.thumbnail,
    createdAt: r.created_at
  }
}

export class FilesRepo extends BaseRepo {
  insert(f: {
    id: string
    caseId: string
    kind: FileKind
    originalName: string
    sha256: string
    sizeBytes: number
    mime: string
    width: number | null
    height: number | null
    durationMs: number | null
    dhash: string | null
    thumbnail: string | null
  }): FileRecord {
    const now = Date.now()
    this.db
      .prepare(
        `INSERT INTO files(id, case_id, kind, original_name, sha256, size_bytes, mime,
           width, height, duration_ms, dhash, thumbnail, created_at)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`
      )
      .run(
        f.id,
        f.caseId,
        f.kind,
        f.originalName,
        f.sha256,
        f.sizeBytes,
        f.mime,
        f.width,
        f.height,
        f.durationMs,
        f.dhash,
        f.thumbnail,
        now
      )
    return this.get(f.id)!
  }

  get(id: string): FileRecord | undefined {
    const row = this.db.prepare('SELECT * FROM files WHERE id = ?').get(id) as FileRow | undefined
    return row ? toRecord(row) : undefined
  }

  listByCase(caseId: string): FileRecord[] {
    const rows = this.db
      .prepare('SELECT * FROM files WHERE case_id = ? ORDER BY created_at ASC')
      .all(caseId) as FileRow[]
    return rows.map(toRecord)
  }

  findBySha(sha: string): FileRecord[] {
    const rows = this.db
      .prepare('SELECT * FROM files WHERE sha256 = ?')
      .all(sha) as FileRow[]
    return rows.map(toRecord)
  }

  findByDhash(dhash: string): FileRecord[] {
    const rows = this.db
      .prepare('SELECT * FROM files WHERE dhash = ?')
      .all(dhash) as FileRow[]
    return rows.map(toRecord)
  }

  listAllDhashes(): Array<{ id: string; caseId: string; dhash: string; sha256: string }> {
    const rows = this.db
      .prepare(
        "SELECT id, case_id as caseId, dhash, sha256 FROM files WHERE dhash IS NOT NULL"
      )
      .all() as Array<{ id: string; caseId: string; dhash: string; sha256: string }>
    return rows
  }

  countByCase(caseId: string): number {
    return (
      this.db.prepare('SELECT count(*) as n FROM files WHERE case_id = ?').get(caseId) as {
        n: number
      }
    ).n
  }

  deleteByCase(caseId: string): void {
    this.db.prepare('DELETE FROM files WHERE case_id = ?').run(caseId)
  }
}
